import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { BackHandler, Linking, Platform, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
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
import { useAuth } from '../../context/AuthContext'
import { SCREEN } from '../../constants/layout'
import { MOVE } from '../../constants/motion'
import { usePageArrived } from '../../hooks/usePageArrived'
import { glide } from '../../lib/glide'
import { hasNutritionDay, keepNutritionDay, readNutritionDay } from '../../lib/nutritionDay'
import { NutritionOpening } from '../../components/nutrition/NutritionOpening'
import { ErrorState } from '../../components/ui/ErrorState'
import { Page } from '../../components/ui/Page'
import { ROUND_BUTTON } from '../../components/ui/RoundButton'
import { ScreenBar } from '../../components/ui/ScreenHeader'
import {
  NUTRITION_UNAVAILABLE,
  SILENT_MS,
  nutritionLink,
  originOf,
  parseNutritionMessage,
  reopensAfterExpiry,
  roomScript,
  staysInside,
} from '../../lib/nutrition'
import type { AppScreenProps } from '../../navigation/types'

/** Asking the server for a link, showing Deficit, or unable to open it. */
type Phase =
  | { kind: 'linking' }
  | { kind: 'open'; uri: string; origin: string; openedAt: number }
  | { kind: 'failed' }

/** Deficit's page isn't there yet; it said it is drawn; or it stays silent and is shown as it is. */
type Inside = 'coming' | 'drawn' | 'silent'

/** The line with the app's own X, over a page that has none. */
const BAR = SCREEN.paddingTop - 4 + ROUND_BUTTON.size + 8

// The first time Nutrition opens, it has to be known already.
void readNutritionDay()

/**
 * Nutrition: Deficit, Fit Nation's nutrition tracker, inside the app (app
 * #113). It comes up with the tap as `NutritionOpening`, which fades away once
 * Deficit says its page is drawn. That page fills the screen and has its own X;
 * it's logged in with a one-time link from the server (backend #160). The
 * WebView is private, and each link gets a new one, so no page, history or
 * login carries over from an earlier open.
 */
export function NutritionScreen({ navigation }: AppScreenProps<'Nutrition'>) {
  const { colors } = useTheme()
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const { mutate: openNutrition } = useOpenNutrition()
  const webView = useRef<WebView>(null)
  // A WebView takes the phone a moment to make: after the page stands still.
  const arrived = usePageArrived()
  const [phase, setPhase] = useState<Phase>({ kind: 'linking' })
  const [loaded, setLoaded] = useState(false)
  const [inside, setInside] = useState<Inside>('coming')
  const [canGoBack, setCanGoBack] = useState(false)
  // How often a link was asked for: each time the opening is there again.
  const [asked, setAsked] = useState(0)
  const [opensOnDay, setOpensOnDay] = useState(() => hasNutritionDay(user?.id))

  const close = useCallback(() => navigation.goBack(), [navigation])

  const requestLink = useCallback(() => {
    setPhase({ kind: 'linking' })
    setLoaded(false)
    setInside('coming')
    setCanGoBack(false)
    setAsked((times) => times + 1)
    setOpensOnDay(hasNutritionDay(user?.id))
    openNutrition(undefined, {
      onSuccess: ({ url }) => {
        const origin = originOf(url)
        if (!origin) {
          setPhase({ kind: 'failed' })
          return
        }
        setPhase({ kind: 'open', uri: nutritionLink(url), origin, openedAt: Date.now() })
      },
      // 503, no answer, a 403 (the hook refreshes the user, so the Profile row
      // goes), a 429: one message for all of them.
      onError: () => setPhase({ kind: 'failed' }),
    })
  }, [openNutrition, user?.id])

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

  // Loaded, and not a word from Deficit: show it with the app's X.
  useEffect(() => {
    if (!loaded || inside !== 'coming') return
    const silent = setTimeout(() => setInside('silent'), SILENT_MS)
    return () => clearTimeout(silent)
  }, [loaded, inside])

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

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      const { data, url } = event.nativeEvent
      if (origin === null || !staysInside(url, origin)) return
      const message = parseNutritionMessage(data)
      if (message?.type === 'close') close()
      if (message?.type === 'drawn') {
        setInside('drawn')
        void keepNutritionDay(user?.id, message.day)
      }
      // 2 hours without a request (deficit #78): open Nutrition again with a
      // new link, unless the new one ran out at once.
      if (message?.type === 'login-expired') {
        if (reopensAfterExpiry(openedAt, Date.now())) requestLink()
        else setPhase({ kind: 'failed' })
      }
    },
    [origin, openedAt, requestLink, close, user?.id]
  )

  // The page didn't load: no connection, or Deficit answered with an error.
  const onLoadFailed = useCallback(() => setPhase({ kind: 'failed' }), [])

  if (phase.kind === 'failed') {
    return (
      <Page edges={['top', 'bottom']}>
        <View style={styles.bar}>
          <ScreenBar closes onBack={close} />
        </View>
        <ErrorState message={NUTRITION_UNAVAILABLE} onRetry={requestLink} />
      </Page>
    )
  }

  // Deficit's own page leaves the room the phone's edges need; a silent one doesn't know about it.
  const edges = inside === 'silent' && { paddingTop: insets.top + BAR, paddingBottom: insets.bottom }

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgBase }]}>
      {/* Android: the app is edge-to-edge, so the keyboard doesn't resize the
          window; this shrinks the WebView above it, and the page scrolls the
          field into view. iOS's WebView makes room for the keyboard itself. */}
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={styles.screen}>
        {phase.kind === 'open' && arrived && (
          <View style={[styles.screen, edges]}>
            <WebView
              key={phase.openedAt}
              ref={webView}
              source={{ uri: phase.uri }}
              style={[styles.screen, { backgroundColor: colors.bgBase }]}
              incognito
              allowsBackForwardNavigationGestures
              allowsLinkPreview={false}
              // The page fills the screen and scrolls inside itself.
              bounces={false}
              overScrollMode="never"
              contentInsetAdjustmentBehavior="never"
              injectedJavaScriptBeforeContentLoaded={roomScript({ top: insets.top + SCREEN.paddingTop - 4, bottom: insets.bottom })}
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
          </View>
        )}
      </KeyboardAvoidingView>
      {inside === 'silent' && (
        <View style={[styles.bar, styles.over, { top: insets.top }]}>
          <ScreenBar closes onBack={close} />
        </View>
      )}
      <FadesAway key={asked} when={inside !== 'coming'}>
        <NutritionOpening day={opensOnDay} onClose={close} />
      </FadesAway>
    </View>
  )
}

/** Lies over the page until `when`, then fades and is gone. */
function FadesAway({ when, children }: { when: boolean; children: ReactNode }) {
  const [gone, setGone] = useState(false)
  const shown = useSharedValue(1)
  useEffect(() => {
    if (!when) return
    shown.value = glide(0, MOVE.fade, (finished) => {
      'worklet'
      if (finished) scheduleOnRN(setGone, true)
    })
  }, [when, shown])
  const fades = useAnimatedStyle(() => ({ opacity: shown.value }))
  if (gone) return null
  return (
    // As one picture: Android would fade every part of it on its own.
    <Animated.View renderToHardwareTextureAndroid pointerEvents={when ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, fades]}>
      {children}
    </Animated.View>
  )
}

/** Another site, in the phone's browser. If nothing on the phone opens it, the tap does nothing. */
function openInBrowser(url: string) {
  Linking.openURL(url).catch(() => undefined)
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { paddingHorizontal: SCREEN.paddingX },
  over: { position: 'absolute', left: 0, right: 0 },
})
