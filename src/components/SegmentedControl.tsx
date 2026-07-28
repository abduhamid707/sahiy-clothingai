import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Pressable, Animated, StyleSheet,
  LayoutChangeEvent, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: IoniconName;
}

interface SegmentedControlProps<T extends string> {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  height?: number;
  style?: ViewStyle;
}

const PAD = 3;
const SPRING = { tension: 105, friction: 14, useNativeDriver: true } as const;

/**
 * Apple uslubidagi segmented control — sirpanuvchi "thumb" bilan.
 * Qorong'i fonda ishlaydi, hech qanday balandlik/soya shovqini yo'q.
 */
export function SegmentedControl<T extends string>({
  segments, value, onChange, height = 46, style,
}: SegmentedControlProps<T>) {
  const [trackW, setTrackW] = useState(0);
  const index = Math.max(0, segments.findIndex((segment) => segment.value === value));
  const anim = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: index, ...SPRING }).start();
  }, [index]);

  const onLayout = (event: LayoutChangeEvent) => {
    setTrackW(event.nativeEvent.layout.width);
  };

  const segW = trackW > 0 ? (trackW - PAD * 2) / segments.length : 0;
  const range = segments.map((_, i) => i);
  const translateX = anim.interpolate({
    inputRange: range.length > 1 ? range : [0, 1],
    outputRange: (range.length > 1 ? range : [0, 1]).map((i) => i * segW),
  });

  const radius = (height - PAD * 2) / 2.9;

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2.6 }, style]}
      onLayout={onLayout}
    >
      {segW > 0 && (
        <Animated.View
          style={[
            styles.thumb,
            {
              width: segW,
              borderRadius: radius,
              transform: [{ translateX }],
            },
          ]}
          pointerEvents="none"
        />
      )}

      {segments.map((segment) => {
        const active = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            style={({ pressed }) => [
              styles.segment,
              pressed && !active && styles.segmentPressed,
            ]}
            onPress={() => onChange(segment.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={segment.label}
          >
            {segment.icon && (
              <Ionicons
                name={segment.icon}
                size={16}
                color={active ? '#FFFFFF' : 'rgba(255,255,255,0.42)'}
              />
            )}
            <Text
              style={[styles.label, active && styles.labelActive]}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: PAD,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  thumb: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  segmentPressed: {
    opacity: 0.6,
  },
  label: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  labelActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
