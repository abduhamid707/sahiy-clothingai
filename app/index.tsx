import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, Dimensions,
  Image, Animated, Easing, ScrollView, TouchableOpacity,
  Modal, TextInput, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAppStore } from '../src/store/useAppStore';
import { GOLD } from '../src/constants/styles';
import { GradientText } from '../src/components/GradientText';
import { SegmentedControl, Segment } from '../src/components/SegmentedControl';
import { Lang, useLang, useT } from '../src/i18n';
import { Gender } from '../src/services/prefs';
import ExpoRtspPlayerView, { isRtspPlayerAvailable } from '../modules/expo-rtsp-player';
import { captureCameraSnapshot, resolveCameraTarget } from '../src/services/cameraSnapshot';

const { width, height } = Dimensions.get('window');

export default function StartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const {
    startSession,
    setUserPhoto,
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
    gender,
    setGender,
    setLanguage,
    loadPreferences,
  } = useAppStore();

  const t = useT();
  const lang = useLang();

  const LANGUAGE_SEGMENTS: Segment<Lang>[] = [
    { value: 'uz', label: "O'zbekcha" },
    { value: 'ru', label: 'Русский' },
  ];

  const GENDER_SEGMENTS: Segment<Gender>[] = [
    { value: 'male', label: t('gender.male'), icon: 'man-outline' },
    { value: 'female', label: t('gender.female'), icon: 'woman-outline' },
  ];

  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [triggerReady, setTriggerReady] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  // Settings state
  const [inputIp, setInputIp] = useState(cameraIp);
  const [inputUser, setInputUser] = useState(cameraUser);
  const [inputPass, setInputPass] = useState(cameraPassword);
  const [inputUseRtsp, setInputUseRtsp] = useState(useRtspCamera);
  const [inputFacing, setInputFacing] = useState<'front' | 'back'>(deviceCameraFacing);
  const [inputResizeMode, setInputResizeMode] = useState<'stretch' | 'fit' | 'zoom'>(cameraResizeMode);
  const [inputCustomUrl, setInputCustomUrl] = useState(cameraCustomUrl);
  const [inputClapEnabled, setInputClapEnabled] = useState(clapCaptureEnabled);
  const [inputMotionEnabled, setInputMotionEnabled] = useState(motionCaptureEnabled);

  const rtspPlayerRef = useRef<any>(null);
  const deviceCameraRef = useRef<any>(null);

  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(28)).current;
  const logoScale = useRef(new Animated.Value(0.84)).current;
  const bottomFade = useRef(new Animated.Value(0)).current;
  const ctaScale = useRef(new Animated.Value(1)).current;
  const countAnim = useRef(new Animated.Value(0)).current;

  const PRESS = { speed: 55, bounciness: 3, useNativeDriver: true } as const;
  const ctaIn = () => Animated.spring(ctaScale, { toValue: 0.96, ...PRESS }).start();
  const ctaOut = () => Animated.spring(ctaScale, { toValue: 1, ...PRESS }).start();

  // Load persisted camera settings on mount
  useEffect(() => {
    loadCameraSettings();
    loadPreferences();
    const timer = setTimeout(() => {
      setTriggerReady(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  // Xato xabarini bir necha soniyadan keyin avtomatik yopamiz
  useEffect(() => {
    if (!captureError) return;
    const timer = setTimeout(() => setCaptureError(null), 6000);
    return () => clearTimeout(timer);
  }, [captureError]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1, duration: 680,
        easing: Easing.out(Easing.quad), useNativeDriver: true,
      }),
      Animated.spring(slideY, { toValue: 0, tension: 68, friction: 11, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, tension: 65, friction: 10, useNativeDriver: true }),
    ]).start(() => {
      Animated.timing(bottomFade, {
        toValue: 1, duration: 380,
        easing: Easing.out(Easing.ease), useNativeDriver: true,
      }).start();
    });
  }, []);

  const startCountdown = () => {
    if (isCapturing) return;
    setCaptureError(null);
    setIsCapturing(true);
    setCountdown(5);
    let count = 5;
    const interval = setInterval(() => {
      count--;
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
    // Android dev-build'da native pleyer mavjud bo'lsa — o'shandan foydalanamiz.
    if (isRtspPlayerAvailable && typeof rtspPlayerRef.current?.captureFrame === 'function') {
      try {
        const uri = await rtspPlayerRef.current.captureFrame();
        if (uri) {
          console.log('[Camera] Native HD Snapshot captured:', uri);
          return uri;
        }
      } catch (e) {
        console.warn('[Camera] Native capture failed, HTTP snapshot orqali urinamiz:', e);
      }
    }

    // iOS / Expo Go: native modul yo'q — kameradan to'g'ridan-to'g'ri
    // HTTP snapshot (Digest auth) orqali HD rasm olamiz.
    const target = resolveCameraTarget(streamUrl, cameraIp, cameraUser, cameraPassword);
    const uri = await captureCameraSnapshot(target);
    console.log('[Camera] HTTP HD Snapshot captured:', uri);
    return uri;
  };

  const captureFromDeviceCamera = async (): Promise<string> => {
    if (!deviceCameraRef.current) {
      throw new Error(t('start.errCameraNotReady'));
    }
    const photo = await deviceCameraRef.current.takePictureAsync({
      quality: 0.88,
      skipProcessing: true,
    });
    if (!photo?.uri) {
      throw new Error(t('start.errNoPhoto'));
    }
    return photo.uri;
  };

  const capturePhoto = async () => {
    try {
      let uri = '';
      if (useRtspCamera) {
        try {
          uri = await captureFromRtsp();
        } catch (rtspErr: any) {
          console.warn('[Camera] RTSP camera capture failed, falling back to device camera:', rtspErr);
          if (deviceCameraRef.current) {
            uri = await captureFromDeviceCamera();
          } else {
            throw rtspErr;
          }
        }
      } else {
        uri = await captureFromDeviceCamera();
      }
      setCaptureError(null);
      setCapturedPhotoUri(uri);
    } catch (e: any) {
      console.error('Capture photo failed:', e);
      setCaptureError(e?.message || t('start.errCaptureGeneric'));
      setIsCapturing(false);
      setCountdown(null);
    }
  };

  const handleStart = () => {
    startSession();
    startCountdown();
  };

  const handleGestureOrSoundTrigger = (event: any) => {
    if (!triggerReady) return;
    const type = event.nativeEvent?.type;
    console.log('[Native Trigger] Detected:', type);
    if (!isCapturing && countdown === null && !settingsVisible && !capturedPhotoUri) {
      startCountdown();
    }
  };

  const streamUrl = cameraCustomUrl && cameraCustomUrl.trim() !== ''
    ? cameraCustomUrl.trim()
    : `rtsp://${cameraUser}:${cameraPassword}@${cameraIp}:554/Streaming/Channels/102`;

  const countScale = countAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });

  return (
    <View style={styles.container}>
      {/* Hidden RTSP / Camera for taking photos without preview */}
      <View style={{ position: 'absolute', opacity: 0.01, width: 1, height: 1 }}>
        {useRtspCamera && (
          <ExpoRtspPlayerView
            ref={rtspPlayerRef}
            streamUrl={streamUrl}
            resizeMode={cameraResizeMode}
            clapTriggerEnabled={clapCaptureEnabled}
            motionTriggerEnabled={motionCaptureEnabled}
            onGestureOrSoundTrigger={handleGestureOrSoundTrigger}
            style={{ width: 100, height: 100 }}
          />
        )}
        <LocalCameraSection
          facing={deviceCameraFacing}
          deviceCameraRef={deviceCameraRef}
        />
      </View>

      <LinearGradient
        colors={['#061826', '#061826', '#061826']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Settings Icon */}
      <TouchableOpacity
        style={[styles.settingsIconBtn, { top: insets.top + 16 }]}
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
      >
        <Ionicons name="settings-outline" size={24} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 36, paddingBottom: insets.bottom + 36 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.logoArea, { opacity: fade, transform: [{ scale: logoScale }] }]}>
          <View style={styles.logoGlow} />
          <LinearGradient
            colors={[`${GOLD.dark}20`, `${GOLD.mid}15`, 'transparent']}
            locations={[0, 0.45, 1]}
            style={styles.logoRing}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
          >
            <View style={styles.logoBg}>
              <Image
                source={require('../assets/logo_sahiy.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.headlineWrap, { opacity: fade, transform: [{ translateY: slideY }] }]}>
          <Text style={styles.h1}>{t('start.title1')}</Text>
          <GradientText style={styles.h1Gold} width={width - 48} align="center">
            {t('start.titleAccent')}
          </GradientText>
          <Text style={styles.h1}>{t('start.title2')}</Text>
          <Text style={styles.subtitle}>{t('start.subtitle')}</Text>
        </Animated.View>

        {/* Til va jins tanlash — Apple uslubidagi segmented control'lar */}
        <Animated.View style={[styles.selectors, { opacity: bottomFade }]}>
          <SegmentedControl
            segments={LANGUAGE_SEGMENTS}
            value={lang}
            onChange={setLanguage}
          />
          <SegmentedControl
            segments={GENDER_SEGMENTS}
            value={gender}
            onChange={setGender}
          />
        </Animated.View>

        <Animated.View style={[{ opacity: bottomFade, width: '100%', maxWidth: 360, marginTop: 22 }]}>
          <Pressable onPressIn={ctaIn} onPressOut={ctaOut} onPress={handleStart}>
            <Animated.View style={[styles.ctaBtn, { transform: [{ scale: ctaScale }] }]}>
              <LinearGradient
                colors={GOLD.btnGradient}
                locations={GOLD.btnLocations}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.ctaGrad}
              >
                <Text style={styles.ctaTxt}>{t('start.cta')}</Text>
                <View style={styles.ctaArrow}>
                  <Text style={styles.ctaArrowTxt}>›</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </Pressable>
          <Text style={styles.ctaHint}>{t('start.ctaHint')}</Text>
        </Animated.View>
      </ScrollView>

      {/* Settings Modal */}
      <Modal
        visible={settingsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.settingsCard}>
            <Text style={styles.settingsTitle}>{t('settings.title')}</Text>

            <Text style={styles.inputLabel}>{t('settings.cameraType')}</Text>
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.toggleBtn, inputUseRtsp && styles.toggleBtnActive]}
                onPress={() => setInputUseRtsp(true)}
              >
                <Text style={[styles.toggleBtnText, inputUseRtsp && styles.toggleBtnTextActive]}>{t('settings.tapoRtsp')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, !inputUseRtsp && styles.toggleBtnActive]}
                onPress={() => setInputUseRtsp(false)}
              >
                <Text style={[styles.toggleBtnText, !inputUseRtsp && styles.toggleBtnTextActive]}>{t('settings.tabletLocal')}</Text>
              </TouchableOpacity>
            </View>

            {inputUseRtsp ? (
              <>
                <Text style={styles.inputLabel}>{t('settings.cameraIp')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputIp}
                  onChangeText={setInputIp}
                  placeholder={t('settings.ipPlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  keyboardType="numeric"
                />

                <Text style={styles.inputLabel}>{t('settings.username')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputUser}
                  onChangeText={setInputUser}
                  placeholder={t('settings.usernamePlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.inputLabel}>{t('settings.password')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputPass}
                  onChangeText={setInputPass}
                  placeholder={t('settings.passwordPlaceholder')}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  secureTextEntry={true}
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.inputLabel}>{t('settings.fullRtspUrl')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={inputCustomUrl}
                  onChangeText={setInputCustomUrl}
                  placeholder="rtsp://..."
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </>
            ) : (
              <>
                <Text style={styles.inputLabel}>{t('settings.facing')}</Text>
                <View style={styles.toggleRow}>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputFacing === 'back' && styles.toggleBtnActive]}
                    onPress={() => setInputFacing('back')}
                  >
                    <Text style={[styles.toggleBtnText, inputFacing === 'back' && styles.toggleBtnTextActive]}>{t('settings.back')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.toggleBtn, inputFacing === 'front' && styles.toggleBtnActive]}
                    onPress={() => setInputFacing('front')}
                  >
                    <Text style={[styles.toggleBtnText, inputFacing === 'front' && styles.toggleBtnTextActive]}>{t('settings.front')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {inputUseRtsp && !isRtspPlayerAvailable && (
              <Text style={styles.settingsHint}>{t('settings.rtspHint')}</Text>
            )}

            <Text style={styles.inputLabel}>{t('settings.triggers')}</Text>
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
                  {t('settings.clap')}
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
                  {t('settings.wave')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setSettingsVisible(false)}
              >
                <Text style={styles.cancelBtnText}>{t('settings.cancel')}</Text>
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
                <Text style={styles.saveBtnText}>{t('settings.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Countdown overlay */}
      {countdown !== null && countdown > 0 && (
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 50, elevation: 50 }]} pointerEvents="none">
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

      {/* Rasm olinayotganda aylanadigan yuklanish ekrani (Circular Spinner) */}
      {countdown === 0 && !capturedPhotoUri && (
        <View style={[StyleSheet.absoluteFillObject, styles.loadingOverlay, { zIndex: 60, elevation: 60 }]} pointerEvents="none">
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={GOLD.mid} />
            <Text style={styles.loadingText}>{t('start.capturing') || 'Suratga olinmoqda...'}</Text>
          </View>
        </View>
      )}

      {/* Xatolik xabari */}
      {captureError && !capturedPhotoUri && (
        <View style={[styles.errorToast, { bottom: insets.bottom + 28 }]} pointerEvents="box-none">
          <Ionicons name="alert-circle-outline" size={20} color="#FF8A80" />
          <Text style={styles.errorToastText}>{captureError}</Text>
        </View>
      )}

      {/* Confirm Screen Overlay */}
      {capturedPhotoUri && (
        <View style={[StyleSheet.absoluteFillObject, { zIndex: 100, elevation: 100 }]}>
          <View style={styles.confirmContainer}>
            <Text style={styles.confirmTitle}>{t('start.confirmTitle')}</Text>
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
                <Text style={styles.confirmBtnText}>{t('start.retake')}</Text>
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
                <Text style={[styles.confirmBtnText, { color: '#071925' }]}>{t('start.confirm')}</Text>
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

  if (!permission?.granted) return null;

  return (
    <CameraView
      ref={deviceCameraRef}
      style={StyleSheet.absoluteFillObject}
      facing={facing}
    />
  );
}

const LOGO_BOX = 108;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#061826' },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  settingsIconBtn: {
    position: 'absolute',
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },

  logoArea: { alignItems: 'center', marginBottom: 32 },
  logoGlow: {
    position: 'absolute',
    width: LOGO_BOX + 56,
    height: LOGO_BOX + 56,
    borderRadius: (LOGO_BOX + 56) / 2,
    backgroundColor: `${GOLD.mid}15`,
    top: -(56 / 2),
    left: -(56 / 2),
  },
  logoRing: {
    width: LOGO_BOX,
    height: LOGO_BOX,
    borderRadius: LOGO_BOX / 2,
    padding: 2,
    borderWidth: 1,
    borderColor: `${GOLD.mid}25`,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  logoBg: {
    width: LOGO_BOX - 6,
    height: LOGO_BOX - 6,
    borderRadius: (LOGO_BOX - 6) / 2,
    backgroundColor: 'rgba(255,255,255,0.04)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  logo: { width: LOGO_BOX - 22, height: LOGO_BOX - 22 },

  headlineWrap: { alignItems: 'center', marginBottom: 26 },

  selectors: {
    width: '100%',
    maxWidth: 360,
    gap: 10,
  },

  h1: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 50,
    textAlign: 'center',
  },
  h1Gold: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 50,
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 14,
    fontWeight: '400',
  },

  ctaBtn: {
    borderRadius: 30,
    overflow: 'hidden',
    shadowColor: GOLD.mid,
    shadowOpacity: 0.45,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 16,
    marginBottom: 14,
  },
  ctaGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  ctaTxt: { color: '#0A1F2E', fontSize: 14, fontWeight: '900', letterSpacing: 2.5 },
  ctaArrow: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: 'rgba(10,31,46,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  ctaArrowTxt: { color: '#0A1F2E', fontSize: 18, fontWeight: '700', marginTop: -1 },

  ctaHint: {
    color: 'rgba(255,255,255,0.22)',
    fontSize: 11.5,
    textAlign: 'center',
    fontWeight: '400',
  },

  // Countdown
  countOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(4,12,18,0.4)',
  },
  countCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  loadingOverlay: {
    backgroundColor: 'rgba(6, 24, 38, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: '#0A2840',
    paddingHorizontal: 32,
    paddingVertical: 24,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Xatolik xabari
  errorToast: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(60,12,16,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(255,138,128,0.45)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    zIndex: 70,
    elevation: 70,
  },
  errorToastText: {
    flex: 1,
    color: '#FFD9D4',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },

  settingsHint: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 16,
    marginTop: -6,
  },

  // Confirm Overlay
  confirmContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#061826',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 48,
  },
  confirmTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 24,
  },
  confirmImg: {
    width: '100%',
    height: '56%',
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
});
