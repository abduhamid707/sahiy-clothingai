package expo.modules.rtspplayer

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Matrix
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.TextureView
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.common.PlaybackException
import androidx.media3.common.VideoSize
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.rtsp.RtspMediaSource
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.Promise
import expo.modules.kotlin.views.ExpoView
import expo.modules.kotlin.viewevent.EventDispatcher
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import kotlin.concurrent.thread
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response

@OptIn(UnstableApi::class)
class ExpoRtspPlayerView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val TAG = "ExpoRtspPlayerView"
  private val textureView: TextureView
  private var player: ExoPlayer? = null
  private var currentStreamUrl: String = ""
  private val mainHandler = Handler(Looper.getMainLooper())
  private var isReleased = false

  // Event dispatcher
  val onGestureOrSoundTrigger by EventDispatcher<Map<String, String>>()

  private var isClapTriggerEnabled = false
  private var isMotionTriggerEnabled = false
  private var clapDetector: ClapDetector? = null
  private val motionHandler = Handler(Looper.getMainLooper())
  private var lastMotionTime = 0L

  private val motionExecutor = java.util.concurrent.Executors.newSingleThreadExecutor()

  private val motionRunnable = object : Runnable {
    override fun run() {
      if (isReleased || !isMotionTriggerEnabled) return
      mainHandler.post {
        if (!isReleased && isMotionTriggerEnabled) {
          try {
            val bitmap = textureView.getBitmap(64, 64)
            if (bitmap != null) {
              motionExecutor.execute {
                detectMotion(bitmap)
              }
            }
          } catch (e: Exception) {
            Log.e(TAG, "Error getting texture bitmap: ${e.message}")
          }
        }
      }
      motionHandler.postDelayed(this, 300) // check every 300ms
    }
  }

  private var videoWidth = 0
  private var videoHeight = 0
  private var resizeMode = "stretch" // "stretch", "fit", "zoom"

  init {
    textureView = TextureView(context)
    val layoutParams = FrameLayout.LayoutParams(
      ViewGroup.LayoutParams.MATCH_PARENT,
      ViewGroup.LayoutParams.MATCH_PARENT
    )
    textureView.layoutParams = layoutParams
    addView(textureView)

    textureView.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
      adjustAspectRatio()
    }

    initializePlayer()
  }

  private fun initializePlayer() {
    if (isReleased) return

    val loadControl = DefaultLoadControl.Builder()
      .setBufferDurationsMs(
        100, // minBufferMs
        500, // maxBufferMs
        50,  // bufferForPlaybackMs
        100  // bufferForPlaybackAfterRebufferMs
      )
      .build()

    val newPlayer = ExoPlayer.Builder(context)
      .setLoadControl(loadControl)
      .build()

    newPlayer.setVideoTextureView(textureView)
    newPlayer.playWhenReady = true

    newPlayer.addListener(object : Player.Listener {
      override fun onPlayerError(error: PlaybackException) {
        Log.e(TAG, "Player error: ${error.message}", error)
        scheduleReconnect()
      }

      override fun onPlaybackStateChanged(playbackState: Int) {
        if (playbackState == Player.STATE_ENDED) {
          Log.i(TAG, "Stream ended. Reconnecting...")
          scheduleReconnect()
        }
      }

      override fun onVideoSizeChanged(videoSize: VideoSize) {
        videoWidth = videoSize.width
        videoHeight = videoSize.height
        Log.i(TAG, "Video size changed: ${videoWidth}x${videoHeight}")
        mainHandler.post {
          adjustAspectRatio()
        }
      }
    })

    player = newPlayer
  }

  private fun adjustAspectRatio() {
    val viewWidth = width
    val viewHeight = height
    if (viewWidth == 0 || viewHeight == 0 || videoWidth == 0 || videoHeight == 0) {
      return
    }

    val matrix = Matrix()
    val sx = viewWidth.toFloat() / videoWidth
    val sy = viewHeight.toFloat() / videoHeight

    // Calculate center point
    val px = viewWidth / 2f
    val py = viewHeight / 2f

    when (resizeMode) {
      "fit" -> {
        // Fit within view boundaries, showing black bars
        val scale = Math.min(sx, sy)
        matrix.postScale(scale / sx, scale / sy, px, py)
      }
      "zoom" -> {
        // Fill view boundaries, cropping excess
        val scale = Math.max(sx, sy)
        matrix.postScale(scale / sx, scale / sy, px, py)
      }
      else -> {
        // "stretch" - default, stretch to fill view (standard Matrix, no scaling)
      }
    }
    textureView.setTransform(matrix)
  }

  private fun scheduleReconnect() {
    mainHandler.removeCallbacksAndMessages(null)
    mainHandler.postDelayed({
      reconnect()
    }, 3000) // retry after 3 seconds
  }

  private fun reconnect() {
    if (isReleased || currentStreamUrl.isEmpty()) return
    Log.i(TAG, "Reconnecting to $currentStreamUrl")
    player?.stop()
    
    val mediaItem = MediaItem.fromUri(currentStreamUrl)
    val mediaSource = RtspMediaSource.Factory()
      .setForceUseRtpTcp(true)
      .createMediaSource(mediaItem)

    player?.setMediaSource(mediaSource)
    player?.prepare()
    player?.playWhenReady = true
  }

  fun setStreamUrl(url: String) {
    if (url == currentStreamUrl) return
    currentStreamUrl = url
    Log.i(TAG, "Setting stream URL to: $url")
    reconnect()
  }

  fun setResizeMode(mode: String) {
    if (mode == resizeMode) return
    resizeMode = mode
    Log.i(TAG, "Setting resize mode to: $mode")
    mainHandler.post {
      adjustAspectRatio()
    }
  }

  private fun cropBitmapToMatchView(
    bitmap: Bitmap,
    viewWidth: Int,
    viewHeight: Int,
    videoWidth: Int,
    videoHeight: Int,
    mode: String
  ): Bitmap {
    if (viewWidth <= 0 || viewHeight <= 0 || videoWidth <= 0 || videoHeight <= 0) {
      return bitmap
    }

    val bitmapWidth = bitmap.width
    val bitmapHeight = bitmap.height
    val targetRatio = viewWidth.toFloat() / viewHeight

    return when (mode) {
      "zoom" -> {
        val currentRatio = bitmapWidth.toFloat() / bitmapHeight
        if (currentRatio > targetRatio) {
          val newWidth = (bitmapHeight * targetRatio).toInt()
          if (newWidth > 0 && newWidth <= bitmapWidth) {
            val startX = (bitmapWidth - newWidth) / 2
            Bitmap.createBitmap(bitmap, startX, 0, newWidth, bitmapHeight)
          } else {
            bitmap
          }
        } else {
          val newHeight = (bitmapWidth / targetRatio).toInt()
          if (newHeight > 0 && newHeight <= bitmapHeight) {
            val startY = (bitmapHeight - newHeight) / 2
            Bitmap.createBitmap(bitmap, 0, startY, bitmapWidth, newHeight)
          } else {
            bitmap
          }
        }
      }
      "fit" -> {
        bitmap
      }
      else -> {
        Bitmap.createScaledBitmap(bitmap, viewWidth, viewHeight, true)
      }
    }
  }

  private fun computeDigestHeader(wwwAuth: String, method: String, uri: String, user: String, pass: String): String {
    fun parseHeader(header: String, key: String): String {
      val pattern = java.util.regex.Pattern.compile("""$key="?([^",]+)"?""")
      val matcher = pattern.matcher(header)
      return if (matcher.find()) matcher.group(1) ?: "" else ""
    }
    val realm = parseHeader(wwwAuth, "realm")
    val nonce = parseHeader(wwwAuth, "nonce")
    val qop = parseHeader(wwwAuth, "qop")
    val opaque = parseHeader(wwwAuth, "opaque")

    fun md5(input: String): String {
      val md = java.security.MessageDigest.getInstance("MD5")
      val bytes = md.digest(input.toByteArray(Charsets.UTF_8))
      val sb = StringBuilder()
      for (b in bytes) {
        sb.append(String.format("%02x", b.toInt() and 0xff))
      }
      return sb.toString()
    }

    val ha1 = md5("$user:$realm:$pass")
    val ha2 = md5("$method:$uri")
    val cnonce = md5("${System.currentTimeMillis()}:${Math.random()}")
    val nc = "00000001"

    val qopVal = if (qop.contains("auth")) "auth" else qop

    val response = if (qopVal.isNotEmpty()) {
      md5("$ha1:$nonce:$nc:$cnonce:$qopVal:$ha2")
    } else {
      md5("$ha1:$nonce:$ha2")
    }

    var header = "Digest username=\"$user\",realm=\"$realm\",nonce=\"$nonce\",uri=\"$uri\",cnonce=\"$cnonce\",nc=$nc,response=\"$response\""
    if (qopVal.isNotEmpty()) {
      header += ",qop=\"$qopVal\""
    }
    if (opaque.isNotEmpty()) {
      header += ",opaque=\"$opaque\""
    }
    return header
  }

  fun captureFrame(promise: Promise) {
    thread {
      try {
        var ip = "192.168.68.64"
        var user = "admin"
        var pass = "Sahiyai2026"

        val userInfo = if (currentStreamUrl.contains("@")) {
          currentStreamUrl.substringAfter("://").substringBefore("@")
        } else ""

        if (userInfo.contains(":")) {
          user = userInfo.substringBefore(":")
          pass = userInfo.substringAfter(":")
        }

        val hostInfo = if (currentStreamUrl.contains("@")) {
          currentStreamUrl.substringAfter("@")
        } else if (currentStreamUrl.contains("://")) {
          currentStreamUrl.substringAfter("://")
        } else {
          currentStreamUrl
        }

        if (hostInfo.isNotEmpty()) {
          ip = if (hostInfo.contains(":")) hostInfo.substringBefore(":") else hostInfo.substringBefore("/")
        }

        val uriPath = "/ISAPI/Streaming/channels/101/picture"
        val urlStr = "http://$ip$uriPath"
        Log.i(TAG, "Attempting OkHttp 4MP ISAPI snapshot download from: $urlStr (User: $user)")

        val client = OkHttpClient.Builder()
          .connectTimeout(6, java.util.concurrent.TimeUnit.SECONDS)
          .readTimeout(6, java.util.concurrent.TimeUnit.SECONDS)
          .build()

        // 1. First Request to get 401 and WWW-Authenticate header
        val req1 = Request.Builder()
          .url(urlStr)
          .build()

        val resp1 = client.newCall(req1).execute()
        val authHeader = resp1.header("WWW-Authenticate")
        val code1 = resp1.code
        resp1.close()

        Log.i(TAG, "Step 1 HTTP Code: $code1, WWW-Authenticate: $authHeader")

        var finalFile: File? = null

        if (code1 == 401 && authHeader != null) {
          val digestHeader = computeDigestHeader(authHeader, "GET", uriPath, user, pass)
          Log.i(TAG, "Generated Digest Authorization Header: $digestHeader")

          val req2 = Request.Builder()
            .url(urlStr)
            .header("Authorization", digestHeader)
            .build()

          val resp2 = client.newCall(req2).execute()
          Log.i(TAG, "Step 2 HTTP Code: ${resp2.code}, Content-Length: ${resp2.header("Content-Length")}")

          if (resp2.isSuccessful) {
            val body = resp2.body
            if (body != null) {
              val cacheDir = context.cacheDir
              val file = File(cacheDir, "rtsp_capture_${System.currentTimeMillis()}.jpg")
              file.outputStream().use { out ->
                body.byteStream().copyTo(out)
              }
              finalFile = file
            }
          } else {
            Log.e(TAG, "Step 2 failed with HTTP status code: ${resp2.code}")
          }
          resp2.close()
        }

        if (finalFile != null && finalFile.exists() && finalFile.length() > 0) {
          val fileUri = "file://${finalFile.absolutePath}"
          Log.i(TAG, "Successfully captured 4MP ISAPI HD snapshot (${finalFile.length()} bytes): $fileUri")
          mainHandler.post {
            promise.resolve(fileUri)
          }
          return@thread
        } else {
          Log.e(TAG, "4MP ISAPI HD Snapshot capture failed to produce a valid file")
        }
      } catch (e: Exception) {
        Log.e(TAG, "Exception during 4MP ISAPI snapshot fetch: ${e.message}", e)
      }

      // DO NOT return blurry low-res fallback! Reject if 4MP HD fails.
      mainHandler.post {
        promise.reject("CAPTURE_FAILED", "Kameradan 4MP HD rasm olib bo'lmadi. Iltimos qayta urinib ko'ring.", null)
      }
    }
  }

  // Handle Android Lifecycle
  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    isReleased = false
    if (player == null) {
      initializePlayer()
      reconnect()
    }
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    releasePlayer()
  }

  fun setClapTriggerEnabled(enabled: Boolean) {
    if (isClapTriggerEnabled == enabled) return
    isClapTriggerEnabled = enabled
    if (enabled) {
      startClapDetector()
    } else {
      stopClapDetector()
    }
  }

  fun setMotionTriggerEnabled(enabled: Boolean) {
    if (isMotionTriggerEnabled == enabled) return
    isMotionTriggerEnabled = enabled
    if (enabled) {
      startMotionDetector()
    } else {
      stopMotionDetector()
    }
  }

  private fun startClapDetector() {
    stopClapDetector()
    val detector = ClapDetector {
      mainHandler.post {
        if (isClapTriggerEnabled) {
          Log.i(TAG, "Clap detected, triggering camera!")
          onGestureOrSoundTrigger(mapOf("type" to "clap"))
        }
      }
    }
    clapDetector = detector
    detector.start()
  }

  private fun stopClapDetector() {
    clapDetector?.stop()
    clapDetector = null
  }

  private fun startMotionDetector() {
    motionHandler.removeCallbacks(motionRunnable)
    motionHandler.postDelayed(motionRunnable, 1000) // start after 1s delay
  }

  private fun stopMotionDetector() {
    motionHandler.removeCallbacks(motionRunnable)
    motionDetector.reset()
  }

  private val motionDetector = MotionDetector {
    val now = System.currentTimeMillis()
    if (now - lastMotionTime > 3000) { // debounce motion trigger for 3 seconds
      lastMotionTime = now
      Log.i(TAG, "Motion/Wave detected, triggering camera!")
      onGestureOrSoundTrigger(mapOf("type" to "motion"))
    }
  }

  private fun detectMotion(bitmap: Bitmap) {
    motionDetector.detect(bitmap)
  }

  private fun releasePlayer() {
    isReleased = true
    stopClapDetector()
    stopMotionDetector()
    mainHandler.removeCallbacksAndMessages(null)
    player?.let {
      try {
        it.stop()
        it.release()
      } catch (e: Exception) {
        Log.e(TAG, "Error releasing ExoPlayer: ${e.message}", e)
      }
    }
    player = null
  }
}

