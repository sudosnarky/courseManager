import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Title, Paragraph, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';

export default function HomeScreen() {
  const { state, getCurrentPlan, getProgress } = useApp();
  const navigation = useNavigation();
  const currentPlan = getCurrentPlan();
  const progress = currentPlan ? getProgress() : null;

  if (state.isLoading) {
    return (
      <View style={styles.centered}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Title style={styles.title}>Welcome to Course Manager</Title>
      
      {/* Show all degree plans */}
      {state.degreePlans.length > 0 ? (
        <>
          <Title style={styles.sectionTitle}>Your Degree Plans</Title>
          {state.degreePlans.map((plan) => {
            const planProgress = getProgress(plan.id);
            const isCurrentPlan = currentPlan?.id === plan.id;
            
            return (
              <TouchableOpacity
                key={plan.id}
                onPress={() => (navigation as any).navigate('GraphView', { planId: plan.id })}
                style={styles.planCardContainer}
              >
                <Card style={[styles.card, isCurrentPlan && styles.currentPlanCard]}>
                  <Card.Content>
                    <Title>{plan.name}</Title>
                    <Paragraph>{plan.description || 'No description'}</Paragraph>
                    {isCurrentPlan && (
                      <Paragraph style={styles.currentLabel}>Current Plan</Paragraph>
                    )}
                    {planProgress && (
                      <View style={styles.progressContainer}>
                        <Text>Credits: {planProgress.completedCredits}/{plan.totalCreditsRequired}</Text>
                        <Text>Courses: {plan.courses.length}</Text>
                      </View>
                    )}
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            );
          })}
        </>
      ) : (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Get Started</Title>
            <Paragraph>Create your first degree plan to begin tracking your academic progress.</Paragraph>
            <Button 
              mode="contained" 
              style={styles.button}
              onPress={() => (navigation as any).navigate('CreatePlan')}
            >
              Create Degree Plan
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Quick Actions for current plan */}
      {currentPlan && (
        <Card style={styles.card}>
          <Card.Content>
            <Title>Quick Actions</Title>
            <Button 
              mode="contained" 
              style={styles.button}
              onPress={() => (navigation as any).navigate('EditCourse', { 
                planId: currentPlan.id, 
                mode: 'create' 
              })}
            >
              Add Course to Current Plan
            </Button>
            <Button 
              mode="outlined" 
              style={styles.button}
              onPress={() => (navigation as any).navigate('CreatePlan')}
            >
              Create New Plan
            </Button>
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
  title: {
    marginBottom: 20,
    textAlign: 'center',
  },
  sectionTitle: {
    marginBottom: 16,
    marginTop: 8,
  },
  planCardContainer: {
    marginBottom: 12,
  },
  card: {
    marginBottom: 16,
  },
  currentPlanCard: {
    borderColor: '#6200ea',
    borderWidth: 2,
  },
  currentLabel: {
    color: '#6200ea',
    fontWeight: 'bold',
    marginTop: 4,
  },
  button: {
    marginTop: 8,
  },
  progressContainer: {
    marginTop: 8,
  },
});
