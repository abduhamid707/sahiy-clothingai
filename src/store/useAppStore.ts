import { create } from 'zustand';
import * as FileSystem from 'expo-file-system/legacy';
import { Style, Product, LookResult } from '../types';
import { Lang, useI18nStore } from '../i18n';
import { Gender, loadPrefs, savePrefs } from '../services/prefs';

const SETTINGS_FILE = `${FileSystem.documentDirectory}camera_settings.json`;

interface AppState {
  userPhoto: string | null;
  selectedStyle: Style | null;
  currentLook: LookResult | null;
  allLooks: LookResult[];
  selectedProduct: Product | null;
  isLoading: boolean;
  sessionId: string | null;

  // Camera settings
  cameraIp: string;
  cameraUser: string;
  cameraPassword: string;
  useRtspCamera: boolean;
  deviceCameraFacing: 'front' | 'back';
  cameraResizeMode: 'stretch' | 'fit' | 'zoom';
  cameraCustomUrl: string;
  clapCaptureEnabled: boolean;
  motionCaptureEnabled: boolean;

  styleComplexityLevel: 'v1' | 'v2' | 'v3';

  // Foydalanuvchi afzalliklari (bosh ekranda tanlanadi)
  gender: Gender;

  selectedOutfitProducts: Record<string, Product | null>;
  activeQrCategory: string;
  pendingSelectionCategory: string | null;

  setUserPhoto: (photo: string) => void;
  setSelectedStyle: (style: Style) => void;
  setStyleComplexityLevel: (level: 'v1' | 'v2' | 'v3') => void;
  setCurrentLook: (look: LookResult) => void;
  setAllLooks: (looks: LookResult[]) => void;
  setSelectedProduct: (product: Product | null) => void;
  setIsLoading: (loading: boolean) => void;
  startSession: () => void;
  resetSession: () => void;

  setGender: (gender: Gender) => void;
  setLanguage: (lang: Lang) => void;
  loadPreferences: () => Promise<void>;

  setSelectedOutfitProduct: (category: string, product: Product | null) => void;
  setActiveQrCategory: (category: string) => void;
  setPendingSelectionCategory: (category: string | null) => void;
  clearOutfitSelection: () => void;

  setCameraSettings: (
    ip: string,
    user: string,
    pass: string,
    useRtsp: boolean,
    facing: 'front' | 'back',
    resizeMode: 'stretch' | 'fit' | 'zoom',
    customUrl: string,
    clapEnabled: boolean,
    motionEnabled: boolean
  ) => void;
  loadCameraSettings: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  userPhoto: null,
  selectedStyle: null,
  currentLook: null,
  allLooks: [],
  selectedProduct: null,
  isLoading: false,
  sessionId: null,

  // Default values from .env fallback
  cameraIp: process.env.EXPO_PUBLIC_CAMERA_IP || '192.168.1.64',
  cameraUser: process.env.EXPO_PUBLIC_CAMERA_USER || 'admin',
  cameraPassword: process.env.EXPO_PUBLIC_CAMERA_PASSWORD || 'Sahiyai2026',
  useRtspCamera: true,
  deviceCameraFacing: 'back',
  cameraResizeMode: 'zoom',
  cameraCustomUrl: 'rtsp://admin:Sahiyai2026@192.168.1.64:554/Streaming/Channels/102',
  styleComplexityLevel: 'v2',
  clapCaptureEnabled: false,
  motionCaptureEnabled: true,

  gender: 'male',

  selectedOutfitProducts: { outer: null, top: null, bottom: null, shoes: null },
  activeQrCategory: 'top',
  pendingSelectionCategory: null,

