import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import * as React from 'react';
import { Platform, ViewProps } from 'react-native';

export interface ExpoRtspPlayerViewProps extends ViewProps {
  streamUrl?: string;
  resizeMode?: 'stretch' | 'fit' | 'zoom';
  clapTriggerEnabled?: boolean;
  motionTriggerEnabled?: boolean;
  onGestureOrSoundTrigger?: (event: { nativeEvent: { type: 'clap' | 'motion' } }) => void;
  ref?: React.Ref<any>;
}

/**
 * Native RTSP pleyer faqat Android uchun yozilgan (`expo-module.config.json`
 * → platforms: ["android"]) va u faqat dev-build / production build'da mavjud
 * bo'ladi — Expo Go'da local native modullar yuklanmaydi.
 *
 * Shuning uchun modul mavjudligini ishlatishdan oldin tekshiramiz. Aks holda
 * `requireNativeViewManager` bo'sh (fallback) komponent qaytaradi va uning
 * ref'ida `captureFrame` bo'lmaydi — bu "captureFrame is not a function"
 * xatosiga olib keladi.
 */
export const isRtspPlayerAvailable: boolean =
  Platform.OS === 'android' && requireOptionalNativeModule('ExpoRtspPlayer') != null;

const FallbackView: React.ComponentType<ExpoRtspPlayerViewProps> = () => null;

const NativeView: React.ComponentType<ExpoRtspPlayerViewProps> = isRtspPlayerAvailable
  ? requireNativeViewManager('ExpoRtspPlayer')
  : FallbackView;

export default NativeView;
