/**
 * useCamera.ts
 * 
 * Custom hook for handling camera permissions and recording state.
 * Uses expo-camera (CameraView API) and expo-media-library.
 * Updated for Expo SDK 55 — Camera class static methods replaced
 * with useCameraPermissions/useMicrophonePermissions hooks.
 */

import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';

export interface CameraState {
  hasPermission: boolean | null;
  isRecording: boolean;
  recordingUri: string | null;
}

export function useCamera() {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [state, setState] = useState<CameraState>({
    hasPermission: null,
    isRecording: false,
    recordingUri: null,
  });

  const requestPermissions = useCallback(async () => {
    try {
      const cameraResult = await requestCameraPermission();
      const micResult = await requestMicPermission();
      const mediaResult = await MediaLibrary.requestPermissionsAsync();

      const granted = cameraResult.granted && micResult.granted && mediaResult.granted;

      setState(prev => ({ ...prev, hasPermission: granted }));

      if (!granted) {
        Alert.alert(
          'Permissions Required',
          'Camera, microphone, and media library permissions are needed to record demo videos.',
        );
      }

      return granted;
    } catch (error) {
      console.error('Permission request failed:', error);
      setState(prev => ({ ...prev, hasPermission: false }));
      return false;
    }
  }, [requestCameraPermission, requestMicPermission]);

  const setRecording = useCallback((isRecording: boolean) => {
    setState(prev => ({ ...prev, isRecording }));
  }, []);

  const setRecordingUri = useCallback((uri: string | null) => {
    setState(prev => ({ ...prev, recordingUri: uri }));
  }, []);

  const saveToGallery = useCallback(async (uri: string) => {
    try {
      const asset = await MediaLibrary.createAssetAsync(uri);
      Alert.alert('✅ Saved!', 'Video saved to your camera roll.');
      return asset;
    } catch (error) {
      console.error('Save failed:', error);
      Alert.alert('Error', 'Failed to save video to gallery.');
      return null;
    }
  }, []);

  return {
    ...state,
    cameraPermission,
    micPermission,
    requestPermissions,
    setRecording,
    setRecordingUri,
    saveToGallery,
  };
}
