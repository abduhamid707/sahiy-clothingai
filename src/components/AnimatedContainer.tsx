// src/components/AnimatedContainer.tsx

import React, { ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, Animated } from 'react-native';
import { theme } from '../theme/designTokens';

type AnimatedContainerProps = {
  children: ReactNode;
  direction?: 'down' | 'up';
  delay?: number;
};

export const AnimatedContainer: React.FC<AnimatedContainerProps> = ({
  children,
  direction = 'down',
  delay = 0,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(direction === 'down' ? -20 : 20)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [delay, direction]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: theme.spacing.md,
    borderRadius: theme.radii.md,
  },
});
