import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { useFocusEffect } from '@react-navigation/native'
import { WebView } from 'react-native-webview'
import type {
  ShouldStartLoadRequest,
  WebViewMessageEvent,
  WebViewNavigation,
  WebViewOpenWindowEvent,
} from 'react-native-webview/lib/WebViewTypes'
import { useOpenNutrition } from '@fit-nation/shared'
import { useTheme } from '../../context/ThemeContext'
import { SCREEN } from '../../constants/layout'
import { ScreenHeader } from '../../components/ui/ScreenHeader'
import { ErrorState } from '../../components/ui/ErrorState'
import {
  NUTRITION_UNAVAILABLE,
  nutritionLink,
  originOf,
  parseNutritionMessage,
  reopensAfterExpiry,
  staysInside,
} from '../../lib/nutrition'
import type { AppScreenProps } from '../../navigation/types'

/** Asking the server for a link, showing Deficit, or unable to open it. */
type Phase =
  | { kind: 'linking' }
  | { kind: 'open'; uri: string; origin: string; openedAt: number }
  | { kind: 'failed' }

/**
 * Nutrition: Deficit, Fit Nation's nutrition tracker, inside the app (app
 * #113). The app's header on top, whose arrow closes Nutrition; Deficit's
 * screens under it, logged in with a one-time link from the server (backend
 * #160). The WebView is private, and each link gets a new one, so no page,
 * history or login carries over from an earlier open.
 */
export function NutritionScreen({ navigation }: AppScreenProps<'Nutrition'>) {
  const { colors, scheme } = useTheme()
  const { mutate: openNutrition } = useOpenNutrition()
  const webView = useRef<WebView>(null)
  const [phase, setPhase] = useState<Phase>({ kind: 'linking' })
  // The spinner stays over the WebView until Deficit's first page has loaded.
  const [loaded, setLoaded] = useState(false)
  const [canGoBack, setCanGoBack] = useState(false)
  // The look goes on each new link. Deficit keeps it for that login, so a
  // change while Nutrition is open shows from the next link on.
  const schemeRef = useRef(scheme)
  schemeRef.current = scheme

  const requestLink = useCallback(() => {
    setPhase({ kind: 'linking' })
    setLoaded(false)
    setCanGoBack(false)
    openNutrition(undefined, {
      onSuccess: ({ url }) => {
        const origin = originOf(url)
        if (!origin) {
          setPhase({ kind: 'failed' })
          return
        }
        setPhase({ kind: 'open', uri: nutritionLink(url, schemeRef.current), origin, openedAt: Date.now() })
      },
      // 503, no answer, a 403 (the hook refreshes the user, so the Profile row
      // goes), a 429: one message for all of them.
      onError: () => setPhase({ kind: 'failed' }),
    })
  }, [openNutrition])

  useEffect(requestLink, [requestLink])

  const origin = phase.kind === 'open' ? phase.origin : null
  const openedAt = phase.kind === 'open' ? phase.openedAt : null

  // Android's back button: a page back in Deficit while there is one, then
  // the default, which closes Nutrition.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack) return false
        webView.current?.goBack()
        return true
      })
      return () => subscription.remove()
    }, [canGoBack])
  )

  // iOS: the edge swipe goes a page back in Deficit while there is one
  // (allowsBackForwardNavigationGestures), and closes Nutrition from the first page.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !canGoBack })
  }, [navigation, canGoBack])

  const onNavigationStateChange = useCallback((state: WebViewNavigation) => setCanGoBack(state.canGoBack), [])

  // Only Deficit's own pages open inside; another site opens in the phone's
  // browser, when the member opened it (not a frame inside a page).
  const onShouldStartLoadWithRequest = useCallback(
    (request: ShouldStartLoadRequest) => {
      if (origin !== null && staysInside(request.url, origin)) return true
      if (request.isTopFrame) openInBrowser(request.url)
      return false
    },
    [origin]
  )

  // A link that opens a new window (target="_blank"): Deficit's own address
  // in this WebView, any other in the phone's browser.
  const onOpenWindow = useCallback(
    (event: WebViewOpenWindowEvent) => {
      const { targetUrl } = event.nativeEvent
      if (origin !== null && staysInside(targetUrl, origin)) {
        webView.current?.injectJavaScript(`window.location.assign(${JSON.stringify(targetUrl)});true;`)
      } else {
        openInBrowser(targetUrl)
      }
    },
    [origin]
  )

  // Deficit says its login ran out (2 hours without a request, deficit #78):
  // open Nutrition again with a new link, unless the new one ran out at once.
  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const { data, url } = event.nativeEvent
      if (origin === null || !staysInside(url, origin)) return
      if (parseNutritionMessage(data)?.type !== 'login-expired') return
      if (reopensAfterExpiry(openedAt, Date.now())) requestLink()
      else setPhase({ kind: 'failed' })
    },
    [origin, openedAt, requestLink]
  )

  // The page didn't load: no connection, or Deficit answered with an error.
  const onLoadFailed = useCallback(() => setPhase({ kind: 'failed' }), [])

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.screen, { backgroundColor: colors.bgBase }]}>
      <View style={styles.header}>
        <ScreenHeader title="Nutrition" onBack={() => navigation.goBack()} />
      </View>

      {phase.kind === 'failed' ? (
        <ErrorState message={NUTRITION_UNAVAILABLE} onRetry={requestLink} />
      ) : (
        // Android: the app is edge-to-edge, so the keyboard doesn't resize the
        // window; this shrinks the WebView above it, and the page scrolls the
        // field into view. iOS's WebView makes room for the keyboard itself.
        <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={styles.screen}>
          {phase.kind === 'open' && (
            <WebView
              key={phase.openedAt}
              ref={webView}
              source={{ uri: phase.uri }}
              style={[styles.screen, { backgroundColor: colors.bgBase }]}
              incognito
              allowsBackForwardNavigationGestures
              allowsLinkPreview={false}
              setSupportMultipleWindows
              webviewDebuggingEnabled={__DEV__}
              onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
              onOpenWindow={onOpenWindow}
              onNavigationStateChange={onNavigationStateChange}
              onMessage={onMessage}
              onLoadEnd={() => setLoaded(true)}
              onError={onLoadFailed}
              onHttpError={onLoadFailed}
              // The phone ended the page's process (low memory, a crash): that
              // WebView can't be used again, so start over with a new link.
              onRenderProcessGone={requestLink}
              onContentProcessDidTerminate={requestLink}
            />
          )}
          {!loaded && (
            <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.bgBase }]}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  )
}

/** Another site, in the phone's browser. If nothing on the phone opens it, the tap does nothing. */
function openInBrowser(url: string) {
  Linking.openURL(url).catch(() => undefined)
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: SCREEN.paddingX },
  center: { alignItems: 'center', justifyContent: 'center' },
})
