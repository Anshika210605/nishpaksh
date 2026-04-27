/**
 * _layout.tsx
 * 
 * Root layout for the Nishpaksh app using Expo Router.
 * Features: animated header toggle (Nishpaksh ↔ निष्पक्ष), onboarding, tab navigation.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, StyleSheet, Platform, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingScreen from '../components/OnboardingScreen';
import { hasCompletedOnboarding } from '../utils/scanHistory';
import { useStore } from '../hooks/useStore';
import { checkBackendHealth } from '../utils/api';

type TabIconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_CONFIG: { name: string; title: string; icon: TabIconName; activeIcon: TabIconName }[] = [
  { name: 'index', title: 'Upload', icon: 'cloud-upload-outline', activeIcon: 'cloud-upload' },
  { name: 'dashboard', title: 'Detect', icon: 'analytics-outline', activeIcon: 'analytics' },
  { name: 'explain', title: 'Explain', icon: 'bulb-outline', activeIcon: 'bulb' },
  { name: 'fix', title: 'Fix', icon: 'hammer-outline', activeIcon: 'hammer' },
  { name: 'report', title: 'Report', icon: 'document-text-outline', activeIcon: 'document-text' },
  { name: 'video', title: 'Audit', icon: 'time-outline', activeIcon: 'time' },
];

/**
 * Animated header title toggles between "Nishpaksh" and "निष्पक्ष"
 */
function AnimatedHeaderTitle() {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [showHindi, setShowHindi] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.timing(fadeAnim, { toValue: 0, duration: 400, useNativeDriver: true }).start(() => {
        setShowHindi(prev => !prev);
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={headerStyles.container}>
      <Text style={headerStyles.emoji}>⚖️ </Text>
      <Animated.Text style={[headerStyles.title, { opacity: fadeAnim }]}>
        {showHindi ? 'निष्पक्ष' : 'Nishpaksh'}
      </Animated.Text>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 18,
  },
  title: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 0.5,
  },
});

export default function RootLayout() {
  const { showOnboarding, setShowOnboarding, loadScanHistory, setBackendAvailable } = useStore();
  const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);

  useEffect(() => {
    (async () => {
      const done = await hasCompletedOnboarding();
      setShowOnboarding(!done);
      setIsCheckingOnboarding(false);
      // Load scan history from AsyncStorage
      await loadScanHistory();
      // Check backend connectivity
      const healthy = await checkBackendHealth();
      setBackendAvailable(healthy);
    })();
  }, []);

  if (isCheckingOnboarding) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0a0a1a',
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 1,
            borderBottomColor: '#1a1a2e',
          },
          headerTitleStyle: {
            color: '#fff',
            fontWeight: '700',
            fontSize: 18,
          },
          headerTintColor: '#6c63ff',
          tabBarStyle: {
            backgroundColor: '#0d0d20',
            borderTopWidth: 1,
            borderTopColor: '#1a1a2e',
            paddingBottom: Platform.OS === 'ios' ? 20 : 8,
            paddingTop: 8,
            height: Platform.OS === 'ios' ? 88 : 68,
          },
          tabBarActiveTintColor: '#6c63ff',
          tabBarInactiveTintColor: '#555',
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
            letterSpacing: 0.3,
          },
        }}
      >
        {TAB_CONFIG.map((tab) => (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            options={{
              title: tab.title,
              headerTitle: tab.name === 'index'
                ? () => <AnimatedHeaderTitle />
                : tab.title,
              tabBarIcon: ({ focused, color, size }) => (
                <View style={focused ? styles.activeTab : undefined}>
                  <Ionicons
                    name={focused ? tab.activeIcon : tab.icon}
                    size={size ?? 24}
                    color={color}
                  />
                </View>
              ),
            }}
          />
        ))}
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  activeTab: {
    backgroundColor: '#6c63ff15',
    borderRadius: 12,
    padding: 4,
  },
});
