Pod::Spec.new do |s|
  s.name           = 'UssdDialer'
  s.version        = '0.1.0'
  s.summary        = 'iOS stub for the MoMoHub USSD dialer'
  s.description    = 'Returns unsupported-platform on iOS. Real implementation is Android only.'
  s.author         = ''
  s.homepage       = 'https://example.com'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.swift_version  = '5.4'
  s.source_files   = "**/*.{h,m,swift}"
end
