import { requireNativeViewManager } from 'expo-modules-core';
import * as React from 'react';
import { ViewProps } from 'react-native';

export interface ExpoRtspPlayerViewProps extends ViewProps {
  streamUrl?: string;
  resizeMode?: 'stretch' | 'fit' | 'zoom';
  clapTriggerEnabled?: boolean;
  motionTriggerEnabled?: boolean;
  onGestureOrSoundTrigger?: (event: { nativeEvent: { type: 'clap' | 'motion' } }) => void;
  ref?: React.Ref<any>;
}

const NativeView: React.ComponentType<ExpoRtspPlayerViewProps> =
  requireNativeViewManager('ExpoRtspPlayer');

export default NativeView;