  setUserPhoto: (photo) => set({ userPhoto: photo }),
  setSelectedStyle: (style) => set({ selectedStyle: style }),
  setStyleComplexityLevel: (level) => set({ styleComplexityLevel: level }),
  setCurrentLook: (look) =>
    set({
      currentLook: look,
      selectedOutfitProducts: { outer: null, top: null, bottom: null, shoes: null },
      activeQrCategory: 'top',
      pendingSelectionCategory: null,
    }),
  setAllLooks: (looks) => set({ allLooks: looks }),
  setSelectedProduct: (product) => set({ selectedProduct: product }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  startSession: () =>
    set({ sessionId: `session_${Date.now()}` }),
  resetSession: () =>
    set({
      userPhoto: null,
      selectedStyle: null,
      currentLook: null,
      allLooks: [],
      selectedProduct: null,
      isLoading: false,
      sessionId: null,
      styleComplexityLevel: 'v2',
      selectedOutfitProducts: { outer: null, top: null, bottom: null, shoes: null },
      activeQrCategory: 'top',
      pendingSelectionCategory: null,
    }),

  setGender: (gender) => {
    set({ gender });
    savePrefs({ gender });
  },
  setLanguage: (lang) => {
    useI18nStore.getState().setLang(lang);
    savePrefs({ lang });
  },
  loadPreferences: async () => {
    const prefs = await loadPrefs();
    useI18nStore.getState().setLang(prefs.lang);
    set({ gender: prefs.gender });
  },

  setSelectedOutfitProduct: (category, product) =>
    set((state) => ({
      selectedOutfitProducts: {
        ...state.selectedOutfitProducts,
        [category]: product,
      },
    })),
  setActiveQrCategory: (category) => set({ activeQrCategory: category }),
  setPendingSelectionCategory: (category) => set({ pendingSelectionCategory: category }),
  clearOutfitSelection: () =>
    set({
      selectedOutfitProducts: { outer: null, top: null, bottom: null, shoes: null },
      activeQrCategory: 'top',
      pendingSelectionCategory: null,
    }),

  setCameraSettings: async (ip, user, pass, useRtsp, facing, resizeMode, customUrl, clapEnabled, motionEnabled) => {
    set({
      cameraIp: ip,
      cameraUser: user,
      cameraPassword: pass,
      useRtspCamera: useRtsp,
      deviceCameraFacing: facing,
      cameraResizeMode: resizeMode,
      cameraCustomUrl: customUrl,
      clapCaptureEnabled: clapEnabled,
      motionCaptureEnabled: motionEnabled,
    });
    try {
      await FileSystem.writeAsStringAsync(
        SETTINGS_FILE,
        JSON.stringify({
          cameraIp: ip,
          cameraUser: user,
          cameraPassword: pass,
          useRtspCamera: useRtsp,
          deviceCameraFacing: facing,
          cameraResizeMode: resizeMode,
          cameraCustomUrl: customUrl,
          clapCaptureEnabled: clapEnabled,
          motionCaptureEnabled: motionEnabled,
        })
      );
    } catch (e) {
      console.warn('Failed to save camera settings:', e);
    }
  },

  loadCameraSettings: async () => {
    try {
      const info = await FileSystem.getInfoAsync(SETTINGS_FILE);
      if (info.exists) {
        const dataStr = await FileSystem.readAsStringAsync(SETTINGS_FILE);
        const data = JSON.parse(dataStr);
        if (data.cameraIp) {
          const rawIp = data.cameraIp === '192.168.68.64' ? '192.168.1.64' : data.cameraIp;
          const rawUrl = (data.cameraCustomUrl || '').replace('192.168.68.64', '192.168.1.64');
          set({
            cameraIp: rawIp,
            cameraUser: data.cameraUser || get().cameraUser,
            cameraPassword: data.cameraPassword || get().cameraPassword,
            useRtspCamera: data.useRtspCamera !== undefined ? data.useRtspCamera : true,
            deviceCameraFacing: data.deviceCameraFacing || 'back',
            cameraResizeMode: data.cameraResizeMode || 'zoom',
            cameraCustomUrl: rawUrl || 'rtsp://admin:Sahiyai2026@192.168.1.64:554/Streaming/Channels/102',
            clapCaptureEnabled: data.clapCaptureEnabled !== undefined ? data.clapCaptureEnabled : false,
            motionCaptureEnabled: data.motionCaptureEnabled !== undefined ? data.motionCaptureEnabled : true,
          });
        }
      }
    } catch (e) {
      console.warn('Failed to load camera settings:', e);
    }
  },
}));
