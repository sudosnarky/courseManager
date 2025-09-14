import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, ProgressBar } from 'react-native-paper';
import { useApp } from '../context/AppContext';
import { ProgressTrackingService } from '../services/ProgressTrackingService';

export default function ProgressScreen() {
  const { getCurrentPlan } = useApp();
  const currentPlan = getCurrentPlan();

  if (!currentPlan) {
    return (
      <View style={styles.centered}>
        <Text>No degree plan selected</Text>
      </View>
    );
  }

  const progress = ProgressTrackingService.calculateProgress(currentPlan);
  const warnings = ProgressTrackingService.generateProgressWarnings(currentPlan);
  const gpa = ProgressTrackingService.calculateGPA(currentPlan.courses);

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Overall Progress</Title>
          <View style={styles.progressItem}>
            <Text>Credits Completed</Text>
            <Text>{progress.completedCredits} / {currentPlan.totalCreditsRequired}</Text>
            <ProgressBar 
              progress={progress.completedCredits / currentPlan.totalCreditsRequired} 
              style={styles.progressBar}
            />
          </View>
          
          <View style={styles.progressItem}>
            <Text>Current GPA: {gpa.toFixed(2)}</Text>
          </View>
          
          <View style={styles.progressItem}>
            <Text>Estimated Graduation: {progress.estimatedGraduation || 'Not calculated'}</Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Category Progress</Title>
          {progress.categoryProgress.map((category, index) => (
            <View key={index} style={styles.progressItem}>
              <Text>{category.category.replace('_', ' ').toUpperCase()}</Text>
              <Text>{category.completed} / {category.required} credits</Text>
              <ProgressBar 
                progress={category.percentage / 100} 
                style={styles.progressBar}
              />
              <Text>{category.percentage.toFixed(1)}% complete</Text>
            </View>
          ))}
        </Card.Content>
      </Card>

      {warnings.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Recommendations</Title>
            {warnings.map((warning, index) => (
              <Text key={index} style={styles.warning}>• {warning}</Text>
            ))}
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    marginBottom: 16,
  },
  progressItem: {
    marginVertical: 8,
  },
  progressBar: {
    marginVertical: 4,
  },
  warning: {
    color: 'orange',
    marginVertical: 2,
  },
});
