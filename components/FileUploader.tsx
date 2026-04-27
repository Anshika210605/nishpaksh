/**
 * FileUploader.tsx
 * 
 * File upload component with drag-and-drop style UI.
 * Supports CSV/JSON files and includes sample data loading.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

interface FileUploaderProps {
  onFileLoaded: (data: Record<string, any>[], fileName: string) => void;
  onLoadSample: () => void;
  isLoading: boolean;
}

export default function FileUploader({ onFileLoaded, onLoadSample, isLoading }: FileUploaderProps) {
  const [dragAnimation] = useState(new Animated.Value(1));
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const animatePress = () => {
    Animated.sequence([
      Animated.timing(dragAnimation, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(dragAnimation, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const pickFile = async () => {
    try {
      animatePress();
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'application/json', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(file.name);

        // Read file content
        const content = await FileSystem.readAsStringAsync(file.uri);

        let data: Record<string, any>[];
        if (file.name.endsWith('.json')) {
          data = JSON.parse(content);
        } else {
          // CSV parsing
          const lines = content.trim().split('\n');
          const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
          data = [];
          for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
            const row: Record<string, any> = {};
            headers.forEach((h, idx) => {
              const val = values[idx];
              const num = Number(val);
              row[h] = isNaN(num) ? val : num;
            });
            data.push(row);
          }
        }

        onFileLoaded(data, file.name);
      }
    } catch (error) {
      console.error('File pick error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Drop Zone */}
      <Animated.View style={[styles.dropZone, { transform: [{ scale: dragAnimation }] }]}>
        <TouchableOpacity
          style={styles.dropZoneInner}
          onPress={pickFile}
          activeOpacity={0.7}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="large" color="#6c63ff" />
          ) : (
            <>
              <View style={styles.iconContainer}>
                <Ionicons name="cloud-upload-outline" size={48} color="#6c63ff" />
              </View>
              <Text style={styles.dropTitle}>Upload Dataset</Text>
              <Text style={styles.dropSubtitle}>
                Tap to select CSV or JSON file
              </Text>
              <View style={styles.formatBadges}>
                <View style={styles.formatBadge}>
                  <Text style={styles.formatText}>.CSV</Text>
                </View>
                <View style={styles.formatBadge}>
                  <Text style={styles.formatText}>.JSON</Text>
                </View>
              </View>
            </>
          )}
        </TouchableOpacity>
      </Animated.View>

      {selectedFile && (
        <View style={styles.fileInfo}>
          <Ionicons name="document-text" size={20} color="#6c63ff" />
          <Text style={styles.fileName}>{selectedFile}</Text>
          <Ionicons name="checkmark-circle" size={20} color="#00c853" />
        </View>
      )}

      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Sample Data Button */}
      <TouchableOpacity
        style={styles.sampleButton}
        onPress={() => {
          animatePress();
          onLoadSample();
        }}
        activeOpacity={0.7}
        disabled={isLoading}
      >
        <Ionicons name="flask-outline" size={24} color="#fff" />
        <View style={styles.sampleTextContainer}>
          <Text style={styles.sampleTitle}>Use Sample Dataset</Text>
          <Text style={styles.sampleSubtitle}>
            Loan approvals with known gender bias (20 records)
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#6c63ff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  dropZone: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
  },
  dropZoneInner: {
    borderWidth: 2,
    borderColor: '#6c63ff40',
    borderStyle: 'dashed',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6c63ff08',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6c63ff15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  dropTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  dropSubtitle: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  formatBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  formatBadge: {
    backgroundColor: '#6c63ff20',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
  },
  formatText: {
    color: '#6c63ff',
    fontSize: 12,
    fontWeight: '600',
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1a1a2e',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#00c85330',
  },
  fileName: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  dividerText: {
    color: '#666',
    paddingHorizontal: 16,
    fontSize: 13,
    fontWeight: '600',
  },
  sampleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2a2a4a',
    gap: 14,
  },
  sampleTextContainer: {
    flex: 1,
  },
  sampleTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  sampleSubtitle: {
    color: '#888',
    fontSize: 12,
  },
});
