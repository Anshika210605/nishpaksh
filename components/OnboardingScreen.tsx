/**
 * OnboardingScreen.tsx
 * 
 * First-time onboarding experience shown only once.
 * Explains what Nishpaksh does in 3 simple steps with smooth animations.
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { setOnboardingComplete } from '../utils/scanHistory';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingStep {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  emoji: string;
  title: string;
  titleHindi: string;
  description: string;
  color: string;
}

const STEPS: OnboardingStep[] = [
  {
    icon: 'shield-checkmark',
    emoji: '⚖️',
    title: 'Welcome to Nishpaksh',
    titleHindi: 'निष्पक्ष में आपका स्वागत है',
    description: 'Nishpaksh is an AI bias auditing tool that detects, explains, and fixes unfair decisions in automated systems — ensuring fairness for everyone.',
    color: '#6c63ff',
  },
  {
    icon: 'analytics',
    emoji: '🔍',
    title: 'Upload & Detect Bias',
    titleHindi: 'डेटा अपलोड करें और पक्षपात पहचानें',
    description: 'Upload any CSV/JSON dataset with decision outcomes. Our engine runs 4 real fairness metrics — Demographic Parity, Disparate Impact, Equalized Odds, and Statistical Significance.',
    color: '#448aff',
  },
  {
    icon: 'hammer',
    emoji: '🛠️',
    title: 'Fix & Generate Reports',
    titleHindi: 'सुधार करें और रिपोर्ट बनाएं',
    description: 'Apply one-click fixes like removing proxy features or reweighting data. Generate PDF compliance reports with legal references for EU AI Act, ECOA, and more.',
    color: '#00c853',
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();
  }, []);

  const animateToStep = (nextStep: number) => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -50, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setCurrentStep(nextStep);
      slideAnim.setValue(50);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();
    });
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      animateToStep(currentStep + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async () => {
    await setOnboardingComplete();
    onComplete();
  };

  const step = STEPS[currentStep];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Skip button */}
        {currentStep < STEPS.length - 1 && (
          <TouchableOpacity style={styles.skipButton} onPress={handleFinish}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}

        {/* Animated content */}
        <Animated.View
          style={[
            styles.stepContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          {/* Icon container */}
          <View style={[styles.iconContainer, { backgroundColor: step.color + '15', borderColor: step.color + '30' }]}>
            <Text style={styles.emoji}>{step.emoji}</Text>
          </View>

          {/* Titles */}
          <Text style={[styles.title, { color: step.color }]}>{step.title}</Text>
          <Text style={styles.titleHindi}>{step.titleHindi}</Text>

          {/* Description */}
          <Text style={styles.description}>{step.description}</Text>
        </Animated.View>

        {/* Dots indicator */}
        <View style={styles.dotsContainer}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i === currentStep ? step.color : '#333',
                  width: i === currentStep ? 28 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* Next / Get Started button */}
        <TouchableOpacity
          style={[styles.nextButton, { backgroundColor: step.color }]}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.nextButtonText}>
            {currentStep === STEPS.length - 1 ? 'Get Started' : 'Next'}
          </Text>
          <Ionicons
            name={currentStep === STEPS.length - 1 ? 'rocket' : 'arrow-forward'}
            size={22}
            color="#fff"
          />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  skipButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 10,
  },
  skipText: {
    color: '#888',
    fontSize: 16,
    fontWeight: '500',
  },
  stepContent: {
    alignItems: 'center',
    marginBottom: 60,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 1,
  },
  emoji: {
    fontSize: 56,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  titleHindi: {
    fontSize: 16,
    color: '#888',
    fontWeight: '500',
    marginBottom: 20,
  },
  description: {
    fontSize: 15,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 10,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 40,
    alignItems: 'center',
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 48,
    borderRadius: 16,
    width: '100%',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
