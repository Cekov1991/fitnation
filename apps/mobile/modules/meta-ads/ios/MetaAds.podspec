Pod::Spec.new do |s|
  s.name           = 'MetaAds'
  s.version        = '1.0.0'
  s.summary        = "Tells Meta which of its ads brought someone to Fit Nation"
  s.description    = "A thin wrapper around the core of Meta's SDK that starts it only when the app says so"
  s.author         = 'Fit Nation'
  s.homepage       = 'https://joinfitnation.com'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # A fixed version: Meta lists 18.1.0 to 19.0.1 with two bugs, an empty
  # advertising ID after a yes and an app that does not open on iOS 17 and 18.
  s.dependency 'FBSDKCoreKit', '18.0.3'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '**/*.{h,m,swift}'
end