class ClapDetector(private val onClap: () -> Unit) {
  private var isRunning = false
  private var audioRecord: AudioRecord? = null
  private val sampleRate = 8000
  private val bufferSize = AudioRecord.getMinBufferSize(
    sampleRate,
    AudioFormat.CHANNEL_IN_MONO,
    AudioFormat.ENCODING_PCM_16BIT
  )

  fun start() {
    if (isRunning) return
    isRunning = true
    thread {
      try {
        audioRecord = AudioRecord(
          MediaRecorder.AudioSource.MIC,
          sampleRate,
          AudioFormat.CHANNEL_IN_MONO,
          AudioFormat.ENCODING_PCM_16BIT,
          bufferSize
        )
        val buffer = ShortArray(bufferSize)
        audioRecord?.startRecording()

        var lastClapTime = 0L

        while (isRunning) {
          val read = audioRecord?.read(buffer, 0, buffer.size) ?: 0
          if (read > 0) {
            var maxVal = 0
            for (i in 0 until read) {
              val value = Math.abs(buffer[i].toInt())
              if (value > maxVal) {
                maxVal = value
              }
            }

            // Threshold: sudden loud sound. Max amplitude of 16-bit PCM is 32767.
            // Let's set a threshold of 10000 for a clap.
            if (maxVal > 10000) {
              val now = System.currentTimeMillis()
              // Debounce clap to prevent multiple triggers in 2 seconds
              if (now - lastClapTime > 2000) {
                lastClapTime = now
                onClap()
              }
            }
          }
          Thread.sleep(50) // poll every 50ms
        }
      } catch (e: Exception) {
        e.printStackTrace()
      } finally {
        stop()
      }
    }
  }

