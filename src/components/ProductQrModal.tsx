import { View, Text, StyleSheet, Modal, Pressable, Image, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Product } from '../types';
import { getProductUrl } from '../services/sahiyApi';
import { GOLD } from '../constants/styles';
import { fmtPrice } from '../constants/format';
import { GradientText } from './GradientText';

const { width } = Dimensions.get('window');
const QR_SIZE = Math.min(200, width - 132);

export function ProductQrModal({
  visible,
  product,
  products = [],
  onClose,
}: {
  visible: boolean;
  product: Product | null;
  products?: Product[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Sync state with selected product on open
  useEffect(() => {
    if (product) {
      setActiveProduct(product);
    }
  }, [product, visible]);

  if (!activeProduct) return null;

  const sahiyUrl = getProductUrl(activeProduct);
  const price = fmtPrice(activeProduct.price);

  // Filter out duplicates if any, ensuring activeProduct is always included
  const displayProducts = products.length > 0 
    ? products.filter((p, index, self) => self.findIndex(t => t.id === p.id) === index)
    : [activeProduct];

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Mahsulotlar katalogi</Text>
            <Text style={styles.headerSub}>Sahiy orqali barchasini xarid qiling</Text>
          </View>
          <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12}>
            <Text style={styles.closeTxt}>✕</Text>
          </Pressable>
        </View>

        {/* Selected Product Card */}
        <View style={styles.productRow}>
          <Image source={{ uri: activeProduct.image }} style={styles.productImg} resizeMode="cover" />
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={3}>{activeProduct.name}</Text>
            {price ? (
              <GradientText style={styles.productPrice} width={width - 162}>{price}</GradientText>
            ) : null}
          </View>
        </View>

        {/* Focused QR Code Area */}
        <View style={styles.qrSection}>
          <LinearGradient
            colors={[`${GOLD.mid}12`, `${GOLD.mid}04`, 'transparent']}
            style={StyleSheet.absoluteFillObject}
          />
          <Text style={styles.qrLabel}>TANLANGAN MAHSULOT QR KODI</Text>
          <LinearGradient
            colors={GOLD.premiumGradient}
            locations={GOLD.btnLocations}
            style={styles.qrBorder}
          >
            <View style={styles.qrInner}>
              <QRCode
                value={sahiyUrl}
                size={QR_SIZE}
                backgroundColor="#FFFFFF"
                color="#0A2937"
              />
            </View>
          </LinearGradient>
          <Text style={styles.qrTitle}>Ushbu kiyimni xarid qilish</Text>
          <Text style={styles.qrSub}>Telefoningiz kamerasi yordamida QR kodni skanerlang</Text>
        </View>

        {/* Horizontal product selector list (if multiple products are available) */}
        {displayProducts.length > 1 && (
          <View style={styles.selectorWrapper}>
            <Text style={styles.selectorLabel}>Barcha tavsiya etilgan kiyimlar ({displayProducts.length}):</Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false} 
              style={styles.carouselContainer}
              contentContainerStyle={styles.carouselContent}
            >
              {displayProducts.map((p) => {
                const isActive = activeProduct.id === p.id;
                const pPrice = fmtPrice(p.price);
                return (
                  <Pressable
                    key={p.id}
                    style={[styles.carouselCard, isActive && styles.carouselCardActive]}
                    onPress={() => setActiveProduct(p)}
                  >
                    <Image source={{ uri: p.image }} style={styles.carouselImg} resizeMode="cover" />
                    <Text style={[styles.carouselPrice, isActive && styles.carouselPriceActive]} numberOfLines={1}>
                      {pPrice || 'Batafsil'}
                    </Text>
                    {isActive && (
                      <View style={styles.activeDot} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: '#061826',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  headerSub: { color: 'rgba(255,255,255,0.42)', fontSize: 11, marginTop: 3 },
  closeBtn: {
    width: 42, height: 42, borderRadius: 21,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  closeTxt: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  productRow: {
    flexDirection: 'row',
    gap: 16,
    padding: 12,
    borderRadius: 20,
    backgroundColor: '#0A2840',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    marginBottom: 12,
  },
  productImg: {
    width: 80, height: 96, borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  productInfo: { flex: 1, justifyContent: 'center' },
  productName: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13, fontWeight: '700', lineHeight: 18,
    marginBottom: 6,
  },
  productPrice: { fontSize: 16, fontWeight: '900' },
  qrSection: {
    flex: 1,
    minHeight: 300,
    borderRadius: 24,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#082033',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: `${GOLD.mid}28`,
    overflow: 'hidden',
    marginBottom: 12,
  },
  qrLabel: {
    color: GOLD.mid, fontSize: 9, fontWeight: '900',
    letterSpacing: 2.5, marginBottom: 12,
  },
  qrBorder: {
    padding: 3, borderRadius: 22, marginBottom: 12,
    shadowColor: GOLD.mid, shadowOpacity: 0.24,
    shadowRadius: 18, shadowOffset: { width: 0, height: 6 },
  },
  qrInner: { padding: 12, borderRadius: 18, backgroundColor: '#FFFFFF' },
  qrTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', textAlign: 'center' },
  qrSub: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 11, textAlign: 'center', marginTop: 5,
  },
  selectorWrapper: {
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  selectorLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
  },
  carouselContainer: {
    maxHeight: 120,
  },
  carouselContent: {
    gap: 12,
    paddingBottom: 4,
    paddingHorizontal: 4,
  },
  carouselCard: {
    width: 80,
    backgroundColor: 'rgba(10,40,64,0.4)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 6,
    alignItems: 'center',
    position: 'relative',
  },
  carouselCardActive: {
    borderColor: GOLD.mid,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  carouselImg: {
    width: 66,
    height: 76,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: '#FFFFFF',
  },
  carouselPrice: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 9,
    fontWeight: '700',
    textAlign: 'center',
  },
  carouselPriceActive: {
    color: GOLD.mid,
    fontWeight: '800',
  },
  activeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: GOLD.mid,
    borderWidth: 1,
    borderColor: '#061826',
  },
});
