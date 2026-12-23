---
status: accepted
---

# Meta's ad kit starts only where the ads run

Meta can only tell which of its ads brought someone to the app if the app carries Meta's SDK. Used the normal way, that SDK starts with the app and contacts Meta on every phone in the world, also with all its switches off, and the ready-made React Native package (`react-native-fbsdk-next`) can't start it later. Our ads run in the United States, and people in Europe would have to say yes first. So we took only the core of the SDK into a small native module of our own (`apps/mobile/modules/meta-ads`) and nothing in it runs until `src/lib/ads.ts` starts it. `src/lib/adTracking.ts` decides that, from the phone's time zone, the age in the profile, the switch under Profile → Account and, on an iPhone, the answer to Apple's question.

Meta's servers learn about subscriptions through RevenueCat, which gets one thing from the app for it: the random number Meta's SDK gave this installation. RevenueCat can also match on the phone's own identifiers, but those can't be taken back once they are set, and the switch has to be able to take everything back.

## Consequences

- The privacy policy ("Ads & Measurement") lists what Meta receives, where, and how to turn it off. The three change together: the policy, `adTracking.ts` and `modules/meta-ads`.
- Two settings in Meta's dashboard are stronger than the app's own and would break the policy: logging in-app events automatically, and Automatic Advanced Matching (it reads what people type). Both must be off before Meta's ids go into `app.json`.
- The SDK's version is fixed on both platforms and only moved by hand. On iOS, Meta lists 18.1.0 to 19.0.1 with an empty advertising ID after a yes and an app that doesn't open on iOS 17 and 18. On Android, 19 starts sending what is on the screen.
- Without the ids in `app.json` everything here is off: no question, no switch, and no advertising ID permission on Google Play.
