import { useMemo } from 'react';
import { View, TextStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { GOLD } from '../constants/styles';

interface GradientTextProps {
  children: string;
  style?: TextStyle;
  colors?: readonly string[];
  width?: number;
  align?: 'left' | 'center';
}

export function GradientText({
  children,
  style,
  colors = GOLD.textGradient,
  width,
  align = 'left',
}: GradientTextProps) {
  const fontSize = style?.fontSize ?? 22;
  const fontWeight = style?.fontWeight ?? '800';
  const height = Math.ceil(fontSize * 1.4);
  const computedWidth = width ?? Math.max(60, Math.ceil(children.length * fontSize * 0.58));
  const x = align === 'center' ? computedWidth / 2 : 0;
  const textAnchor = align === 'center' ? 'middle' : 'start';
  const gradId = useMemo(() => `goldGrad_${Math.random().toString(36).slice(2, 9)}`, []);

  return (
    <View style={{ width: computedWidth, height, justifyContent: 'center' }}>
      <Svg width={computedWidth} height={height}>
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={colors[0]} />
            <Stop offset="42%" stopColor={colors[1]} />
            <Stop offset="76%" stopColor={colors[2]} />
            <Stop offset="100%" stopColor={colors[3] ?? colors[2]} />
          </LinearGradient>
        </Defs>
        <SvgText
          fill={`url(#${gradId})`}
          fontSize={fontSize}
          fontWeight={String(fontWeight)}
          x={x}
          y={fontSize}
          textAnchor={textAnchor}
        >
          {children}
        </SvgText>
      </Svg>
    </View>
  );
}
