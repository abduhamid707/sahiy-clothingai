import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { useAppStore } from '../src/store/useAppStore';
import { getProductUrl } from '../src/services/sahiyApi';
import { translateProducts } from '../src/services/translate';
import { GOLD } from '../src/constants/styles';
import { fmtPrice } from '../src/constants/format';
import { GradientText } from '../src/components/GradientText';
import { useLang, useT } from '../src/i18n';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { selectedProduct } = useAppStore();
  const t = useT();
  const lang = useLang();
  const [displayName, setDisplayName] = useState(selectedProduct?.name ?? '');

  useEffect(() => {
    if (!selectedProduct) return;
    setDisplayName(selectedProduct.name);
    translateProducts([selectedProduct]).then(([p]) => setDisplayName(p.name));
  }, [selectedProduct?.id, lang]);

  if (!selectedProduct) {
    return (
      <View style={styles.container}>
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Text style={{ fontSize: 32 }}>📦</Text>
          </View>
          <Text style={styles.emptyText}>{t('product.notFound')}</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.emptyBtn}>
            <GradientText style={styles.emptyLink} width={150}>{t('product.goBack')}</GradientText>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const productUrl = getProductUrl(selectedProduct);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.imageWrap}>
          <Image source={{ uri: selectedProduct.image }} style={styles.image} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(0,0,0,0.25)', 'transparent', 'rgba(0,0,0,0.08)']}
            locations={[0, 0.3, 1]}
            style={StyleSheet.absoluteFillObject}
          />
          <TouchableOpacity
            style={[styles.backBtn, { top: insets.top + 8 }]}
            onPress={() => router.back()}
          >
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{displayName}</Text>
          {fmtPrice(selectedProduct.price) && (
            <View style={styles.priceRow}>
              <GradientText style={styles.price} width={200}>
                {fmtPrice(selectedProduct.price) as string}
              </GradientText>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.mainQrSection}>
          <View style={styles.mainQrCard}>
            <LinearGradient
              colors={[`${GOLD.mid}0F`, `${GOLD.mid}05`, 'transparent']}
              style={StyleSheet.absoluteFillObject}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
            <View style={styles.qrBorder}>
              <View style={styles.qrInner}>
                <QRCode
                  value={productUrl}
                  size={150}
                  backgroundColor="#fff"
                  color="#0A2937"
                />
              </View>
            </View>

            <Text style={styles.mainQrTitle}>{t('product.scanAndBuy')}</Text>
            <Text style={styles.mainQrSub}>{t('product.scanSub')}</Text>

            <View style={styles.stepsRow}>
              <StepItem num="1" text={t('product.step1')} />
              <View style={styles.stepLine} />
              <StepItem num="2" text={t('product.step2')} />
              <View style={styles.stepLine} />
              <StepItem num="3" text={t('product.step3')} />
            </View>
          </View>
        </View>

        <View style={styles.appSection}>
          <View style={styles.appCard}>
            <View style={styles.appLeft}>
              <Text style={styles.appTitle}>{t('product.noApp')}</Text>
              <Text style={styles.appSub}>{t('product.noAppSub')}</Text>
            </View>
            <View style={styles.appQr}>
              <QRCode value="https://sahiy.uz/app" size={52} backgroundColor="#fff" color="#0A2937" />
            </View>
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 24 }]}>
          <TouchableOpacity style={styles.backToResults} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={styles.backToResultsText}>← {t('product.backToResults')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function StepItem({ num, text }: { num: string; text: string }) {
  return (
    <View style={styles.stepItem}>
      <LinearGradient
        colors={GOLD.smallGradient}
        style={styles.stepCircle}
      >
        <Text style={styles.stepNum}>{num}</Text>
      </LinearGradient>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2' },

  empty: {
    flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 32,
  },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(0,0,0,0.05)', justifyContent: 'center', alignItems: 'center',
  },
  emptyText: { color: 'rgba(0,0,0,0.45)', fontSize: 15 },
  emptyBtn: {
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20,
    backgroundColor: `${GOLD.mid}1A`,
  },
  emptyLink: { fontSize: 14, fontWeight: '600' },

  imageWrap: { width, aspectRatio: 0.85, backgroundColor: '#FAF7F2' },
  image: { width: '100%', height: '100%' },
  backBtn: {
    position: 'absolute', left: 16,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  backIcon: { color: '#fff', fontSize: 24, fontWeight: '300', marginTop: -2 },

  info: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 },
  name: { color: '#1A1A1A', fontSize: 20, fontWeight: '700', lineHeight: 26, letterSpacing: -0.2 },
  priceRow: { marginTop: 8 },
  price: { fontSize: 18, fontWeight: '800' },

  divider: {
    height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginHorizontal: 20,
  },

  mainQrSection: { paddingHorizontal: 16, paddingTop: 20 },
  mainQrCard: {
    borderRadius: 20, padding: 28, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)',
    backgroundColor: '#FFFFFF', overflow: 'hidden',
    shadowColor: 'rgba(0, 0, 0, 0.02)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 2,
  },
  qrBorder: {
    padding: 3, borderRadius: 18,
    borderWidth: 2, borderColor: `${GOLD.mid}4D`,
    marginBottom: 20,
  },
  qrInner: {
    padding: 12, borderRadius: 14, backgroundColor: '#fff',
  },
  mainQrTitle: { color: '#1A1A1A', fontSize: 18, fontWeight: '700', marginBottom: 6, letterSpacing: -0.2 },
  mainQrSub: {
    color: 'rgba(0,0,0,0.5)', fontSize: 12, textAlign: 'center', lineHeight: 18, marginBottom: 24,
  },

  stepsRow: { flexDirection: 'row', alignItems: 'center' },
  stepItem: { alignItems: 'center', gap: 6 },
  stepCircle: {
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
  },
  stepNum: { color: '#0A2937', fontSize: 13, fontWeight: '800' },
  stepText: { color: 'rgba(0,0,0,0.55)', fontSize: 10, fontWeight: '500' },
  stepLine: {
    width: 32, height: 1, backgroundColor: `${GOLD.mid}33`, marginHorizontal: 8,
  },

  appSection: { paddingHorizontal: 16, paddingTop: 16 },
  appCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 18, borderRadius: 16,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)',
    shadowColor: 'rgba(0, 0, 0, 0.02)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 2,
  },
  appLeft: { flex: 1 },
  appTitle: { color: '#1A1A1A', fontSize: 14, fontWeight: '700' },
  appSub: { color: 'rgba(0,0,0,0.45)', fontSize: 11, marginTop: 4, lineHeight: 16 },
  appQr: {
    borderRadius: 10, padding: 6,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#fff',
  },

  footer: { paddingHorizontal: 16, paddingTop: 24 },
  backToResults: {
    paddingVertical: 16, alignItems: 'center',
    borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.02)',
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)',
  },
  backToResultsText: { color: 'rgba(0,0,0,0.5)', fontSize: 13, fontWeight: '600' },
});
