import { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, Animated, Easing, Modal, TextInput, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Asset } from 'expo-asset';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { useAppStore } from '../src/store/useAppStore';
import { GOLD } from '../src/constants/styles';
import { TEST_PERSON_BASE64, TEST_PERSON2_BASE64, TEST_PERSON3_BASE64, TEST_PERSON4_BASE64 } from '../src/constants/testPersonBase64';
import ExpoRtspPlayerView, { isRtspPlayerAvailable } from '../modules/expo-rtsp-player';
import { captureCameraSnapshot, resolveCameraTarget } from '../src/services/cameraSnapshot';

const { width, height } = Dimensions.get('window');
const SHOW_TEST_PHOTO = true;

const TEST_PHOTOS = [
  { id: 1, label: 'ERKAK 1', file: 'test_person.jpg', base64: TEST_PERSON_BASE64, image: require('../assets/test_person.jpg') },
  { id: 2, label: 'AYOL 1', file: 'test_person2.jpg', base64: TEST_PERSON2_BASE64, image: require('../assets/test_person2.jpg') },
  { id: 3, label: 'AYOL 2', file: 'test_person3.jpg', base64: TEST_PERSON3_BASE64, image: require('../assets/test_person3.jpg') },
  { id: 4, label: 'ERKAK 2', file: 'test_person4.jpg', base64: TEST_PERSON4_BASE64, image: require('../assets/test_person4.jpg') },
];

const FRAME_W = width * 0.72;
const FRAME_H = height * 0.62;
const CORNER = 28;
const BORDER = 2;

