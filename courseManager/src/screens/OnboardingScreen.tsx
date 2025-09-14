import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Text } from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';

const onboardingSteps = [
  {
    title: 'Welcome to Course Manager',
    description: 'Your personal academic planning companion. Track courses, prerequisites, and progress toward graduation.',
    image: '📚',
  },
  {
    title: 'Create Your Degree Plan',
    description: 'Start by creating a degree plan for your major, minor, or specialization. Set your total credit requirements.',
    image: '🎓',
  },
  {
    title: 'Add Courses',
    description: 'Add courses from our library or create custom ones. Set their status, credits, and categories.',
    image: '📖',
  },
  {
    title: 'Map Prerequisites',
    description: 'Create prerequisite relationships between courses. Our system prevents invalid cycles.',
    image: '🔗',
  },
  {
    title: 'Track Progress',
    description: 'Monitor your completion progress, GPA, and get recommendations for your next semester.',
    image: '📊',
  },
  {
    title: 'Visualize Your Path',
    description: 'See your courses as an interactive graph showing the flow from prerequisites to advanced courses.',
    image: '🗺️',
  },
];

export default function OnboardingScreen() {
  const [currentStep, setCurrentStep] = useState(0);
  const navigation = useNavigation();
  const { completeOnboarding } = useApp();

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleFinish();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = async () => {
    // Complete onboarding and mark user as not first-time
    await completeOnboarding();
    // The navigation will be handled by AppNavigator based on state
  };

  const currentStepData = onboardingSteps[currentStep];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.stepIndicator}>
            {currentStep + 1} of {onboardingSteps.length}
          </Text>
        </View>

        <Card style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <View style={styles.imageContainer}>
              <Text style={styles.emoji}>{currentStepData.image}</Text>
            </View>
            
            <Title style={styles.title}>{currentStepData.title}</Title>
            <Paragraph style={styles.description}>
              {currentStepData.description}
            </Paragraph>
          </Card.Content>
        </Card>

        {/* Progress indicators */}
        <View style={styles.progressContainer}>
          {onboardingSteps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                index === currentStep && styles.activeDot,
                index < currentStep && styles.completedDot,
              ]}
            />
          ))}
        </View>

        {/* Additional content for specific steps */}
        {currentStep === 1 && (
          <Card style={styles.extraCard}>
            <Card.Content>
              <Title>Quick Start Tips</Title>
              <Paragraph>• Start with a template for common majors</Paragraph>
              <Paragraph>• You can always edit your plan later</Paragraph>
              <Paragraph>• Set realistic credit requirements</Paragraph>
            </Card.Content>
          </Card>
        )}

        {currentStep === 3 && (
          <Card style={styles.extraCard}>
            <Card.Content>
              <Title>Prerequisite Tips</Title>
              <Paragraph>• Map prerequisites carefully to avoid conflicts</Paragraph>
              <Paragraph>• The system will warn you about cycles</Paragraph>
              <Paragraph>• Use the graph view to visualize dependencies</Paragraph>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      <View style={styles.buttonContainer}>
        <Button
          mode="text"
          onPress={handleSkip}
          style={styles.skipButton}
        >
          Skip
        </Button>

        <View style={styles.navigationButtons}>
          {currentStep > 0 && (
            <Button
              mode="outlined"
              onPress={handlePrevious}
              style={styles.navButton}
            >
              Previous
            </Button>
          )}

          <Button
            mode="contained"
            onPress={handleNext}
            style={styles.navButton}
          >
            {currentStep === onboardingSteps.length - 1 ? 'Get Started' : 'Next'}
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    alignItems: 'flex-end',
    marginBottom: 20,
  },
  stepIndicator: {
    fontSize: 14,
    color: '#666',
  },
  card: {
    marginBottom: 20,
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  imageContainer: {
    marginBottom: 20,
  },
  emoji: {
    fontSize: 64,
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 24,
  },
  description: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
    color: '#666',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 20,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#2196F3',
    width: 20,
  },
  completedDot: {
    backgroundColor: '#4CAF50',
  },
  extraCard: {
    marginTop: 10,
  },
  buttonContainer: {
    padding: 20,
    paddingTop: 0,
  },
  skipButton: {
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  navButton: {
    flex: 1,
    marginHorizontal: 8,
  },
});
