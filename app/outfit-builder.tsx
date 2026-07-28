import React from 'react';
import { View, Text, StyleSheet, Pressable, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../src/store/useAppStore';
import { getProductUrl } from '../src/services/sahiyApi';
import { GOLD } from '../src/constants/styles';
import { fmtPrice } from '../src/constants/format';
import { GradientText } from '../src/components/GradientText';
import { TKey, useT } from '../src/i18n';

const { width } = Dimensions.get('window');
const QR_SIZE = Math.min(220, width - 120);

const OUTFIT_SLOTS = [
  { key: 'outer', labelKey: 'builder.slotOuter' as TKey, icon: 'shirt-outline' },
  { key: 'top', labelKey: 'builder.slotTop' as TKey, icon: 'shirt' },
  { key: 'bottom', labelKey: 'builder.slotBottom' as TKey, icon: 'body-outline' },
  { key: 'shoes', labelKey: 'builder.slotShoes' as TKey, icon: 'walk-outline' },
] as const;

export default function OutfitBuilderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useT();

  const {
    currentLook,
    selectedOutfitProducts,
    activeQrCategory,
    setSelectedOutfitProduct,
    setActiveQrCategory,
    setPendingSelectionCategory,
    clearOutfitSelection,
  } = useAppStore();

  const activeProduct = selectedOutfitProducts[activeQrCategory];

  const handleSlotPress = (key: string) => {
    const hasProd = !!selectedOutfitProducts[key];
    if (hasProd) {
      setActiveQrCategory(key);
    } else {
      setPendingSelectionCategory(key);
      router.replace('/result');
    }
  };

  const handlePlusPress = (key: string) => {
    setPendingSelectionCategory(key);
    router.replace('/result');
  };

  const handleClearSlot = (key: string, event: any) => {
    event.stopPropagation();
    setSelectedOutfitProduct(key, null);
    if (activeQrCategory === key) {
      // Find another active key
      const remainingKey = Object.keys(selectedOutfitProducts).find(
        (k) => k !== key && !!selectedOutfitProducts[k]
      );
      setActiveQrCategory(remainingKey || 'top');
    }
  };

  const activeQrUrl = activeProduct ? getProductUrl(activeProduct) : null;
  const activeProductPrice = activeProduct && activeProduct.price ? fmtPrice(activeProduct.price) : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          style={styles.closeBtn}
          onPress={() => {
            setPendingSelectionCategory(null);
            router.replace('/result');
          }}
          hitSlop={12}
        >
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{t('builder.title')}</Text>
          <Text style={styles.headerSub}>{t('builder.subtitle')}</Text>
        </View>
        <Pressable
          style={styles.resetBtn}
          onPress={clearOutfitSelection}
          hitSlop={12}
        >
          <Ionicons name="trash-outline" size={20} color="rgba(255,255,255,0.6)" />
        </Pressable>
      </View>

      {/* Slots Row */}
      <View style={styles.slotsContainer}>
        {OUTFIT_SLOTS.map((slot) => {
          const product = selectedOutfitProducts[slot.key];
          const isActive = activeQrCategory === slot.key;
          const isFilled = !!product;

          return (
            <Pressable
              key={slot.key}
              style={[
                styles.slotCard,
                isActive && styles.slotCardActive,
                !isFilled && styles.slotCardEmpty,
              ]}
              onPress={() => handleSlotPress(slot.key)}
            >
              {isFilled ? (
                <>
                  <Image source={{ uri: product.image }} style={styles.slotImage} resizeMode="cover" />
                  <Pressable
                    style={styles.slotRemoveBadge}
                    onPress={(e) => handleClearSlot(slot.key, e)}
                    hitSlop={8}
                  >
                    <Ionicons name="close-circle" size={18} color="#FF3B30" />
                  </Pressable>
                </>
              ) : (
                <Pressable
                  style={styles.slotPlusBtn}
                  onPress={() => handlePlusPress(slot.key)}
                >
                  <Ionicons name="add" size={26} color={GOLD.mid} />
                </Pressable>
              )}
              
              <Text style={[styles.slotLabel, isActive && styles.slotLabelActive]} numberOfLines={1}>
                {t(slot.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Center QR Display Area */}
      <View style={styles.qrStage}>
        <LinearGradient
          colors={[`${GOLD.mid}12`, `${GOLD.mid}04`, 'transparent']}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />

        {activeProduct && activeQrUrl ? (
          <View style={styles.activeProductContainer}>
            {/* Selected Product Card */}
            <View style={styles.productDetailsCard}>
              <Image source={{ uri: activeProduct.image }} style={styles.productThumb} resizeMode="cover" />
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={2}>{activeProduct.name}</Text>
                {activeProductPrice ? (
                  <GradientText style={styles.productPrice} width={width - 150}>{activeProductPrice}</GradientText>
                ) : (
                  <Text style={styles.productPricePlaceholder}>{t('builder.moreInfo')}</Text>
                )}
              </View>
            </View>

            {/* QR Code */}
            <View style={styles.qrWrapper}>
              <LinearGradient
                colors={GOLD.premiumGradient}
                locations={GOLD.btnLocations}
                style={styles.qrBorder}
              >
                <View style={styles.qrInner}>
                  <QRCode
                    value={activeQrUrl}
                    size={QR_SIZE}
                    backgroundColor="#FFFFFF"
                    color="#061826"
                  />
                </View>
              </LinearGradient>
              <Text style={styles.qrCaption}>{t('builder.scanToBuy')}</Text>
              <Text style={styles.qrSubCaption}>{t('builder.scanHint')}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.emptyQrContainer}>
            <Ionicons name="qr-code-outline" size={80} color="rgba(255,255,255,0.15)" />
            <Text style={styles.emptyQrText}>{t('builder.emptySlot')}</Text>
            <Pressable
              style={styles.emptySelectBtn}
              onPress={() => {
                setPendingSelectionCategory(activeQrCategory);
                router.replace('/result');
              }}
            >
              <Text style={styles.emptySelectBtnText}>{t('builder.selectItem')}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#061826',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 64,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    marginTop: 2,
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 20,
    marginBottom: 10,
  },
  slotCard: {
    flex: 1,
    aspectRatio: 0.85,
    borderRadius: 16,
    backgroundColor: '#0A2840',
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    overflow: 'visible',
    position: 'relative',
  },
  slotCardActive: {
    borderColor: GOLD.mid,
    shadowColor: GOLD.mid,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  slotCardEmpty: {
    backgroundColor: 'rgba(10, 40, 64, 0.4)',
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  slotImage: {
    width: '100%',
    height: '75%',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  slotRemoveBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#061826',
    borderRadius: 10,
  },
  slotPlusBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
    width: '100%',
  },
  slotLabelActive: {
    color: GOLD.mid,
    fontWeight: '800',
  },
  qrStage: {
    flex: 1,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: 'rgba(10, 40, 64, 0.4)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  activeProductContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productDetailsCard: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#0A2840',
    borderRadius: 18,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    gap: 16,
  },
  productThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 6,
  },
  productPrice: {
    fontSize: 17,
    fontWeight: '900',
  },
  productPricePlaceholder: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 13,
    fontWeight: '600',
  },
  qrWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 10,
  },
  qrBorder: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: GOLD.mid,
    shadowColor: GOLD.mid,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  qrInner: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
  },
  qrCaption: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 18,
    letterSpacing: 0.5,
  },
  qrSubCaption: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 6,
  },
  emptyQrContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyQrText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  emptySelectBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 24,
    backgroundColor: GOLD.mid,
  },
  emptySelectBtnText: {
    color: '#071925',
    fontSize: 14,
    fontWeight: '900',
  },
});