export default function CameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setUserPhoto = useAppStore((s) => s.setUserPhoto);

  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);

  const {
    cameraIp,
    cameraUser,
    cameraPassword,
    useRtspCamera,
    deviceCameraFacing,
    cameraResizeMode,
    cameraCustomUrl,
    clapCaptureEnabled,
    motionCaptureEnabled,
    loadCameraSettings,
    setCameraSettings,
  } = useAppStore();

  const rtspPlayerRef = useRef<any>(null);
  const deviceCameraRef = useRef<any>(null);

  // Settings modal state
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [inputIp, setInputIp] = useState(cameraIp);
  const [inputUser, setInputUser] = useState(cameraUser);
  const [inputPass, setInputPass] = useState(cameraPassword);
  const [inputUseRtsp, setInputUseRtsp] = useState(useRtspCamera);
  const [inputFacing, setInputFacing] = useState<'front' | 'back'>(deviceCameraFacing);
  const [inputResizeMode, setInputResizeMode] = useState<'stretch' | 'fit' | 'zoom'>(cameraResizeMode);
  const [inputCustomUrl, setInputCustomUrl] = useState(cameraCustomUrl);
  const [inputClapEnabled, setInputClapEnabled] = useState(clapCaptureEnabled);
  const [inputMotionEnabled, setInputMotionEnabled] = useState(motionCaptureEnabled);

  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [triggerReady, setTriggerReady] = useState(false);

  // Enable triggers only after 3.5s to let the RTSP stream initialize
  useEffect(() => {
    const timer = setTimeout(() => {
      setTriggerReady(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const cornerAnim = useRef(new Animated.Value(0)).current;
  const countAnim = useRef(new Animated.Value(0)).current;

  // Load persisted camera settings on mount
  useEffect(() => {
    loadCameraSettings().then(() => {
      const state = useAppStore.getState();
      setInputIp(state.cameraIp);
      setInputUser(state.cameraUser);
      setInputPass(state.cameraPassword);
      setInputUseRtsp(state.useRtspCamera);
      setInputFacing(state.deviceCameraFacing);
      setInputResizeMode(state.cameraResizeMode);
      setInputCustomUrl(state.cameraCustomUrl);
      setInputClapEnabled(state.clapCaptureEnabled);
      setInputMotionEnabled(state.motionCaptureEnabled);
    });
  }, []);



  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.012, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(cornerAnim, { toValue: 1, duration: 2800, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(cornerAnim, { toValue: 0, duration: 2800, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ])
    ).start();
  }, []);

  const startCountdown = () => {
    if (isCapturing) return;
    setIsCapturing(true);
    setCountdown(5);
    let count = 5;
    const interval = setInterval(() => {
      count--;
      // bounce anim per tick
      Animated.sequence([
        Animated.timing(countAnim, { toValue: 1, duration: 120, useNativeDriver: true }),
        Animated.timing(countAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
      if (count === 0) {
        clearInterval(interval);
        setCountdown(0);
        capturePhoto();
      } else {
        setCountdown(count);
      }
    }, 1000);
  };

  const captureFromRtsp = async (): Promise<string> => {
    if (isRtspPlayerAvailable && typeof rtspPlayerRef.current?.captureFrame === 'function') {
      try {
        const uri = await rtspPlayerRef.current.captureFrame();
        if (uri) {
          console.log('[Camera] Native 4MP HD Snapshot captured:', uri);
          return uri;
        }
      } catch (e) {
        console.warn('[Camera] Native capture failed, HTTP snapshot orqali urinamiz:', e);
      }
    }

    const target = resolveCameraTarget(streamUrl, cameraIp, cameraUser, cameraPassword);
    const uri = await captureCameraSnapshot(target);
    console.log('[Camera] HTTP HD Snapshot captured:', uri);
    return uri;
  };

  const captureFromDeviceCamera = async (): Promise<string> => {
    if (!deviceCameraRef.current) {
      throw new Error('Kamera tayyor emas. Kameraga ruxsat berilganini tekshiring.');
    }
    const photo = await deviceCameraRef.current.takePictureAsync({
      quality: 0.88,
      skipProcessing: true,
    });
    if (!photo?.uri) {
      throw new Error('Surat olinmadi. Qaytadan urinib ko\'ring.');
    }
    return photo.uri;
  };

  const capturePhoto = async () => {
    try {
      const uri = useRtspCamera ? await captureFromRtsp() : await captureFromDeviceCamera();
      setCapturedPhotoUri(uri);
    } catch (e: any) {
      console.error('Capture photo failed:', e);
      setIsCapturing(false);
      setCountdown(null);
    }
  };

  const handleCustomTestPhoto = async (base64String: string, filename: string) => {
    if (isCapturing) return;
    setIsCapturing(true);

    try {
      const localPath = FileSystem.cacheDirectory + filename;
      await FileSystem.writeAsStringAsync(localPath, base64String, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log('[Test Photo] Materialized to file:', localPath);
      setCapturedPhotoUri(localPath);
    } catch (error) {
      console.error('[Test Photo] Failed to write embedded base64 image:', error);
      setIsCapturing(false);
      setCountdown(null);
    }
  };

  const cornerOpacity = cornerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const countScale = countAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });

  const streamUrl = cameraCustomUrl && cameraCustomUrl.trim() !== ''
    ? cameraCustomUrl.trim()
    : `rtsp://${cameraUser}:${cameraPassword}@${cameraIp}:554/Streaming/Channels/102`;

  const handleGestureOrSoundTrigger = (event: any) => {
    if (!triggerReady) {
      console.log('[Native Trigger] Ignored during startup delay');
      return;
    }
    const type = event.nativeEvent?.type;
    console.log('[Native Trigger] Detected:', type);
    if (!isCapturing && countdown === null) {
      startCountdown();
    }
  };

  return (
    <View style={styles.container}>
      {/* Live RTSP/Local Player kept hidden in background for triggers and capture */}
      <View style={{ position: 'absolute', opacity: 0.01, width: 1, height: 1 }}>
        {useRtspCamera ? (
          <ExpoRtspPlayerView
            ref={rtspPlayerRef}
            streamUrl={streamUrl}
            resizeMode={cameraResizeMode}
            clapTriggerEnabled={clapCaptureEnabled}
            motionTriggerEnabled={motionCaptureEnabled}
            onGestureOrSoundTrigger={handleGestureOrSoundTrigger}
            style={{ width: 100, height: 100 }}
          />
        ) : (
          <LocalCameraSection
            facing={deviceCameraFacing}
            deviceCameraRef={deviceCameraRef}
          />
        )}
      </View>

      {/* Clean Premium Studio Background */}
      <LinearGradient
        colors={['#071925', '#050D15', '#02070C']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="close" size={20} color="#fff" />
        </TouchableOpacity>

        <View style={styles.topCenter}>
          <View style={styles.liveDot} />
          <Text style={styles.topTitle}>{useRtspCamera ? 'AI LIVE LOOK (TAPO)' : 'AI LIVE LOOK (LOCAL)'}</Text>
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => {
            const state = useAppStore.getState();
            setInputIp(state.cameraIp);
            setInputUser(state.cameraUser);
            setInputPass(state.cameraPassword);
            setInputUseRtsp(state.useRtspCamera);
            setInputFacing(state.deviceCameraFacing);
            setInputResizeMode(state.cameraResizeMode);
            setSettingsVisible(true);
          }}
        >
          <Ionicons name="settings-outline" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Frame + silhouette */}
      <View style={styles.frameArea}>
        <View style={styles.guideCopy} pointerEvents="none">
          <Text style={styles.guideEyebrow}>TO‘LIQ TANA</Text>
        </View>

        <Animated.View style={[styles.frame, { transform: [{ scale: pulseAnim }] }]}>
          {/* Corner brackets */}
          <Animated.View style={[styles.corner, styles.tl, { opacity: cornerOpacity, borderColor: GOLD.mid }]} />
          <Animated.View style={[styles.corner, styles.tr, { opacity: cornerOpacity, borderColor: GOLD.mid }]} />
          <Animated.View style={[styles.corner, styles.bl, { opacity: cornerOpacity, borderColor: GOLD.mid }]} />
          <Animated.View style={[styles.corner, styles.br, { opacity: cornerOpacity, borderColor: GOLD.mid }]} />

          {/* Silhouette hint lines */}
          <View style={styles.silhouette}>
            {/* Head circle */}
            <View style={styles.silHead} />
            {/* Body line */}
            <View style={styles.silBody} />
          </View>
        </Animated.View>
      </View>

      {/* Countdown overlay */}
      {countdown !== null && countdown > 0 && (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
          <View style={styles.countOverlay}>
            <LinearGradient
              colors={[GOLD.dark, GOLD.mid]}
              style={styles.countCircle}
            >
              <Animated.Text style={[styles.countNum, { transform: [{ scale: countScale }] }]}>
                {countdown}
              </Animated.Text>
            </LinearGradient>
          </View>
        </View>
      )}

      {/* Flash */}
      {countdown === 0 && (
        <View style={[StyleSheet.absoluteFillObject, styles.flash]} pointerEvents="none" />
      )}

      {/* Test Photos Selection Row */}
      {SHOW_TEST_PHOTO && !isCapturing && (
        <View style={styles.testPhotosRow}>
          <Text style={styles.testPhotosTitle}>TEST RASMLARI</Text>
          <View style={styles.testPhotosList}>
            {TEST_PHOTOS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.testPhotoThumb}
                onPress={() => void handleCustomTestPhoto(item.base64, item.file)}
                activeOpacity={0.7}
              >
                <View style={styles.testPhotoThumbBox}>
                  <Image source={item.image} style={styles.testPhotoThumbImg} resizeMode="cover" />
                </View>
                <Text style={styles.testPhotoThumbLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Bottom controls */}
      {!isCapturing && (
        <View style={styles.bottomBar}>
          {/* Gallery / Test Photo spacer */}
          <View style={styles.sideBtnPlaceholder} />

          {/* Capture button */}
          <TouchableOpacity style={styles.captureWrap} onPress={startCountdown} activeOpacity={0.8}>
            <LinearGradient
              colors={[`${GOLD.mid}40`, `${GOLD.mid}15`]}
              style={styles.captureOuter}
            >
              <LinearGradient
                colors={GOLD.smallGradient}
                style={styles.captureInner}
              />
            </LinearGradient>
            <Text style={styles.captureHint}>5 SONIYA</Text>
          </TouchableOpacity>

          {/* Settings button */}
          <TouchableOpacity
            style={styles.sideBtn}
            onPress={() => {
              const state = useAppStore.getState();
              setInputIp(state.cameraIp);
              setInputUser(state.cameraUser);
              setInputPass(state.cameraPassword);
              setInputUseRtsp(state.useRtspCamera);
              setInputFacing(state.deviceCameraFacing);
              setInputResizeMode(state.cameraResizeMode);
              setInputCustomUrl(state.cameraCustomUrl);
              setInputClapEnabled(state.clapCaptureEnabled);
              setInputMotionEnabled(state.motionCaptureEnabled);
              setSettingsVisible(true);
            }}
            activeOpacity={0.8}
          >
            <View style={styles.sideBtnBox}>
              <Ionicons name="settings-outline" size={22} color="#fff" />
            </View>
            <Text style={styles.sideBtnLabel} numberOfLines={1}>Sozlamalar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Settings Modal */}
      <Modal
        visible={settingsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.settingsCard}>
            <Text style={styles.settingsTitle}>Kamera Sozlamalari</Text>

            <Text style={styles.inputLabel}>Kamera turi:</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggleBtn, inputUseRtsp && styles.toggleBtnActive]}
                onPress={() => setInputUseRtsp(true)}
              >
                <Text style={[styles.toggleBtnText, inputUseRtsp && styles.toggleBtnTextActive]}>Tapo (RTSP)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, !inputUseRtsp && styles.toggleBtnActive]}
                onPress={() => setInputUseRtsp(false)}
              >
                <Text style={[styles.toggleBtnText, !inputUseRtsp && styles.toggleBtnTextActive]}>Planshet (Local)</Text>
              </TouchableOpacity>
            </View>

            {inputUseRtsp ? (
              <>
                <Text style={styles.inputLabel}>Kamera IP manzili:</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputIp}
                  onChangeText={setInputIp}
                  placeholder="Masalan: 192.168.1.50"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  keyboardType="numeric"
                />

                <Text style={styles.inputLabel}>Username (Camera Account):</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputUser}
                  onChangeText={setInputUser}
                  placeholder="Username"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.inputLabel}>Password (Camera Account):</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputPass}
                  onChangeText={setInputPass}
                  placeholder="Password"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  secureTextEntry={true}
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.inputLabel}>Yoki to'liq RTSP URL (Kabel/iPhone uchun):</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputCustomUrl}
                  onChangeText={setInputCustomUrl}
                  placeholder="rtsp://192.168.68.114/stream"
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.inputLabel}>Kamera o'lchami (Resize Mode):</Text>
                <View style={styles.toggleRow}>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputResizeMode === 'zoom' && styles.toggleBtnActive]}
                    onPress={() => setInputResizeMode('zoom')}
                  >
                    <Text style={[styles.toggleBtnText, inputResizeMode === 'zoom' && styles.toggleBtnTextActive]}>Zoom (Mos)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputResizeMode === 'fit' && styles.toggleBtnActive]}
                    onPress={() => setInputResizeMode('fit')}
                  >
                    <Text style={[styles.toggleBtnText, inputResizeMode === 'fit' && styles.toggleBtnTextActive]}>Fit (Butun)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputResizeMode === 'stretch' && styles.toggleBtnActive]}
                    onPress={() => setInputResizeMode('stretch')}
                  >
                    <Text style={[styles.toggleBtnText, inputResizeMode === 'stretch' && styles.toggleBtnTextActive]}>Cho'zish</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.inputLabel}>Planshet kamerasi yo'nalishi:</Text>
                <View style={styles.toggleRow}>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputFacing === 'back' && styles.toggleBtnActive]}
                    onPress={() => setInputFacing('back')}
                  >
                    <Text style={[styles.toggleBtnText, inputFacing === 'back' && styles.toggleBtnTextActive]}>Orqa (Back)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputFacing === 'front' && styles.toggleBtnActive]}
                    onPress={() => setInputFacing('front')}
                  >
                    <Text style={[styles.toggleBtnText, inputFacing === 'front' && styles.toggleBtnTextActive]}>Oldi (Front)</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <Text style={styles.inputLabel}>Avtomatik suratga olish (Triggers):</Text>
            <View style={styles.triggerSettingsRow}>
              <TouchableOpacity
                style={[styles.triggerSettingBtn, inputClapEnabled && styles.triggerSettingBtnActive]}
                onPress={() => setInputClapEnabled(!inputClapEnabled)}
              >
                <Ionicons 
                  name={inputClapEnabled ? "musical-notes" : "musical-notes-outline"} 
                  size={16} 
                  color={inputClapEnabled ? GOLD.mid : "rgba(255,255,255,0.6)"} 
                />
                <Text style={[styles.triggerSettingBtnText, inputClapEnabled && styles.triggerSettingBtnTextActive]}>
                  Qarsak
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.triggerSettingBtn, inputMotionEnabled && styles.triggerSettingBtnActive]}
                onPress={() => setInputMotionEnabled(!inputMotionEnabled)}
              >
                <Ionicons 
                  name={inputMotionEnabled ? "hand-left" : "hand-left-outline"} 
                  size={16} 
                  color={inputMotionEnabled ? GOLD.mid : "rgba(255,255,255,0.6)"} 
                />
                <Text style={[styles.triggerSettingBtnText, inputMotionEnabled && styles.triggerSettingBtnTextActive]}>
                  Qo'l siltash
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setSettingsVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Bekor qilish</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={() => {
                  setCameraSettings(
                    inputIp,
                    inputUser,
                    inputPass,
                    inputUseRtsp,
                    inputFacing,
                    inputResizeMode,
                    inputCustomUrl,
                    inputClapEnabled,
                    inputMotionEnabled
                  );
                  setSettingsVisible(false);
                }}
              >
                <Text style={styles.saveBtnText}>Saqlash</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {capturedPhotoUri && (
        <View style={StyleSheet.absoluteFillObject}>
          <View style={styles.confirmContainer}>
            <Image
              source={{ uri: capturedPhotoUri }}
              style={styles.confirmImg}
              resizeMode="contain"
            />
            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={[styles.confirmBtn, styles.confirmBtnRetake]}
                onPress={() => {
                  setCapturedPhotoUri(null);
                  setIsCapturing(false);
                  setCountdown(null);
                }}
              >
                <Ionicons name="refresh-outline" size={22} color="#FFFFFF" />
                <Text style={styles.confirmBtnText}>Qayta olish</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmBtn, styles.confirmBtnOk]}
                onPress={() => {
                  setUserPhoto(capturedPhotoUri);
                  setCapturedPhotoUri(null);
                  setIsCapturing(false);
                  setCountdown(null);
                  router.push('/style-selection');
                }}
              >
                <Ionicons name="checkmark" size={22} color="#071925" />
                <Text style={[styles.confirmBtnText, { color: '#071925' }]}>Tasdiqlash</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

