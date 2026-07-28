import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, ActivityIndicator, Image, FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '../src/store/useAppStore';
import { searchPartByImage } from '../src/services/sahiyApi';
import { OutfitPart, filterAndSortParts } from '../src/services/openai';
import { Product } from '../src/types';
import { PartThumbnail } from '../src/components/PartThumbnail';
import { ProductQrModal } from '../src/components/ProductQrModal';
import { GOLD } from '../src/constants/styles';
import { fmtPrice } from '../src/constants/format';
import { GradientText } from '../src/components/GradientText';
import { useT } from '../src/i18n';

const { width } = Dimensions.get('window');
const COLS = 3;
const CARD_W = (width - 48) / COLS;

export default function PartSearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { index: indexParam } = useLocalSearchParams<{ index?: string }>();
  const { currentLook } = useAppStore();
  const t = useT();

  const parts: OutfitPart[] = filterAndSortParts(
    ((currentLook as any)?.outfitParts || []) as OutfitPart[]
  );

  const initialIndex = Math.min(
    Math.max(0, parseInt(indexParam ?? '0', 10) || 0),
    Math.max(0, parts.length - 1)
  );

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrProduct, setQrProduct] = useState<Product | null>(null);
  const searchIdRef = useRef(0);

  const runSearch = useCallback(async (part: OutfitPart) => {
    const searchId = ++searchIdRef.current;
    setLoading(true);
    setError(null);
    setProducts([]);

    const imageUri = part.croppedUri || currentLook?.generatedImage;
    if (!imageUri) {
      setError(t('result.errNoImage'));
      setLoading(false);
      return;
    }

    try {
      const results = await searchPartByImage(imageUri);
      if (searchId !== searchIdRef.current) return;
      if (results.length === 0) {
        setError(t('partSearch.errNotFound'));
      } else {
        setProducts(results);
      }
    } catch {
      if (searchId !== searchIdRef.current) return;
      setError(t('partSearch.errSearch'));
    } finally {
      if (searchId === searchIdRef.current) setLoading(false);
    }
  }, [currentLook?.generatedImage, t]);

  useEffect(() => {
    if (!currentLook || parts.length === 0) {
      router.replace('/result');
      return;
    }
    runSearch(parts[activeIndex]);
  }, [activeIndex, currentLook, parts, runSearch, router]);

  if (!currentLook || parts.length === 0) return null;

  const activePart = parts[activeIndex];

  const handlePartPress = (i: number) => {
    if (i === activeIndex) return;
    setActiveIndex(i);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{t('partSearch.title')}</Text>
          <Text style={styles.headerSub}>{t('partSearch.sub')}</Text>
        </View>
      </View>

      <View style={styles.partsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.partsScroll}>
          {parts.map((part, i) => {
            const isActive = i === activeIndex;
            return (
              <TouchableOpacity
                key={i}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => handlePartPress(i)}
                activeOpacity={0.75}
              >
                <View style={styles.chipImgWrap}>
                  <PartThumbnail
                    part={part}
                    imageUri={currentLook.generatedImage}
                    containerW={44}
                    containerH={44}
                  />
                </View>
                {isActive ? (
                  <GradientText style={styles.chipTextActive} width={Math.max(50, part.name.length * 8)}>
                    {part.name}
                  </GradientText>
                ) : (
                  <Text style={styles.chipText}>{part.name}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.previewWrap}>
        <PartThumbnail
          part={activePart}
          imageUri={currentLook.generatedImage}
          containerW={width - 32}
          containerH={120}
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.65)']}
          style={StyleSheet.absoluteFillObject}
        />
        <View style={styles.previewLabel}>
          <Text style={styles.previewName}>{activePart.name}</Text>
          <Text style={styles.previewDesc} numberOfLines={1}>{activePart.description}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={GOLD.mid} />
          <Text style={styles.loadingText}>{t('partSearch.loading')}</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => runSearch(activePart)}>
            <Text style={styles.retryText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          numColumns={COLS}
          contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 24 }]}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.productCard}
              onPress={() => setQrProduct(item)}
              activeOpacity={0.85}
            >
              <View style={styles.productImgWrap}>
                <Image source={{ uri: item.image }} style={styles.productImg} resizeMode="cover" />
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                {fmtPrice(item.price) && (
                  <GradientText style={styles.productPrice} width={CARD_W - 16}>
                    {fmtPrice(item.price) as string}
                  </GradientText>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <ProductQrModal
        visible={qrProduct !== null}
        product={qrProduct}
        products={products}
        onClose={() => setQrProduct(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  backIcon: { color: '#1A1A1A', fontSize: 24, fontWeight: '300', marginTop: -2 },
  headerText: { marginLeft: 12, flex: 1 },
  headerTitle: { color: '#1A1A1A', fontSize: 17, fontWeight: '700' },
  headerSub: { color: 'rgba(0,0,0,0.45)', fontSize: 11, marginTop: 2 },

  partsBar: { paddingBottom: 12 },
  partsScroll: { paddingHorizontal: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingRight: 14,
    paddingLeft: 4,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  chipActive: {
    borderColor: `${GOLD.mid}80`,
    backgroundColor: `${GOLD.mid}15`,
  },
  chipImgWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#EAE5DB',
    position: 'relative',
  },
  chipText: { color: 'rgba(0,0,0,0.6)', fontSize: 12, fontWeight: '600', marginLeft: 8 },
  chipTextActive: { fontSize: 12, fontWeight: '700', marginLeft: 8 },

  previewWrap: {
    marginHorizontal: 16,
    height: 120,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#EAE5DB',
    marginBottom: 16,
    position: 'relative',
  },
  previewLabel: { position: 'absolute', bottom: 12, left: 14, right: 14 },
  previewName: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  previewDesc: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: 'rgba(0,0,0,0.45)', fontSize: 13 },
  errorText: { color: 'rgba(0,0,0,0.55)', fontSize: 14, textAlign: 'center', paddingHorizontal: 32 },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: `${GOLD.mid}1A`,
    borderWidth: 1,
    borderColor: `${GOLD.mid}33`,
  },
  retryText: { color: GOLD.mid, fontSize: 13, fontWeight: '600' },

  grid: { paddingHorizontal: 16 },
  gridRow: { gap: 8, marginBottom: 8 },
  productCard: {
    width: CARD_W,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    shadowColor: 'rgba(0,0,0,0.02)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 1,
  },
  productImgWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#FAF7F2',
    overflow: 'hidden',
  },
  productImg: { width: '100%', height: '100%' },
  productInfo: { padding: 8 },
  productName: { color: '#1A1A1A', fontSize: 10, lineHeight: 14 },
  productPrice: { fontSize: 10, fontWeight: '700', marginTop: 4 },
});
