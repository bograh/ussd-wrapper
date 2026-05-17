package expo.modules.ussddialer

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.telephony.TelephonyManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class UssdDialerModule : Module() {
  private val activity: Activity?
    get() = appContext.activityProvider?.currentActivity

  private val context: Context
    get() = appContext.reactContext!!

  override fun definition() = ModuleDefinition {
    Name("UssdDialer")

    AsyncFunction("isAvailable") {
      val tm = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
      tm != null
    }

    AsyncFunction("hasSim") {
      val tm = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
        ?: return@AsyncFunction false
      tm.simState == TelephonyManager.SIM_STATE_READY
    }

    AsyncFunction("ensureCallPermission") { promise: Promise ->
      val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
        PackageManager.PERMISSION_GRANTED
      if (granted) {
        promise.resolve("granted")
        return@AsyncFunction
      }
      val act = activity
      if (act == null) {
        promise.resolve("denied")
        return@AsyncFunction
      }
      ActivityCompat.requestPermissions(act, arrayOf(Manifest.permission.CALL_PHONE), 4242)
      val nowGranted = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
        PackageManager.PERMISSION_GRANTED
      promise.resolve(if (nowGranted) "granted" else "denied")
    }

    AsyncFunction("dial") { ussdCode: String, promise: Promise ->
      try {
        val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.CALL_PHONE) ==
          PackageManager.PERMISSION_GRANTED
        if (!granted) {
          promise.resolve(mapOf("kind" to "permission-denied"))
          return@AsyncFunction
        }
        val tm = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
        if (tm == null || tm.simState != TelephonyManager.SIM_STATE_READY) {
          promise.resolve(mapOf("kind" to "no-sim"))
          return@AsyncFunction
        }
        val encoded = Uri.encode(ussdCode)
        val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$encoded")).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        promise.resolve(mapOf("kind" to "dialed"))
      } catch (e: SecurityException) {
        promise.resolve(mapOf("kind" to "permission-denied"))
      } catch (e: Throwable) {
        promise.resolve(mapOf("kind" to "unknown-error", "message" to (e.message ?: "unknown")))
      }
    }
  }
}
