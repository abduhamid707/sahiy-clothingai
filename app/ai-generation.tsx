import { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Animated, Easing, Dimensions, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { generateLook, analyzeOutfitParts } from '../src/services/openai';
import { getRecommendedProducts } from '../src/services/sahiyApi';
import { GOLD, FASHION_STYLES_V2, FASHION_STYLES_3 } from '../src/constants/styles';
import { GradientText } from '../src/components/GradientText';
import { theme } from '../src/theme/designTokens';
const { width, height } = Dimensions.get('window');

const PHOTO_H = Math.min(height * 0.6, 620);

const STEPS = [
  { text: 'Rasm ko\'rib chiqilmoqda',     sub: 'Gavda va yuz shakli tahlil qilinmoqda' },
  { text: 'O\'lchamlar aniqlanmoqda',     sub: 'Tana o\'lchamlari hisoblanmoqda' },
  { text: 'Uslub tanlanmoqda',            sub: 'Ranglar va matolar belgilanmoqda' },
  { text: 'Look yaratilmoqda',            sub: 'AI kiyimlarni joylashtiryapti' },
  { text: 'Detallar moslashtirilmoqda',   sub: 'Har bir kiyim tekshirilmoqda' },
  { text: 'Natija sayqallanmoqda',        sub: 'So\'nggi tuzatishlar kiritilmoqda' },
  { text: 'Kiyimlar qidirilmoqda',        sub: 'Sahiydan o\'xshashlari topilmoqda' },
  { text: 'Deyarli tayyor!',             sub: 'Bir zumda ko\'rasiz' },
];

export default function AIGenerationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userPhoto, selectedStyle, styleComplexityLevel, setCurrentLook } = useAppStore();
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [failReason, setFailReason] = useState<string | null>(null);

  // Animations
  const fadeIn   = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const stepFade = useRef(new Animated.Value(1)).current;
  const scanY    = useRef(new Animated.Value(0)).current;   // scan line
  const scanOp   = useRef(new Animated.Value(0.7)).current; // scan opacity pulse
  const ringRot  = useRef(new Animated.Value(0)).current;   // spinning ring
  const photoPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Fade in
    Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }).start();

    // Scan line — moves top→bottom repeatedly
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanY, {
          toValue: 1, duration: 2800,
          easing: Easing.inOut(Easing.ease), useNativeDriver: false,
        }),
        Animated.timing(scanY, {
          toValue: 0, duration: 0, useNativeDriver: false,
        }),
      ])
    ).start();

    // Scan opacity pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanOp, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(scanOp, { toValue: 0.35, duration: 800, useNativeDriver: true }),
      ])
    ).start();

    // Spinning ring
    Animated.loop(
      Animated.timing(ringRot, {
        toValue: 1, duration: 2000,
        easing: Easing.linear, useNativeDriver: true,
      })
    ).start();

    // Photo subtle pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(photoPulse, { toValue: 1.015, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(photoPulse, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    generate();
  }, []);

  useEffect(() => {
    // Step text crossfade
    Animated.sequence([
      Animated.timing(stepFade, { toValue: 0, duration: 100, useNativeDriver: true }),
      Animated.timing(stepFade, { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();

    // Progress bar
    Animated.timing(progress, {
      toValue: ((step + 1) / STEPS.length) * 100,
      duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start();
  }, [step]);

  const generate = async () => {
    if (!userPhoto || !selectedStyle) { router.replace('/'); return; }

    const advance = (t: number) => setStep((s) => Math.max(s, t));
    const timer = setInterval(() => setStep((s) => (s < 3 ? s + 1 : s)), 2200);

    try {
      advance(0);
      let activePrompt = selectedStyle.prompt;
      if (styleComplexityLevel === 'v2') {
        const match = FASHION_STYLES_V2.find((s) => s.id === selectedStyle.id);
        if (match) activePrompt = match.prompt;
      } else if (styleComplexityLevel === 'v3') {
        const match = FASHION_STYLES_3.find((s) => s.id === selectedStyle.id);
        if (match) activePrompt = match.prompt;
      }
      const generatedImage = await generateLook(userPhoto, activePrompt);
      clearInterval(timer);
      advance(4);

      const [extracted, products] = await Promise.all([
        analyzeOutfitParts(generatedImage).then((p) => { advance(6); return p; }),
        getRecommendedProducts(1, 12),
      ]);

      advance(7);
      await new Promise((r) => setTimeout(r, 350));

      setCurrentLook({
        id: `look_${Date.now()}`,
        style: selectedStyle,
        generatedImage: extracted.mainImageUri,
        products,
        outfitParts: extracted.outfitParts,
      });

      router.replace('/result');
    } catch (e: any) {
      clearInterval(timer);
      const msg = String(e?.message || '');
      if (msg.includes('OPENAI_BILLING_LIMIT') || msg.includes('OPENAI_QUOTA')) {
        setFailReason('OpenAI limiti tugadi. platform.openai.com → Settings → Limits da oshiring.');
      } else if (msg.includes('OPENAI_ERROR:401')) {
        setFailReason('OpenAI API kaliti noto\'g\'ri. .env faylini tekshiring.');
      } else {
        setFailReason('Rasm yaratishda muammo chiqdi. Keyinroq qayta urining.');
      }
      setFailed(true);
      await new Promise((r) => setTimeout(r, 4000));
      router.replace('/style-selection');
    }
  };

  const scanTop = scanY.interpolate({
    inputRange: [0, 1],
    outputRange: [0, height - 2],
  });
  const rotation = ringRot.interpolate({
    inputRange: [0, 1], outputRange: ['0deg', '360deg'],
  });
  const progressWidth = progress.interpolate({
    inputRange: [0, 100], outputRange: ['0%', '100%'],
  });
  const displayPercent = Math.round(((step + 1) / STEPS.length) * 100);
  const currentStep = STEPS[step];

  return (
    <Animated.View style={[styles.container, { opacity: fadeIn }]}>

      {/* ── Fullscreen contain-mode User Photo ── */}
      <View style={StyleSheet.absoluteFillObject}>
        {userPhoto ? (
          <Animated.Image
            source={{ uri: userPhoto }}
            style={[styles.fullBackgroundPhoto, { transform: [{ scale: photoPulse }] }]}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.photoPlaceholder} />
        )}
      </View>

      {/* Subtle overlay gradient (light, readable, no heavy blur) */}
      <LinearGradient
        colors={['rgba(6,24,38,0.22)', 'rgba(6,24,38,0.52)', 'rgba(6,24,38,0.92)']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Moving scan line over background */}
      <Animated.View
        style={[styles.scanLine, { top: scanTop }]}
        pointerEvents="none"
      >
        <Animated.View style={[styles.scanLineInner, { opacity: scanOp }]}>
          <LinearGradient
            colors={['transparent', `${GOLD.mid}CC`, `${GOLD.mid}FF`, `${GOLD.mid}CC`, 'transparent']}
            locations={[0, 0.2, 0.5, 0.8, 1]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFillObject}
          />
        </Animated.View>
        <LinearGradient
          colors={[`${GOLD.mid}30`, 'transparent']}
          style={styles.scanGlow}
        />
      </Animated.View>

      {/* ── Absolute Overlay UI ── */}
      <View style={[styles.overlayContent, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 36 }]} pointerEvents="none">
        {/* Top Section: Style Badge & Spinning Ring */}
        <View style={styles.topRow}>
          <View style={styles.styleBadge}>
            <Text style={styles.styleBadgeLabel}>Uslub</Text>
            <GradientText style={styles.styleBadgeName} width={180}>
              {selectedStyle?.name ?? ''}
            </GradientText>
          </View>

          <View style={styles.ringWrap}>
            <Animated.View style={[styles.ring, { transform: [{ rotate: rotation }] }]} />
            <View style={styles.ringDot} />
          </View>
        </View>

        {/* Center/Bottom Section: Progress Card and Steps */}
        <View style={styles.bottomOverlayArea}>
          {/* Current Step Text */}
          <Animated.View style={[styles.stepTextContainer, { opacity: stepFade }]}>
            <Text style={styles.stepTxt} numberOfLines={2}>
              {failed ? 'Xatolik yuz berdi' : currentStep.text}
            </Text>
            {!failed && (
              <Text style={styles.stepSubTxt}>{currentStep.sub}</Text>
            )}
            {failed && failReason && (
              <Text style={styles.errorTxt}>{failReason}</Text>
            )}
          </Animated.View>

          {/* Progress Bar & Percentage */}
          <View style={styles.barRow}>
            <View style={styles.barTrack}>
              <Animated.View style={[styles.barFill, { width: progressWidth as any }]}>
                <LinearGradient
                  colors={GOLD.premiumGradient}
                  locations={[0, 0.33, 0.66, 1]}
                  style={StyleSheet.absoluteFillObject}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                />
              </Animated.View>
            </View>
            <LinearGradient
              colors={GOLD.premiumGradient}
              locations={[0, 0.33, 0.66, 1]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.percentBadge}
            >
              <Text style={styles.percentTxt}>{displayPercent}%</Text>
            </LinearGradient>
          </View>

          {/* 8 Step dots */}
          <View style={styles.dotsRow}>
            {STEPS.map((_, i) => {
              const done = i < step;
              const cur  = i === step;
              return (
                <View key={i} style={styles.dotItem}>
                  <View style={[styles.dot, done && styles.dotDone, cur && styles.dotCur]}>
                    {done && <Text style={styles.dotCheck}>✓</Text>}
                  </View>
                  {i < STEPS.length - 1 && (
                    <View style={[styles.dotLine, done && styles.dotLineDone]} />
                  )}
                </View>
              );
            })}
          </View>

          {/* Footer */}
          <View style={styles.footerRow}>
            <GradientText style={styles.counterTxt} width={80}>
              {`${step + 1} / ${STEPS.length}`}
            </GradientText>
            <Animated.Text style={[styles.stepNameTxt, { opacity: stepFade }]} numberOfLines={1}>
              {failed ? 'Xatolik' : currentStep.text}
            </Animated.Text>
          </View>
        </View>
      </View>

    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#061826' },

  // Photo
  fullBackgroundPhoto: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: { flex: 1, backgroundColor: '#061826' },

  // Scan line
  scanLine: {
    position: 'absolute', left: 0, right: 0, height: 2,
    zIndex: 2,
  },
  scanLineInner: {
    position: 'absolute', left: 0, right: 0, height: 2,
  },
  scanGlow: {
    position: 'absolute', left: 0, right: 0,
    top: 2, height: 24,
  },

  // Absolute Content Wrapper
  overlayContent: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },

  // Top Section
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  styleBadge: {
    backgroundColor: 'rgba(6,24,38,0.72)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  styleBadgeLabel: {
    color: 'rgba(255,255,255,0.48)', fontSize: 10, fontWeight: '800',
    letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 2,
  },
  styleBadgeName: { fontSize: 18, fontWeight: '800' },

  ringWrap: {
    width: 58, height: 58, justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(6,24,38,0.72)', borderRadius: 29,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  ring: {
    position: 'absolute', width: 42, height: 42, borderRadius: 21,
    borderWidth: 2.5,
    borderColor: GOLD.mid,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ringDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: GOLD.mid,
    shadowColor: GOLD.mid, shadowOpacity: 0.9,
    shadowRadius: 6, shadowOffset: { width: 0, height: 0 },
  },

  // Bottom Section
  bottomOverlayArea: {
    backgroundColor: 'rgba(6, 24, 38, 0.85)',
    borderRadius: 24,
    padding: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  stepTextContainer: {
    marginBottom: 20,
  },
  stepTxt: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  stepSubTxt: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 16,
    marginTop: 6,
  },
  errorTxt: {
    color: theme.colors.error,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },

  // Progress Bar
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  barTrack: {
    flex: 1,
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 6,
    overflow: 'hidden',
  },
  percentBadge: {
    minWidth: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
  },
  percentTxt: { color: '#0A1F2E', fontSize: 18, fontWeight: '900' },

  // Dots
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  dotItem: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  dotDone: { backgroundColor: GOLD.mid },
  dotCur: {
    backgroundColor: 'transparent',
    borderWidth: 3, borderColor: GOLD.mid,
    width: 22, height: 22, borderRadius: 11,
  },
  dotCheck: { color: '#0A1F2E', fontSize: 9, fontWeight: '900' },
  dotLine: {
    width: Math.max(10, (width - 96 - 22 * 8) / 7), height: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 1.5,
  },
  dotLineDone: { backgroundColor: GOLD.mid },

  // Footer Row
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.10)',
    paddingTop: 16,
  },
  counterTxt: { fontSize: 14, fontWeight: '800' },
  stepNameTxt: {
    color: 'rgba(255,255,255,0.45)', fontSize: 14,
    fontWeight: '500', flex: 1, textAlign: 'right', marginLeft: 12,
  },
});
