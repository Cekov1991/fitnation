import ExpoModulesCore
import FBSDKCoreKit

// Meta's SDK normally gets the app's launch handed to it and then asks Meta for
// its settings, on every phone in the world. This app never hands it over, so
// nothing runs until JavaScript calls `start`, and that is only on phones in the
// US (src/lib/adTracking.ts). What the SDK would log by itself is switched off in
// Info.plist (plugin/withMetaAds.js), so only the events below are sent.
public class MetaAdsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MetaAds")

    Constant("isConfigured") { () -> Bool in
      let appId = Bundle.main.object(forInfoDictionaryKey: "FacebookAppID") as? String
      return !(appId ?? "").isEmpty
    }

    AsyncFunction("start") { (advertisingId: Bool) -> String in
      // First, because Settings can't be changed before the SDK is set up.
      ApplicationDelegate.shared.initializeSDK()
      self.setAdvertisingId(advertisingId)
      // Reports the install, once per installation, this opening and how long the
      // app was open the time before.
      AppEvents.shared.activateApp()
      return AppEvents.shared.anonymousID
    }
    .runOnQueue(.main)

    AsyncFunction("setAdvertisingId") { (allowed: Bool) in
      self.setAdvertisingId(allowed)
    }
    .runOnQueue(.main)

    AsyncFunction("accountCreated") {
      AppEvents.shared.logEvent(.completedRegistration)
    }
    .runOnQueue(.main)
  }

  private func setAdvertisingId(_ allowed: Bool) {
    Settings.shared.isAdvertiserIDCollectionEnabled = allowed
    // From iOS 17 the SDK reads Apple's answer itself. Older iPhones need this.
    Settings.shared.isAdvertiserTrackingEnabled = allowed
  }
}
