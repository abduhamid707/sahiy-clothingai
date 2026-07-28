import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView,
  Dimensions, Image, Animated, Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../src/store/useAppStore';
import { FASHION_STYLES, GOLD } from '../src/constants/styles';
import { Style } from '../src/types';
import { GradientText } from '../src/components/GradientText';
import { TKey, useT } from '../src/i18n';

const { width, height } = Dimensions.get('window');
const PAGE_PAD = 16;
const GAP = 12;
const CARD_W = (width - PAGE_PAD * 2 - GAP) / 2;
const CARD_H = Math.round(CARD_W * 0.9);

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const STYLE_CONFIG: Record<string, {
  accent: string;
  icon: IoniconsName;
  image: any;
  imageFemale: any;
}> = {
  classic: {
    accent: '#55B9F3', icon: 'shirt-outline',
    image: require('../assets/styles/classic.jpg'),
    imageFemale: require('../assets/styles/women/classic.jpg'),
  },
  'old-money': {
    accent: '#E3A74E', icon: 'diamond-outline',
    image: require('../assets/styles/oldmoney.jpg'),
    imageFemale: require('../assets/styles/women/oldmoney.jpg'),
  },
  'smart-casual': {
    accent: '#5CB4EA', icon: 'briefcase-outline',
    image: require('../assets/styles/smartcasual.jpg'),
    imageFemale: require('../assets/styles/women/smartcasual.jpg'),
  },
  travel: {
    accent: '#56C995', icon: 'airplane-outline',
    image: require('../assets/styles/travvel.jpg'),
    imageFemale: require('../assets/styles/women/travel.jpg'),
  },
  summer: {
    accent: '#F5A23E', icon: 'sunny-outline',
    image: require('../assets/styles/summer.jpg'),
    imageFemale: require('../assets/styles/women/summer.jpg'),
  },
  streetwear: {
    accent: '#9D5BE8', icon: 'layers-outline',
    image: require('../assets/styles/streetwear.jpg'),
    imageFemale: require('../assets/styles/women/streetwear.jpg'),
  },
  elegant: {
    accent: '#D45698', icon: 'sparkles-outline',
    image: require('../assets/styles/elegant.jpg'),
    imageFemale: require('../assets/styles/women/elegant.jpg'),
  },
  minimal: {
    accent: '#9999BB', icon: 'remove-outline',
    image: require('../assets/styles/minimal.jpg'),
    imageFemale: require('../assets/styles/women/minimal.jpg'),
  },
};

const AVAILABLE_STYLES = FASHION_STYLES.filter((style) => STYLE_CONFIG[style.id]);
const PRESS_SPRING = { speed: 55, bounciness: 3, useNativeDriver: true } as const;

