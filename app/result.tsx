import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Image, Pressable,
  ScrollView, Dimensions, Modal, StatusBar, Animated, PanResponder, Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../src/store/useAppStore';
import { getRecommendedProducts, uploadImage, searchByImage } from '../src/services/sahiyApi';
import { uploadCache, searchCache } from '../src/services/cache';
import { Product } from '../src/types';
import { OutfitPart, filterAndSortParts, getCategory } from '../src/services/openai';
import { FASHION_STYLES, GOLD } from '../src/constants/styles';
import { GradientText } from '../src/components/GradientText';
import { ProductCard } from '../src/components/ProductCard';
import { PartThumbnail } from '../src/components/PartThumbnail';
import { TKey, useT } from '../src/i18n';

const { width, height } = Dimensions.get('window');

// ── Layout constants ──────────────────────────────────────────────────────────
const HERO_H   = Math.min(Math.round(height * 0.62), Math.round(width * 1.42));
const MAIN_IMAGE_ASPECT = (1024 * 0.6) / 1536;
const RAIL_PAD = 16;
const RAIL_GAP = 9;
const THUMB_W  = Math.floor((width - RAIL_PAD * 2 - RAIL_GAP * 3) / 4);
const THUMB_H  = Math.round(THUMB_W * 1.08);
const GAP      = 10;
const PROD_W   = (width - 32 - GAP) / 2;

const STYLE_ACCENT: Record<string, string> = {
  classic: '#C8A96E', 'old-money': '#BFB08A', 'smart-casual': '#6BAAC8',
  travel: '#72B09A', summer: '#E0A84A', streetwear: '#A090C8',
  elegant: '#C890C0', minimal: '#A0A8B0', sporty: '#6090E0',
};

const PRESS_CFG = { speed: 55, bounciness: 3, useNativeDriver: true } as const;

function distance(touches: readonly any[]) {
  if (touches.length < 2) return 0;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

function ZoomableGallery({
  uri,
  visible,
  onClose,
}: {
  uri: string;
  visible: boolean;
  onClose: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(1);
  const startScale = useRef(1);
  const pinchStart = useRef(0);
  const panStart = useRef({ x: 0, y: 0 });
  const lastTap = useRef(0);

  const reset = (animated = true) => {
    scaleValue.current = 1;
    const config = { toValue: 1, useNativeDriver: true };
    const zero = { toValue: 0, useNativeDriver: true };
    if (animated) {
      Animated.parallel([
        Animated.spring(scale, { ...config, speed: 22, bounciness: 2 }),
        Animated.spring(translateX, { ...zero, speed: 22, bounciness: 2 }),
        Animated.spring(translateY, { ...zero, speed: 22, bounciness: 2 }),
      ]).start();
    } else {
      scale.setValue(1);
      translateX.setValue(0);
      translateY.setValue(0);
    }
  };

  useEffect(() => {
    if (visible) reset(false);
  }, [visible]);

  const closeWithMotion = (dx = 0, dy = -1) => {
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const targetX = horizontal ? Math.sign(dx || 1) * width * 1.1 : 0;
    const targetY = horizontal ? 0 : Math.sign(dy || -1) * height * 0.75;
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: targetX, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: targetY, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.9, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (event) => {
      const touches = event.nativeEvent.touches;
      pinchStart.current = distance(touches);
      startScale.current = scaleValue.current;
      panStart.current = {
        x: (translateX as any).__getValue(),
        y: (translateY as any).__getValue(),
      };
    },
    onPanResponderMove: (event, gesture) => {
      const touches = event.nativeEvent.touches;
      if (touches.length >= 2) {
        const currentDistance = distance(touches);
        if (!pinchStart.current) pinchStart.current = currentDistance;
        const next = Math.max(1, Math.min(4, startScale.current * currentDistance / pinchStart.current));
        scaleValue.current = next;
        scale.setValue(next);
        return;
      }
      if (scaleValue.current > 1.02) {
        translateX.setValue(panStart.current.x + gesture.dx);
        translateY.setValue(panStart.current.y + gesture.dy);
      } else {
        translateX.setValue(gesture.dx * 0.82);
        translateY.setValue(gesture.dy * 0.82);
      }
    },
    onPanResponderRelease: (_event, gesture) => {
      pinchStart.current = 0;
      const farEnough = Math.max(Math.abs(gesture.dx), Math.abs(gesture.dy)) > 85;
      const fastEnough = Math.max(Math.abs(gesture.vx), Math.abs(gesture.vy)) > 0.85;
      if (scaleValue.current <= 1.02 && (farEnough || fastEnough)) {
        closeWithMotion(gesture.dx || gesture.vx, gesture.dy || gesture.vy);
        return;
      }
      if (Math.abs(gesture.dx) < 8 && Math.abs(gesture.dy) < 8) {
        const now = Date.now();
        if (now - lastTap.current < 280) {
          if (scaleValue.current > 1.02) reset();
          else {
            scaleValue.current = 2;
            Animated.spring(scale, {
              toValue: 2, speed: 20, bounciness: 3, useNativeDriver: true,
            }).start();
          }
          lastTap.current = 0;
          return;
        }
        lastTap.current = now;
      }
      if (scaleValue.current <= 1.02) reset();
    },
    onPanResponderTerminate: () => reset(),
  })).current;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.fsModal}>
        <Pressable style={styles.fsCloseBtn} onPress={onClose} hitSlop={14}>
          <View style={styles.fsCloseBox}><Text style={styles.fsCloseTxt}>✕</Text></View>
        </Pressable>
        <Animated.View
          style={[
            styles.fsImageStage,
            { transform: [{ translateX }, { translateY }, { scale }] },
          ]}
          {...responder.panHandlers}
        >
          <Image source={{ uri }} style={styles.fsImg} resizeMode="contain" />
        </Animated.View>
      </View>
    </Modal>
  );
}

