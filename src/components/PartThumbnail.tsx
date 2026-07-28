import { Image, StyleSheet } from 'react-native';
import { OutfitPart, getOutfitCropStyle } from '../services/openai';

export function PartThumbnail({
  part,
  imageUri,
  containerW,
  containerH,
}: {
  part: OutfitPart;
  imageUri: string;
  containerW: number;
  containerH: number;
}) {
  if (part.croppedUri) {
    return (
      <Image
        source={{ uri: part.croppedUri }}
        style={StyleSheet.absoluteFillObject}
        resizeMode="contain"
      />
    );
  }
  return (
    <Image
      source={{ uri: imageUri }}
      style={[StyleSheet.absoluteFillObject, getOutfitCropStyle(part, containerW, containerH)]}
      resizeMode="cover"
    />
  );
}