  fun stop() {
    isRunning = false
    try {
      audioRecord?.stop()
      audioRecord?.release()
    } catch (e: Exception) {
      // ignore
    }
    audioRecord = null
  }
}

class MotionDetector(private val onMotion: () -> Unit) {
  private var lastBitmap: Bitmap? = null
  private val threshold = 0.12 // 12% difference threshold

  fun detect(currentBitmap: Bitmap) {
    val smallWidth = 8
    val smallHeight = 8

    try {
      // Resize current bitmap to 8x8 to average color values and remove noise
      val smallCurrent = Bitmap.createScaledBitmap(currentBitmap, smallWidth, smallHeight, false)
      val prev = lastBitmap

      if (prev != null) {
        var diffSum = 0.0
        val totalPixels = smallWidth * smallHeight

        for (x in 0 until smallWidth) {
          for (y in 0 until smallHeight) {
            val c1 = smallCurrent.getPixel(x, y)
            val c2 = prev.getPixel(x, y)

            // Extract RGB
            val r1 = (c1 shr 16) and 0xff
            val g1 = (c1 shr 8) and 0xff
            val b1 = c1 and 0xff

            val r2 = (c2 shr 16) and 0xff
            val g2 = (c2 shr 8) and 0xff
            val b2 = c2 and 0xff

            // Calculate normalized absolute difference
            val diff = (Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2)) / (3.0 * 255.0)
            diffSum += diff
          }
        }

        val avgDiff = diffSum / totalPixels
        if (avgDiff > threshold) {
          onMotion()
        }
      }

      // Clean up and save last bitmap
      lastBitmap?.recycle()
      lastBitmap = smallCurrent
    } catch (e: Exception) {
      e.printStackTrace()
    }
  }

  fun reset() {
    lastBitmap?.recycle()
    lastBitmap = null
  }
}
