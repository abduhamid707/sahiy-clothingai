import { useEffect, useRef, useState } from 'react';
import {
  View, Text, Image, Pressable, Animated,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Product } from '../types';
import { fmtPrice } from '../constants/format';
import { GOLD } from '../constants/styles';
import { GradientText } from './GradientText';

interface ProductCardProps {
  product: Product;
  cardWidth: number;
  onPress: (product: Product) => void;
  entranceDelay?: number;
}

const SPRING = { speed: 60, bounciness: 4, useNativeDriver: true } as const;

export function ProductCard({ product, cardWidth, onPress, entranceDelay = 0 }: ProductCardProps) {
  const [loaded, setLoaded] = useState(false);
  const imgOpacity = useRef(new Animated.Value(0)).current;
  const scale      = useRef(new Animated.Value(1)).current;
  const entrance   = useRef(new Animated.Value(0)).current;

  const imgH = Math.round(cardWidth * 1.28);
  const price = fmtPrice(product.price);

  useEffect(() => {
    Animated.spring(entrance, {
      toValue: 1,
      delay: entranceDelay,
      tension: 70, friction: 11,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () =>
    Animated.spring(scale, { toValue: 0.965, ...SPRING }).start();

  const handlePressOut = () =>
    Animated.spring(scale, { toValue: 1, ...SPRING }).start();

  const handleLoad = () => {
    setLoaded(true);
    Animated.timing(imgOpacity, {
      toValue: 1, duration: 240, useNativeDriver: true,
    }).start();
  };

  const cardTransform = [
    { scale: Animated.multiply(
        scale,
        entrance.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] })
      )
    },
    { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
  ];

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={() => onPress(product)}
      android_ripple={{ color: 'rgba(221,185,108,0.12)', borderless: false }}
      hitSlop={4}
    >
      <Animated.View style={[
        styles.card,
        { width: cardWidth, opacity: entrance, transform: cardTransform },
      ]}>

        {/* ── Image ── */}
        <View style={[styles.imgWrap, { height: imgH }]}>
          {!loaded && <View style={styles.skeleton} />}

          <Animated.Image
            source={{ uri: product.image }}
            style={[styles.img, { opacity: imgOpacity }]}
            resizeMode="cover"
            onLoad={handleLoad}
            onError={() => {
              setLoaded(true);
              imgOpacity.setValue(0.4);
            }}
          />

        </View>

        {/* ── Info ── */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2} ellipsizeMode="tail">
            {product.name}
          </Text>

          {price ? (
            <View style={styles.priceRow}>
              <GradientText style={styles.price} width={cardWidth - 24}>
                {price}
              </GradientText>
            </View>
          ) : null}
        </View>

        <LinearGradient
          colors={['transparent', `${GOLD.mid}08`]}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0A2840',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },

  imgWrap: {
    width: '100%',
    backgroundColor: '#0A2840',
    overflow: 'hidden',
  },
  skeleton: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D3050',
  },
  img: {
    width: '100%',
    height: '100%',
  },

  platformBadge: {
    position: 'absolute',
    top: 8, right: 8,
    backgroundColor: 'rgba(6,24,38,0.72)',
    paddingHorizontal: 6, paddingVertical: 3,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  platformTxt: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9, fontWeight: '700', letterSpacing: 0.4,
  },

  info: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 6,
  },
  name: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12, fontWeight: '500',
    lineHeight: 17, letterSpacing: 0.1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  price: {
    fontSize: 13, fontWeight: '800', letterSpacing: 0.1,
  },
});
