import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Searchbar, List, FAB, Card, Title } from 'react-native-paper';
import { CourseCategory, CourseStatus } from '../models/types';

// Sample course library data
const sampleCourses = [
  { id: '1', code: 'CS101', name: 'Introduction to Computer Science', credits: 3, category: CourseCategory.CORE },
  { id: '2', code: 'CS102', name: 'Data Structures', credits: 3, category: CourseCategory.CORE },
  { id: '3', code: 'CS201', name: 'Algorithms', credits: 3, category: CourseCategory.CORE },
  { id: '4', code: 'CS301', name: 'Database Systems', credits: 3, category: CourseCategory.ELECTIVE },
  { id: '5', code: 'MATH101', name: 'Calculus I', credits: 4, category: CourseCategory.GENERAL_EDUCATION },
  { id: '6', code: 'PHYS101', name: 'Physics I', credits: 4, category: CourseCategory.GENERAL_EDUCATION },
  { id: '7', code: 'ENG101', name: 'English Composition', credits: 3, category: CourseCategory.GENERAL_EDUCATION },
];

export default function CourseLibraryScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CourseCategory | 'all'>('all');

  const filteredCourses = sampleCourses.filter(course => {
    const matchesSearch = course.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         course.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    { key: 'all', title: 'All Courses' },
    { key: CourseCategory.CORE, title: 'Core' },
    { key: CourseCategory.ELECTIVE, title: 'Electives' },
    { key: CourseCategory.GENERAL_EDUCATION, title: 'General Education' },
    { key: CourseCategory.LAB, title: 'Lab' },
  ];

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search courses..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchbar}
      />

      <Card style={styles.categoryCard}>
        <Card.Content>
          <Title>Categories</Title>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map(category => (
              <List.Item
                key={category.key}
                title={category.title}
                onPress={() => setSelectedCategory(category.key as any)}
                style={[
                  styles.categoryItem,
                  selectedCategory === category.key && styles.selectedCategory
                ]}
              />
            ))}
          </ScrollView>
        </Card.Content>
      </Card>

      <ScrollView style={styles.courseList}>
        {filteredCourses.map(course => (
          <List.Item
            key={course.id}
            title={`${course.code} - ${course.name}`}
            description={`${course.credits} credits | ${course.category.replace('_', ' ')}`}
            left={(props) => <List.Icon {...props} icon="book" />}
            right={(props) => <List.Icon {...props} icon="plus" />}
            onPress={() => {
              // Course library add feature temporarily disabled
              Alert.alert('Feature Coming Soon', 'Adding courses from the library will be available in a future update.');
            }}
            style={styles.courseItem}
          />
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => {
          // Custom course creation feature temporarily disabled
          Alert.alert('Feature Coming Soon', 'Custom course creation will be available in a future update.');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchbar: {
    margin: 16,
  },
  categoryCard: {
    margin: 16,
    marginTop: 0,
  },
  categoryItem: {
    backgroundColor: '#e0e0e0',
    marginRight: 8,
    borderRadius: 8,
  },
  selectedCategory: {
    backgroundColor: '#2196f3',
  },
  courseList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  courseItem: {
    backgroundColor: 'white',
    marginBottom: 8,
    borderRadius: 8,
    elevation: 2,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});
