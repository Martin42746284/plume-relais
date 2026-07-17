import { useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../utils/supabase';

interface UploadResult {
  url: string;
  path: string;
}

interface ImageAsset {
  uri: string;
  width?: number;
  height?: number;
  name?: string;
}

export const useImageUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickImage = async (): Promise<ImageAsset | null> => {
    try {
      // Web version
      if (Platform.OS === 'web') {
        return new Promise((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*';
          
          input.onchange = async (e: any) => {
            const file = e.target.files?.[0];
            if (!file) {
              resolve(null);
              return;
            }

            const reader = new FileReader();
            reader.onload = (event: any) => {
              resolve({
                uri: event.target.result,
                name: file.name,
              });
            };
            reader.readAsDataURL(file);
          };
          
          input.click();
        });
      }

      // Native version (iOS/Android)
      const ImagePicker = await import('expo-image-picker');
      
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setError('Permission to access media library was denied');
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (result.canceled) return null;
      
      const asset = result.assets[0];
      return {
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to pick image';
      setError(message);
      console.error('Error picking image:', err);
      return null;
    }
  };

  const uploadImage = async (
    asset: ImageAsset,
    bucket: string,
    folder: string
  ): Promise<UploadResult | null> => {
    try {
      setUploading(true);
      setError(null);

      const uri = asset.uri;
      const filename = asset.name || uri.split('/').pop() || `image_${Date.now()}.jpg`;
      const ext = filename.split('.').pop() || 'jpg';
      const name = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`;
      const path = `${folder}/${name}`;

      let fileData: ArrayBuffer;

      // Handle different URI formats
      if (Platform.OS === 'web') {
        // Web: URI is a data URL
        if (uri.startsWith('data:')) {
          const response = await fetch(uri);
          fileData = await response.arrayBuffer();
        } else {
          // Handle file path
          const response = await fetch(uri);
          fileData = await response.arrayBuffer();
        }
      } else {
        // Native: fetch from file URI
        const response = await fetch(uri);
        fileData = await response.arrayBuffer();
      }

      // Upload to Supabase Storage
      const { data, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, fileData, {
          cacheControl: '3600',
          upsert: false,
          contentType: `image/${ext}`,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      return {
        url: publicUrlData.publicUrl,
        path: path,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload image';
      setError(message);
      console.error('Error uploading image:', err);
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const selectAndUpload = async (
    bucket: string,
    folder: string
  ): Promise<UploadResult | null> => {
    const asset = await pickImage();
    if (!asset) return null;
    return uploadImage(asset, bucket, folder);
  };

  return {
    uploading,
    error,
    pickImage,
    uploadImage,
    selectAndUpload,
  };
};
