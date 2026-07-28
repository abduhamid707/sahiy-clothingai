package expo.modules.rtspplayer

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise

class ExpoRtspPlayerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ExpoRtspPlayer")

    View(ExpoRtspPlayerView::class) {
      Prop("streamUrl") { view: ExpoRtspPlayerView, prop: String ->
        view.setStreamUrl(prop)
      }

      Prop("resizeMode") { view: ExpoRtspPlayerView, prop: String ->
        view.setResizeMode(prop)
      }

      Prop("clapTriggerEnabled") { view: ExpoRtspPlayerView, prop: Boolean ->
        view.setClapTriggerEnabled(prop)
      }

      Prop("motionTriggerEnabled") { view: ExpoRtspPlayerView, prop: Boolean ->
        view.setMotionTriggerEnabled(prop)
      }

      Events("onGestureOrSoundTrigger")

      AsyncFunction("captureFrame") { view: ExpoRtspPlayerView, promise: Promise ->
        view.captureFrame(promise)
      }
    }
  }
}