function AnimPress({
  children, style, onPress,
}: {
  children: React.ReactNode;
  style?: object | object[];
  onPress?: () => void;
}) {
  const sc = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPressIn={() => Animated.spring(sc, { toValue: 0.96, ...PRESS_CFG }).start()}
      onPressOut={() => Animated.spring(sc, { toValue: 1, ...PRESS_CFG }).start()}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
    >
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export default function ResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useT();
  const {
    currentLook,
    selectedStyle,
    setSelectedStyle,
    setSelectedOutfitProduct,
    setActiveQrCategory,
    pendingSelectionCategory,
    setPendingSelectionCategory,
  } = useAppStore();

  const [fallbackProducts, setFallbackProducts] = useState<Product[]>([]);
  const [fullscreen,   setFullscreen]   = useState(false);
  const [activeTab,    setActiveTab]    = useState<number | null>(null);

  // Pre-loaded results for each category
  const [categoryProducts, setCategoryProducts] = useState<Record<string, Product[]>>({
    outer: [],
    top: [],
    bottom: [],
    shoes: [],
  });
  const [categoryLoading, setCategoryLoading] = useState<Record<string, boolean>>({
    outer: false,
    top: false,
    bottom: false,
    shoes: false,
  });
  const [categoryError, setCategoryError] = useState<Record<string, string | null>>({
    outer: null,
    top: null,
    bottom: null,
    shoes: null,
  });

  const searchIdRef  = useRef<Record<string, number>>({
    outer: 0,
    top: 0,
    bottom: 0,
    shoes: 0,
  });
  const skeletonAnim = useRef(new Animated.Value(0.4)).current;
  const gridAnim     = useRef(new Animated.Value(0)).current;
  const heroAnim     = useRef(new Animated.Value(0)).current;
  const scrollY      = useRef(new Animated.Value(0)).current;

  // Must be before any conditional return
  const parts: OutfitPart[] = filterAndSortParts(
    (((currentLook as any)?.outfitParts || []) as OutfitPart[])
  );
  const hasParts = parts.length > 0;

  const activePart = activeTab !== null ? parts[activeTab] : null;
  const activeCategory = activePart ? getCategory(activePart.nameEn, activePart.name) : 'top';

  const partProducts = categoryProducts[activeCategory] || [];
  const partLoading = categoryLoading[activeCategory] || false;
  const partError = categoryError[activeCategory] || null;

  const loadCategory = async (part: OutfitPart, category: string) => {
    searchIdRef.current[category] = (searchIdRef.current[category] || 0) + 1;
    const currentId = searchIdRef.current[category];

    setCategoryLoading(prev => ({ ...prev, [category]: true }));
    setCategoryError(prev => ({ ...prev, [category]: null }));

    const uri = part.croppedUri || currentLook?.generatedImage;
    if (!uri) {
      setCategoryError(prev => ({ ...prev, [category]: t('result.errNoImage') }));
      setCategoryLoading(prev => ({ ...prev, [category]: false }));
      return;
    }

    try {
      const url = await uploadCache.resolve(uri, uploadImage);
      if (currentId !== searchIdRef.current[category]) return;
      if (!url) {
        setCategoryError(prev => ({ ...prev, [category]: t('result.errUpload') }));
        setCategoryLoading(prev => ({ ...prev, [category]: false }));
        return;
      }

      const cached = searchCache.get(url);
      if (cached) {
        if (currentId !== searchIdRef.current[category]) return;
        setCategoryProducts(prev => ({ ...prev, [category]: cached }));
        setCategoryLoading(prev => ({ ...prev, [category]: false }));
        return;
      }

      const results = await searchByImage(url, 1, 20);
      if (currentId !== searchIdRef.current[category]) return;

      if (!results.length) {
        setCategoryError(prev => ({ ...prev, [category]: t('result.errNoSimilar') }));
      } else {
        const items = results.slice(0, 10);
        searchCache.set(url, items);
        setCategoryProducts(prev => ({ ...prev, [category]: items }));
      }
    } catch {
      if (currentId !== searchIdRef.current[category]) return;
      setCategoryError(prev => ({ ...prev, [category]: t('result.errSearch') }));
    } finally {
      if (currentId === searchIdRef.current[category]) {
        setCategoryLoading(prev => ({ ...prev, [category]: false }));
      }
    }
  };

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(skeletonAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(skeletonAnim, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  useEffect(() => {
    Animated.spring(heroAnim, {
      toValue: 1, tension: 62, friction: 10, useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (hasParts) return;
    if (currentLook?.products?.length) setFallbackProducts(currentLook.products);
    else getRecommendedProducts(1, 10).then(setFallbackProducts).catch(() => {});
  }, []);

  // Pre-load all 4 categories in parallel on mount
  useEffect(() => {
    if (!currentLook || !hasParts) return;
    parts.forEach((part) => {
      const cat = getCategory(part.nameEn, part.name);
      loadCategory(part, cat);
    });
  }, []);

  // Auto-focus category tab if pendingSelectionCategory is set
  useEffect(() => {
    if (pendingSelectionCategory && hasParts) {
      const idx = parts.findIndex((p) => getCategory(p.nameEn, p.name) === pendingSelectionCategory);
      if (idx !== -1) {
        setActiveTab(idx);
      }
    } else if (hasParts && activeTab === null) {
      setActiveTab(0);
    }
  }, [pendingSelectionCategory, hasParts]);

  // Fade-in animation when products are loaded
  useEffect(() => {
    if (partProducts.length > 0) {
      Animated.timing(gridAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
    } else {
      gridAnim.setValue(0);
    }
  }, [partProducts]);

  if (!currentLook) { router.replace('/'); return null; }

  const handleTab = (i: number) => {
    if (activeTab === i) return;
    setActiveTab(i);
  };

  const handleProductPress = (product: Product) => {
    if (pendingSelectionCategory) {
      setSelectedOutfitProduct(pendingSelectionCategory, product);
      setActiveQrCategory(pendingSelectionCategory);
      setPendingSelectionCategory(null);
      router.replace('/outfit-builder');
    } else {
      setSelectedOutfitProduct(activeCategory, product);
      setActiveQrCategory(activeCategory);
      router.push('/outfit-builder');
    }
  };

  const Skeleton = () => (
    <View style={styles.prodGrid}>
      {[0, 1, 2, 3].map((k) => (
        <Animated.View key={k} style={[styles.skCard, { opacity: skeletonAnim }]}>
          <View style={styles.skImg} />
          <View style={styles.skInfo}>
            <View style={sk.line1} />
            <View style={sk.line2} />
          </View>
        </Animated.View>
      ))}
    </View>
  );

  const ProdGrid = ({ items }: { items: Product[] }) => (
    <Animated.View style={[styles.prodGrid, { opacity: gridAnim }]}>
      {items.map((p, i) => (
        <ProductCard
          key={p.id}
          product={p}
          cardWidth={PROD_W}
          onPress={handleProductPress}
          entranceDelay={i * 48}
        />
      ))}
    </Animated.View>
  );

  const heroStretch = scrollY.interpolate({
    inputRange: [-180, 0, HERO_H],
    outputRange: [1.28, 1, 1],
    extrapolate: 'clamp',
  });
  const heroPull = scrollY.interpolate({
    inputRange: [-180, 0],
    outputRange: [-70, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Floating close — outside ScrollView so it stays fixed */}
      <Pressable
        style={[styles.floatClose, { top: insets.top + 10 }]}
        onPress={() => router.replace('/')}
        hitSlop={12}
      >
        <View style={styles.floatCloseBox}>
          <Text style={styles.floatCloseTxt}>✕</Text>
        </View>
      </Pressable>

      {/* Modals */}
      <Modal
        visible={false}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={styles.fsModal}>
          <Pressable
            style={[styles.fsCloseBtn, { top: insets.top + 14 }]}
            onPress={() => setFullscreen(false)}
            hitSlop={12}
          >
            <View style={styles.fsCloseBox}>
              <Text style={styles.fsCloseTxt}>✕</Text>
            </View>
          </Pressable>
          <Image
            source={{ uri: currentLook.generatedImage }}
            style={styles.fsImg}
            resizeMode="contain"
          />
        </View>
      </Modal>

      {fullscreen && (
        <ZoomableGallery
          uri={currentLook.generatedImage}
          visible
          onClose={() => setFullscreen(false)}
        />
      )}

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        bounces
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
      >

        {/* ═══ SPLIT HERO: chap — look, o'ng — kiyimlar ═══════════════════ */}
        <Animated.View style={[
          styles.splitRow,
          {
            opacity: heroAnim,
            transform: [
              {
                scale: Animated.multiply(
                  heroAnim.interpolate({
                    inputRange: [0, 1], outputRange: [0.97, 1],
                  }),
                  heroStretch
                ),
              },
              { translateY: heroPull },
            ],
          },
        ]}>

          {/* Left 68%: generated look photo */}
          <Pressable style={styles.lookCol} onPress={() => setFullscreen(true)}>
            <Image
              source={{ uri: currentLook.generatedImage }}
              style={styles.lookImg}
              resizeMode="cover"
            />
            {/* Very light gradient vignette */}
            <LinearGradient
              colors={[
                'rgba(6,24,38,0.22)', 'transparent',
                'transparent',
                'rgba(6,24,38,0.32)',
              ]}
              locations={[0, 0.2, 0.8, 1]}
              style={StyleSheet.absoluteFillObject}
              pointerEvents="none"
            />
            {/* AI badge — top right */}
            <View style={[styles.lookTopRow, { paddingTop: insets.top + 14 }]}>
              <View style={styles.heroBadge}>
                <GradientText style={styles.heroBadgeTxt} width={82}>✦  AI Look</GradientText>
              </View>
            </View>
            {/* Style info — bottom left */}
            <View style={styles.lookFoot}>
              <Text style={styles.lookTitle}>{selectedStyle?.name}</Text>
              <Text style={styles.lookSub}>
                {selectedStyle
                  ? t('result.styleSuffix', { name: t(`style.${selectedStyle.id}` as TKey) })
                  : ''}
              </Text>
              <View style={styles.zoomPill}>
                <Text style={styles.zoomTxt}>↗  {t('result.zoom')}</Text>
              </View>
            </View>
          </Pressable>

          {/* Right 32%: tappable part thumbnails (like reference image) */}
          <View style={styles.thumbsCol}>
            {hasParts ? (
              <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                <Text style={styles.railTitle}>{t('result.lookParts')}</Text>
                <View style={styles.thumbsList}>
                  {parts.map((part, i) => {
                    const isOn = activeTab === i;
                    return (
                      <Pressable key={i} onPress={() => handleTab(i)} style={styles.thumbPress}>
                        {/* Gold left stripe when active */}
                        {isOn && (
                          <LinearGradient
                            colors={GOLD.smallGradient as any}
                            style={styles.thumbStripe}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 0, y: 1 }}
                          />
                        )}

                        {/* Image box */}
                        <View style={[styles.thumbBox, isOn && styles.thumbBoxOn]}>
                          <PartThumbnail
                            part={part}
                            imageUri={currentLook.generatedImage}
                            containerW={THUMB_W}
                            containerH={THUMB_H}
                          />
                          {isOn && (
                            <LinearGradient
                              colors={[`${GOLD.mid}1A`, 'transparent']}
                              style={StyleSheet.absoluteFillObject}
                              pointerEvents="none"
                            />
                          )}
                        </View>

                        {/* Part name */}
                        <Text
                          style={[styles.thumbLabel, isOn && styles.thumbLabelOn]}
                          numberOfLines={1}
                        >
                          {part.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            ) : (
              <Pressable style={styles.thumbZoomHint} onPress={() => setFullscreen(true)}>
                <Text style={styles.thumbZoomTxt}>↗</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* ═══ SEARCH RESULTS ══════════════════════════════════════════════ */}
        {hasParts && (
          <>
            <View style={styles.secRow}>
              <View style={styles.secAccent} />
              <View style={{ flex: 1 }}>
                <Text style={styles.secTitle}>
                  {activePart ? activePart.name : t('result.lookParts')}
                  {activePart?.color
                    ? <Text style={styles.secColor}> · {activePart.color}</Text>
                    : null
                  }
                </Text>
                <Text style={styles.secSub}>
                  {activePart?.description || t('result.tapHint')}
                </Text>
              </View>
            </View>

            {partLoading ? (
              <Skeleton />
            ) : partError ? (
              <View style={styles.stateBox}>
                <Text style={styles.stateErr}>{partError}</Text>
                {activeTab !== null && (
                  <AnimPress
                    style={styles.retryBtn}
                    onPress={() => {
                      if (activeTab !== null) {
                        const part = parts[activeTab];
                        const cat = getCategory(part.nameEn, part.name);
                        loadCategory(part, cat);
                      }
                    }}
                  >
                    <Text style={styles.retryTxt}>{t('common.retry')}</Text>
                  </AnimPress>
                )}
              </View>
            ) : partProducts.length > 0 ? (
              <ProdGrid items={partProducts} />
            ) : null}
          </>
        )}

        {/* Fallback when no outfit parts */}
        {!hasParts && fallbackProducts.length > 0 && (
          <>
            <View style={styles.secRow}>
              <View style={styles.secAccent} />
              <Text style={styles.secTitle}>{t('result.recommended')}</Text>
            </View>
            <ProdGrid items={fallbackProducts} />
          </>
        )}

        {/* ═══ BOSHQA USLUBLAR ═════════════════════════════════════════════ */}
        <View style={{ marginTop: 40 }}>
          <View style={[styles.secRow, { marginBottom: 14 }]}>
            <View style={styles.secAccent} />
            <Text style={styles.secTitle}>{t('result.otherStyles')}</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.otherRow}
          >
            {FASHION_STYLES.filter((s) => s.id !== selectedStyle?.id).map((item) => {
              const accent = STYLE_ACCENT[item.id] ?? GOLD.mid;
              return (
                <AnimPress
                  key={item.id}
                  style={styles.otherCard}
                  onPress={() => { setSelectedStyle(item); router.replace('/ai-generation'); }}
                >
                  <LinearGradient
                    colors={[accent, `${accent}60`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.otherTopBar}
                  />
                  <View style={styles.otherBody}>
                    <Text style={[styles.otherName, { color: accent }]}>{item.name}</Text>
                    <Text style={styles.otherSub}>{t(`style.${item.id}` as TKey)}</Text>
                    <View style={[styles.otherArrowWrap, { borderColor: `${accent}35` }]}>
                      <Text style={[styles.otherArrow, { color: accent }]}>›</Text>
                    </View>
                  </View>
                </AnimPress>
              );
            })}
          </ScrollView>
        </View>

        {/* ═══ CTA ══════════════════════════════════════════════════════════ */}
        <View style={[styles.ctaWrap, { paddingBottom: insets.bottom + 36 }]}>
          <AnimPress
            style={styles.ctaBtn}
            onPress={() => router.replace('/style-selection')}
          >
            <LinearGradient
              colors={GOLD.btnGradient as any}
              locations={GOLD.btnLocations as any}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaGrad}
            >
              <Text style={styles.ctaTxt}>✦   {t('result.newLook')}</Text>
            </LinearGradient>
          </AnimPress>
        </View>

      </Animated.ScrollView>
    </View>
  );
}

const sk = StyleSheet.create({
  line1: { height: 11, borderRadius: 6, backgroundColor: '#0D3050', width: '80%' },
  line2: { height: 11, borderRadius: 6, backgroundColor: '#0D3050', width: '50%' },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#061826' },
  stickyLookBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 24,
    height: 126,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: 'rgba(6,24,38,0.96)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.10)',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  stickyTitleRow: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stickyAccent: {
    width: 3,
    height: 22,
    borderRadius: 2,
    backgroundColor: GOLD.mid,
    marginRight: 10,
  },
  stickyLookTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  stickyLookMeta: {
    marginLeft: 'auto',
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11,
    fontWeight: '600',
  },
  stickyThumbs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stickyThumb: {
    width: 64,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  stickyThumbOn: {
    borderWidth: 2,
    borderColor: GOLD.mid,
    shadowColor: GOLD.mid,
    shadowOpacity: 0.28,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 0 },
  },

  // Floating close (sits above ScrollView)
  floatClose: { position: 'absolute', left: 16, zIndex: 30 },
  floatCloseBox: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(6,24,38,0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center', alignItems: 'center',
  },
  floatCloseTxt: { color: '#fff', fontSize: 14, fontWeight: '600' },

  // Fullscreen modal
  fsModal: {
    flex: 1, backgroundColor: '#000',
    justifyContent: 'center', alignItems: 'center',
  },
  fsCloseBtn: { position: 'absolute', top: 52, right: 18, zIndex: 10 },
  fsCloseBox: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center', alignItems: 'center',
  },
  fsCloseTxt: { color: '#fff', fontSize: 16, fontWeight: '500' },
  fsImageStage: {
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fsImg: { width: width - 24, height: height * 0.88 },
  galleryHint: {
    position: 'absolute',
    bottom: 34,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  galleryHintText: {
    color: 'rgba(255,255,255,0.58)',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  // ── Split row (reference image layout) ─────────────────────────────────
  splitRow: {
    flexDirection: 'column',
    backgroundColor: '#040C12',
  },

  // Left column: look photo
  lookCol: {
    width: '100%',
    height: HERO_H,
    backgroundColor: '#061826',
    overflow: 'hidden',
  },
  lookImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: width / MAIN_IMAGE_ASPECT,
    backgroundColor: '#061826',
  },
  lookTopRow: {
    position: 'absolute', right: 12,
    alignItems: 'flex-end',
  },
  heroBadge: {
    backgroundColor: 'rgba(6,24,38,0.58)',
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${GOLD.mid}38`,
  },
  heroBadgeTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  lookFoot: { position: 'absolute', bottom: 22, left: 16 },
  lookTitle: {
    color: '#fff', fontSize: 24, fontWeight: '900',
    letterSpacing: -0.5, lineHeight: 29,
  },
  lookSub: { color: 'rgba(255,255,255,0.36)', fontSize: 11.5, fontWeight: '500', marginTop: 4 },
  zoomPill: {
    marginTop: 12, alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  zoomTxt: { color: 'rgba(255,255,255,0.38)', fontSize: 10, fontWeight: '500' },

  // Right column: part thumbnails
  thumbsCol: {
    width: '100%',
    backgroundColor: '#071C2A',
    paddingTop: 24,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  thumbsList: {
    flexDirection: 'row',
    paddingHorizontal: RAIL_PAD,
    gap: RAIL_GAP,
  },
  railTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.5,
    paddingHorizontal: RAIL_PAD,
    marginBottom: 16,
  },
  thumbZoomHint: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },
  thumbZoomTxt: { color: 'rgba(255,255,255,0.2)', fontSize: 24 },

  // Individual thumbnail
  thumbPress: { width: THUMB_W, position: 'relative' },
  thumbStripe: {
    position: 'absolute',
    left: 16, right: 16, bottom: 0,
    height: 2, borderRadius: 2, zIndex: 1,
  },
  thumbBox: {
    width: THUMB_W,
    height: THUMB_H,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F8F8F6',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  thumbBoxOn: {
    borderColor: GOLD.mid,
    shadowColor: GOLD.mid,
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  thumbLabel: {
    display: 'none',
    color: 'rgba(255,255,255,0.48)',
    fontSize: 10, fontWeight: '600',
    letterSpacing: 0.1,
    marginTop: 8,
    paddingBottom: 8,
    textAlign: 'center',
    height: 27,
  },
  thumbLabelOn: { color: GOLD.mid },

  // Section header
  secRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: 12,
    marginHorizontal: 16,
    padding: 16,
    marginTop: 22,
    marginBottom: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  secAccent: {
    width: 3, height: 22, borderRadius: 2,
    backgroundColor: GOLD.mid, marginTop: 1,
  },
  secTitle: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  secColor: { color: 'rgba(255,255,255,0.32)', fontSize: 14, fontWeight: '500' },
  secSub: { color: 'rgba(255,255,255,0.44)', fontSize: 12, marginTop: 5, lineHeight: 17 },

  // State
  stateBox: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 32 },
  stateErr: {
    color: 'rgba(255,255,255,0.3)', fontSize: 13,
    textAlign: 'center', lineHeight: 20,
  },
  retryBtn: {
    marginTop: 18, paddingHorizontal: 28, paddingVertical: 13,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${GOLD.mid}40`,
    backgroundColor: `${GOLD.mid}10`,
  },
  retryTxt: { color: GOLD.mid, fontSize: 13, fontWeight: '700', letterSpacing: 0.3 },

  // Product grid
  prodGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 16, gap: GAP,
    paddingTop: 4, paddingBottom: 4,
  },
  skCard: {
    width: PROD_W, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#0A2840',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  skImg: { width: '100%', aspectRatio: 0.78, backgroundColor: '#0D3050' },
  skInfo: { padding: 12, gap: 8 },

  // Boshqa uslublar
  otherRow: { paddingHorizontal: 16, gap: 10, paddingBottom: 4 },
  otherCard: {
    width: 144, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#0A2840',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOpacity: 0.24,
    shadowRadius: 10, shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  otherTopBar: { height: 3 },
  otherBody: { padding: 16, paddingTop: 14 },
  otherName: { fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  otherSub: { color: 'rgba(255,255,255,0.28)', fontSize: 11, marginTop: 4, lineHeight: 16 },
  otherArrowWrap: {
    marginTop: 14, width: 28, height: 28, borderRadius: 14,
    borderWidth: 1, justifyContent: 'center', alignItems: 'center',
  },
  otherArrow: { fontSize: 18, fontWeight: '400', lineHeight: 22 },

  // CTA
  ctaWrap: { paddingHorizontal: 16, paddingTop: 36 },
  ctaBtn: {
    borderRadius: 30, overflow: 'hidden',
    shadowColor: GOLD.mid, shadowOpacity: 0.38,
    shadowRadius: 22, shadowOffset: { width: 0, height: 8 },
    elevation: 16,
  },
  ctaGrad: { paddingVertical: 20, alignItems: 'center' },
  ctaTxt: { color: '#0A2937', fontSize: 15, fontWeight: '900', letterSpacing: 2 },
});