function LocalCameraSection({ facing, deviceCameraRef }: { facing: 'front' | 'back', deviceCameraRef: React.RefObject<any> }) {
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  if (!permission?.granted) {
    return (
      <View style={styles.permissionPlaceholder}>
        <Ionicons name="camera-outline" size={48} color={GOLD.mid} />
        <Text style={styles.permissionText}>
          Planshet kamerasidan foydalanish uchun ruxsat bering.
        </Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Ruxsat berish</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <CameraView
      ref={deviceCameraRef}
      style={StyleSheet.absoluteFillObject}
      facing={facing}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  // Top bar
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8,
    zIndex: 10,
  },
  iconBtn: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: 'rgba(4,12,18,0.48)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)',
  },
  topCenter: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#FF3B30',
    shadowColor: '#FF3B30', shadowOpacity: 0.9, shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  topTitle: {
    color: '#FFFFFF', fontSize: 13, fontWeight: '800',
    letterSpacing: 2,
  },

  // Frame
  frameArea: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },
  guideCopy: {
    position: 'absolute',
    top: Math.max(112, height * 0.14),
    left: 24,
    zIndex: 3,
    maxWidth: width * 0.42,
  },
  guideEyebrow: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 2,
  },

  frame: {
    width: FRAME_W,
    height: FRAME_H,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 32,
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderWidth: BORDER,
  },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 28 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 28 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 28 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 28 },

  // Silhouette
  silhouette: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.28,
  },
  silHead: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginBottom: 12,
  },
  silBody: {
    width: 2,
    height: 120,
    backgroundColor: '#FFFFFF',
  },

  // Countdown
  countOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(4,12,18,0.22)',
  },
  countCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  countNum: { color: '#0A2937', fontSize: 52, fontWeight: '900' },

  flash: { backgroundColor: 'rgba(255,255,255,0.92)' },

  // Bottom controls
  bottomBar: {
    position: 'absolute',
    zIndex: 50,
    bottom: height * 0.14, // floating comfortable height
    left: '10%',
    right: '10%',
    height: 96,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: 'rgba(6,24,38,0.9)',
    borderRadius: 48,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  sideBtn: { alignItems: 'center', width: 96 },
  sideBtnBox: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(4,12,18,0.48)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  sideBtnLabel: {
    color: 'rgba(255,255,255,0.82)', fontSize: 9, fontWeight: '700',
    letterSpacing: 0.5, textTransform: 'uppercase',
  },

  captureWrap: { alignItems: 'center' },
  captureOuter: {
    width: 88, height: 88, borderRadius: 44,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: GOLD.mid,
    shadowColor: GOLD.mid, shadowOpacity: 0.5,
    shadowRadius: 18, shadowOffset: { width: 0, height: 0 },
  },
  captureInner: {
    width: 66, height: 66, borderRadius: 33,
  },
  captureHint: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 9, fontWeight: '700', letterSpacing: 1, marginTop: 8,
  },

  // Modal Settings
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(4,12,18,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  settingsCard: {
    backgroundColor: '#0A2840',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    maxWidth: 420,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 12,
  },
  settingsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  inputLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: 'rgba(6,24,38,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    color: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  cancelBtnText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: GOLD.mid,
  },
  saveBtnText: {
    color: '#0A2937',
    fontSize: 14,
    fontWeight: '800',
  },

  // Custom Toggle Styles
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.2)',
    borderColor: GOLD.mid,
  },
  toggleBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    fontWeight: '700',
  },
  toggleBtnTextActive: {
    color: GOLD.mid,
  },

  // Permission Placeholder
  permissionPlaceholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#061826',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  permissionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    opacity: 0.8,
  },
  permissionBtn: {
    backgroundColor: GOLD.mid,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionBtnText: {
    color: '#0A2937',
    fontSize: 14,
    fontWeight: '800',
  },
  triggerSettingsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  triggerSettingBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerSettingBtnActive: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderColor: GOLD.mid,
  },
  triggerSettingBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '700',
  },
  triggerSettingBtnTextActive: {
    color: GOLD.mid,
    fontWeight: '800',
  },
  sideBtnPlaceholder: {
    width: 60,
  },
  confirmContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    elevation: 100,
    backgroundColor: '#061826',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 24,
  },
  confirmImg: {
    width: '100%',
    height: '56%', // Contain-mode preview with plenty of visual area
    borderRadius: 24,
    backgroundColor: '#0A2840',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 36,
    width: '100%',
    maxWidth: 600,
    justifyContent: 'center',
  },
  confirmBtn: {
    flex: 1,
    minHeight: 58,
    borderRadius: 29,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  confirmBtnRetake: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(255,255,255,0.2)',
  },
  confirmBtnOk: {
    backgroundColor: GOLD.mid,
    borderColor: GOLD.mid,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  testPhotosRow: {
    position: 'absolute',
    bottom: height * 0.14 + 112, // positioned comfortably above the bottom bar
    left: '10%',
    right: '10%',
    backgroundColor: 'rgba(6,24,38,0.92)',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
    zIndex: 51,
  },
  testPhotosTitle: {
    color: GOLD.mid,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  testPhotosList: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    gap: 12,
  },
  testPhotoThumb: {
    alignItems: 'center',
    flex: 1,
  },
  testPhotoThumbBox: {
    width: 60,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(4,12,18,0.48)',
    marginBottom: 4,
  },
  testPhotoThumbImg: {
    width: '100%',
    height: '100%',
  },
  testPhotoThumbLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
