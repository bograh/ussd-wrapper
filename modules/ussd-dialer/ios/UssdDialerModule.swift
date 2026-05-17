import ExpoModulesCore

public class UssdDialerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("UssdDialer")

    AsyncFunction("isAvailable") { () -> Bool in
      return false
    }

    AsyncFunction("hasSim") { () -> Bool in
      return false
    }

    AsyncFunction("ensureCallPermission") { () -> String in
      return "denied"
    }

    AsyncFunction("dial") { (_: String) -> [String: Any] in
      return ["kind": "unsupported-platform"]
    }
  }
}
