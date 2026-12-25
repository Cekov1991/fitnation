package expo.modules.metaads

import android.content.Context
import android.content.pm.PackageManager
import com.facebook.FacebookSdk
import com.facebook.appevents.AppEventsConstants
import com.facebook.appevents.AppEventsLogger
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Meta's SDK normally starts itself with the app and asks Meta for its settings,
// on every phone in the world. The config plugin takes that starter out of the
// manifest, so here nothing runs until JavaScript calls `start`, and that is only
// on phones in the US (src/lib/adTracking.ts).
class MetaAdsModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("MetaAds")

    Constant("isConfigured") {
      !appId().isNullOrEmpty()
    }

    // `AppEventsLogger.activateApp` would do the same and also watch every screen,
    // which Meta can switch on from its side (typed text, taps). So the install and
    // the opening are reported by hand, and no screen is ever watched.
    AsyncFunction("start") { advertisingId: Boolean ->
      FacebookSdk.setAdvertiserIDCollectionEnabled(advertisingId)
      if (!FacebookSdk.isInitialized()) {
        @Suppress("DEPRECATION")
        FacebookSdk.sdkInitialize(context)
      }
      // Sent once per installation: the SDK remembers when it got through.
      FacebookSdk.publishInstallAsync(context, FacebookSdk.getApplicationId())
      log(AppEventsConstants.EVENT_NAME_ACTIVATED_APP)
      AppEventsLogger.getAnonymousAppDeviceGUID(context)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setAdvertisingId") { allowed: Boolean ->
      FacebookSdk.setAdvertiserIDCollectionEnabled(allowed)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("accountCreated") {
      log(AppEventsConstants.EVENT_NAME_COMPLETED_REGISTRATION)
    }.runOnQueue(Queues.MAIN)
  }

  private fun log(event: String) {
    AppEventsLogger.newLogger(context).logEvent(event)
  }

  private fun appId(): String? =
    context.packageManager
      .getApplicationInfo(context.packageName, PackageManager.GET_META_DATA)
      .metaData
      ?.getString("com.facebook.sdk.ApplicationId")
}
