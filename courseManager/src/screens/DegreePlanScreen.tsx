import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Card, Title, Paragraph, Button, List } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { CourseStatus } from '../models/types';

export default function DegreePlanScreen() {
  const { state, getCurrentPlan } = useApp();
  const navigation = useNavigation();
  const currentPlan = getCurrentPlan();

  if (!currentPlan) {
    return (
      <View style={styles.centered}>
        <Text>No degree plan selected</Text>
        <Button 
          mode="contained" 
          style={styles.button}
          onPress={() => (navigation as any).navigate('CreatePlan')}
        >
          Create Degree Plan
        </Button>
      </View>
    );
  }

  const groupedCourses = {
    completed: currentPlan.courses.filter(c => c.status === CourseStatus.COMPLETED),
    inProgress: currentPlan.courses.filter(c => c.status === CourseStatus.IN_PROGRESS),
    planned: currentPlan.courses.filter(c => c.status === CourseStatus.PLANNED),
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>{currentPlan.name}</Title>
          <Paragraph>{currentPlan.description}</Paragraph>
          <Text>Total Credits Required: {currentPlan.totalCreditsRequired}</Text>
        </Card.Content>
        <Card.Actions>
          <Button onPress={() => (navigation as any).navigate('EditPlan', { planId: currentPlan.id })}>Edit Plan</Button>
          <Button onPress={() => (navigation as any).navigate('GraphView', { planId: currentPlan.id })}>View Graph</Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Completed Courses ({groupedCourses.completed.length})</Title>
          {groupedCourses.completed.map(course => (
            <List.Item
              key={course.id}
              title={`${course.code} - ${course.name}`}
              description={`${course.credits} credits | Grade: ${course.grade || 'N/A'}`}
              left={(props) => <List.Icon {...props} icon="check-circle" />}
            />
          ))}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>In Progress ({groupedCourses.inProgress.length})</Title>
          {groupedCourses.inProgress.map(course => (
            <List.Item
              key={course.id}
              title={`${course.code} - ${course.name}`}
              description={`${course.credits} credits | ${course.semester || 'Current'}`}
              left={(props) => <List.Icon {...props} icon="clock" />}
            />
          ))}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Planned Courses ({groupedCourses.planned.length})</Title>
          {groupedCourses.planned.map(course => (
            <List.Item
              key={course.id}
              title={`${course.code} - ${course.name}`}
              description={`${course.credits} credits`}
              left={(props) => <List.Icon {...props} icon="calendar" />}
            />
          ))}
        </Card.Content>
      </Card>

      <Button 
        mode="contained" 
        style={styles.addButton}
        icon="plus"
        onPress={() => (navigation as any).navigate('EditCourse', { 
          planId: currentPlan.id, 
          mode: 'create' 
        })}
      >
        Add Course
      </Button>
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
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
  },
  addButton: {
    margin: 16,
  },
});