export default function StyleSelectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useT();
  const setSelectedStyle = useAppStore((state) => state.setSelectedStyle);
  const userPhoto = useAppStore((state) => state.userPhoto);
  const gender = useAppStore((state) => state.gender);
  const styleComplexityLevel = useAppStore((state) => state.styleComplexityLevel);
  const setStyleComplexityLevel = useAppStore((state) => state.setStyleComplexityLevel);
  const headerFade = useRef(new Animated.Value(0)).current;
  const anims = useRef(AVAILABLE_STYLES.map(() => new Animated.Value(0))).current;
  const pressAnims = useRef(AVAILABLE_STYLES.map(() => new Animated.Value(1))).current;

  const [photoOpen, setPhotoOpen] = useState(false);

  useEffect(() => {
    Animated.timing(headerFade, {
      toValue: 1, duration: 380, useNativeDriver: true,
    }).start();
    Animated.stagger(45, anims.map((anim) =>
      Animated.spring(anim, {
        toValue: 1, tension: 72, friction: 11, useNativeDriver: true,
      })
    )).start();
  }, []);

  const handleSelect = (style: Style) => {
    setSelectedStyle(style);
    router.push('/ai-generation');
  };

  const retakePhoto = () => {
    setPhotoOpen(false);
    router.replace('/');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Modal
        visible={photoOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPhotoOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.fsPhotoHeader}>
            <Pressable style={styles.fsModalClose} onPress={() => setPhotoOpen(false)}>
              <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.fsPhotoTitle}>{t('styleSel.yourPhoto')}</Text>
            <View style={{ width: 44 }} />
          </View>

          {userPhoto && (
            <Image source={{ uri: userPhoto }} style={styles.fsPhotoPreview} resizeMode="contain" />
          )}

          <View style={styles.fsPhotoFooter}>
            <Pressable style={styles.fsRetakeBtn} onPress={retakePhoto}>
              <Ionicons name="camera-reverse-outline" size={22} color="#071925" />
              <Text style={styles.fsRetakeText}>{t('styleSel.retakePhoto')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Animated.View style={[styles.header, { opacity: headerFade }]}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
        >
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>{t('styleSel.headerTitle')}</Text>

        {userPhoto ? (
          <Pressable
            style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}
            onPress={() => setPhotoOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('styleSel.a11yPhoto')}
          >
            <Image source={{ uri: userPhoto }} style={styles.avatar} resizeMode="cover" />
            <View style={styles.avatarRing} />
            <View style={styles.avatarStatus} />
          </Pressable>
        ) : (
          <Pressable style={styles.circleBtn} onPress={retakePhoto}>
            <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
          </Pressable>
        )}
      </Animated.View>

      <Animated.View style={[styles.titleWrap, { opacity: headerFade }]}>
        <Text style={styles.title}>{t('styleSel.title1')}</Text>
        <GradientText
          style={styles.titleAccent}
          width={260}
          colors={['#936A2D', '#FAECC9', '#DDB96C', '#FCE6C7']}
        >
          {t('styleSel.title2')}
        </GradientText>
        <Text style={styles.subtitle}>{t('styleSel.subtitle')}</Text>
      </Animated.View>

      <Animated.View style={[styles.complexityContainer, { opacity: headerFade }]}>
        <Text style={styles.complexityTitle}>{t('styleSel.complexityTitle')}</Text>
        <View style={styles.complexityTabs}>
          <Pressable
            style={[styles.complexityTab, styleComplexityLevel === 'v1' && styles.complexityTabActive]}
            onPress={() => setStyleComplexityLevel('v1')}
            accessibilityRole="button"
            accessibilityLabel={t('styleSel.a11yV1')}
          >
            <Text style={[styles.complexityTabText, styleComplexityLevel === 'v1' && styles.complexityTabTextActive]}>
              {t('styleSel.v1')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.complexityTab, styleComplexityLevel === 'v2' && styles.complexityTabActive]}
            onPress={() => setStyleComplexityLevel('v2')}
            accessibilityRole="button"
            accessibilityLabel={t('styleSel.a11yV2')}
          >
            <Text style={[styles.complexityTabText, styleComplexityLevel === 'v2' && styles.complexityTabTextActive]}>
              {t('styleSel.v2')}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.complexityTab, styleComplexityLevel === 'v3' && styles.complexityTabActive]}
            onPress={() => setStyleComplexityLevel('v3')}
            accessibilityRole="button"
            accessibilityLabel={t('styleSel.a11yV3')}
          >
            <Text style={[styles.complexityTabText, styleComplexityLevel === 'v3' && styles.complexityTabTextActive]}>
              {t('styleSel.v3')}
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 32 }]}
      >
        {AVAILABLE_STYLES.map((style, index) => {
          const config = STYLE_CONFIG[style.id];
          const anim = anims[index];
          const styleSub = t(`style.${style.id}` as TKey);
          const cardImage = gender === 'female' ? config.imageFemale : config.image;
          return (
            <Animated.View
              key={style.id}
              style={{
                width: CARD_W,
                opacity: anim,
                transform: [
                  { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
                  { scale: pressAnims[index] },
                ],
              }}
            >
              <Pressable
                onPressIn={() => Animated.spring(
                  pressAnims[index], { toValue: 0.97, ...PRESS_SPRING }
                ).start()}
                onPressOut={() => Animated.spring(
                  pressAnims[index], { toValue: 1, ...PRESS_SPRING }
                ).start()}
                onPress={() => handleSelect(style)}
                style={styles.card}
                accessibilityRole="button"
                accessibilityLabel={`${style.name}, ${styleSub}`}
              >
                <Image
                  source={cardImage}
                  style={styles.cardImage}
                  resizeMode="cover"
                />
                <LinearGradient
                  colors={['rgba(7,25,37,0.78)', 'rgba(7,25,37,0.28)', 'rgba(7,25,37,0.02)']}
                  locations={[0, 0.53, 1]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={StyleSheet.absoluteFillObject}
                />
                <LinearGradient
                  colors={['transparent', 'rgba(3,12,19,0.14)']}
                  style={StyleSheet.absoluteFillObject}
                />

                <View style={[styles.iconBox, { backgroundColor: config.accent }]}>
                  <Ionicons name={config.icon} size={20} color="#FFFFFF" />
                </View>

                <View style={styles.cardCopy}>
                  <Text style={styles.cardName} numberOfLines={1}>{style.name}</Text>
                  <Text style={styles.cardSub} numberOfLines={2}>{styleSub}</Text>
                </View>

                <View style={styles.arrowButton}>
                  <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.78)" />
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#061826' },
  pressed: { opacity: 0.72 },

  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PAGE_PAD,
  },
  circleBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#0E2A3E',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  headerTitle: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11, fontWeight: '800',
    letterSpacing: 2,
  },
  avatarButton: {
    width: 44, height: 44, borderRadius: 22,
    overflow: 'visible',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
  },
  avatarRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22, borderWidth: 2,
    borderColor: GOLD.mid,
  },
  avatarStatus: {
    position: 'absolute', right: -1, bottom: 1,
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#F0A83D',
    borderWidth: 2, borderColor: '#061826',
  },

  titleWrap: {
    paddingHorizontal: PAGE_PAD,
    paddingTop: 12,
    paddingBottom: 24,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34, fontWeight: '900',
    letterSpacing: -1, lineHeight: 38,
  },
  titleAccent: {
    color: GOLD.mid,
    fontSize: 34, fontWeight: '900',
    letterSpacing: -1, lineHeight: 40,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 13, lineHeight: 19,
    fontWeight: '500', marginTop: 12,
  },

  grid: {
    paddingHorizontal: PAGE_PAD,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: '#112D42',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 7,
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  iconBox: {
    position: 'absolute',
    top: 14, left: 14,
    width: 42, height: 42, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.2,
    shadowRadius: 7, shadowOffset: { width: 0, height: 4 },
  },
  cardCopy: {
    position: 'absolute',
    left: 14, bottom: 14,
    width: '53%',
  },
  cardName: {
    color: '#FFFFFF',
    fontSize: 15, lineHeight: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  cardSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10, lineHeight: 13,
    fontWeight: '500', marginTop: 4,
  },
  arrowButton: {
    position: 'absolute',
    right: 10, top: '45%',
    width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(5,20,31,0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: '#061826',
  },
  fsPhotoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  fsModalClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  fsPhotoTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  fsPhotoPreview: {
    flex: 1,
    width: '100%',
    backgroundColor: '#061826',
  },
  fsPhotoFooter: {
    paddingHorizontal: 24,
    paddingBottom: 36,
    paddingTop: 16,
    backgroundColor: '#061826',
  },
  fsRetakeBtn: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: GOLD.mid,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  fsRetakeText: {
    color: '#071925',
    fontSize: 16,
    fontWeight: '900',
  },
  complexityContainer: {
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  complexityTitle: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  complexityTabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(5,20,31,0.5)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 3,
    gap: 4,
  },
  complexityTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  complexityTabActive: {
    backgroundColor: GOLD.mid,
  },
  complexityTabText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '700',
  },
  complexityTabTextActive: {
    color: '#071925',
    fontWeight: '800',
  },
});
