import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Card, Title, HelperText, Chip, Menu } from 'react-native-paper';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { Course, CourseCategory, CourseStatus } from '../models/types';

const validationSchema = Yup.object().shape({
  code: Yup.string()
    .required('Course code is required')
    .min(2, 'Code must be at least 2 characters'),
  name: Yup.string()
    .required('Course name is required')
    .min(2, 'Name must be at least 2 characters'),
  credits: Yup.number()
    .required('Credits is required')
    .min(1, 'Must be at least 1 credit')
    .max(12, 'Must be less than 12 credits'),
});

const categories = [
  { key: CourseCategory.CORE, label: 'Core' },
  { key: CourseCategory.ELECTIVE, label: 'Elective' },
  { key: CourseCategory.GENERAL_EDUCATION, label: 'General Education' },
  { key: CourseCategory.LAB, label: 'Lab' },
  { key: CourseCategory.MAJOR_ELECTIVE, label: 'Major Elective' },
  { key: CourseCategory.MINOR, label: 'Minor' },
  { key: CourseCategory.TRANSFERRED, label: 'Transferred' },
];

const commonSubjects = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'History',
  'Economics',
  'Psychology',
  'Philosophy',
  'Art',
  'Music',
  'Engineering',
  'Business',
  'Accounting',
  'Statistics',
  'Political Science',
  'Sociology',
  'Anthropology',
  'Foreign Language',
];

const statuses = [
  { key: CourseStatus.PLANNED, label: 'Planned' },
  { key: CourseStatus.IN_PROGRESS, label: 'In Progress' },
  { key: CourseStatus.COMPLETED, label: 'Completed' },
];

export default function EditCourseScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { addCourse, updateCourse, getCurrentPlan } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subjectMenuVisible, setSubjectMenuVisible] = useState(false);

  const { planId, courseId, mode } = route.params as {
    planId: string;
    courseId?: string;
    mode: 'create' | 'edit';
  };

  const currentPlan = getCurrentPlan();
  const existingCourse = courseId 
    ? currentPlan?.courses.find(c => c.id === courseId)
    : null;

  const initialValues = existingCourse ? {
    code: existingCourse.code,
    name: existingCourse.name,
    credits: existingCourse.credits,
    description: existingCourse.description || '',
    category: existingCourse.category,
    subject: existingCourse.subject || '',
    status: existingCourse.status,
    semester: existingCourse.semester || '',
    grade: existingCourse.grade || '',
  } : {
    code: '',
    name: '',
    credits: 3,
    description: '',
    category: CourseCategory.CORE,
    subject: '',
    status: CourseStatus.PLANNED,
    semester: '',
    grade: '',
  };

  const handleSubmit = async (values: any) => {
    try {
      setIsSubmitting(true);
      
      const now = new Date();
      
      if (mode === 'create') {
        const newCourse: Course = {
          id: `course_${Date.now()}`,
          code: values.code,
          name: values.name,
          credits: values.credits,
          description: values.description,
          category: values.category,
          subject: values.subject,
          status: values.status,
          semester: values.semester || undefined,
          grade: values.grade || undefined,
          isCustom: true,
          createdAt: now,
          updatedAt: now,
        };
        
        await addCourse(planId, newCourse);
      } else if (courseId) {
        await updateCourse(planId, courseId, {
          code: values.code,
          name: values.name,
          credits: values.credits,
          description: values.description,
          category: values.category,
          subject: values.subject,
          status: values.status,
          semester: values.semester || undefined,
          grade: values.grade || undefined,
          updatedAt: now,
        });
      }
      
      navigation.goBack();
    } catch (error) {
      console.error('Failed to save course:', error);
      Alert.alert('Error', 'Failed to save course. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>
            {mode === 'create' ? 'Add New Course' : 'Edit Course'}
          </Title>
          
          <Formik
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldValue }) => (
              <View>
                <TextInput
                  label="Course Code *"
                  value={values.code}
                  onChangeText={handleChange('code')}
                  onBlur={handleBlur('code')}
                  error={touched.code && !!errors.code}
                  style={styles.input}
                  placeholder="e.g., CS101"
                />
                <HelperText type="error" visible={touched.code && !!errors.code}>
                  {errors.code}
                </HelperText>

                <TextInput
                  label="Course Name *"
                  value={values.name}
                  onChangeText={handleChange('name')}
                  onBlur={handleBlur('name')}
                  error={touched.name && !!errors.name}
                  style={styles.input}
                  placeholder="e.g., Introduction to Computer Science"
                />
                <HelperText type="error" visible={touched.name && !!errors.name}>
                  {errors.name}
                </HelperText>

                <TextInput
                  label="Credits *"
                  value={values.credits.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text) || 0;
                    setFieldValue('credits', num);
                  }}
                  onBlur={handleBlur('credits')}
                  error={touched.credits && !!errors.credits}
                  keyboardType="numeric"
                  style={styles.input}
                />
                <HelperText type="error" visible={touched.credits && !!errors.credits}>
                  {errors.credits}
                </HelperText>

                <TextInput
                  label="Description"
                  value={values.description}
                  onChangeText={handleChange('description')}
                  multiline
                  numberOfLines={3}
                  style={styles.input}
                  placeholder="Course description (optional)"
                />

                {/* Subject Selection */}
                <Menu
                  visible={subjectMenuVisible}
                  onDismiss={() => setSubjectMenuVisible(false)}
                  anchor={
                    <TextInput
                      label="Subject"
                      value={values.subject}
                      onChangeText={handleChange('subject')}
                      style={styles.input}
                      placeholder="Select or type subject"
                      onFocus={() => setSubjectMenuVisible(true)}
                      right={<TextInput.Icon icon="chevron-down" />}
                    />
                  }
                >
                  {commonSubjects.map(subject => (
                    <Menu.Item
                      key={subject}
                      onPress={() => {
                        setFieldValue('subject', subject);
                        setSubjectMenuVisible(false);
                      }}
                      title={subject}
                    />
                  ))}
                </Menu>

                {/* Category Selection */}
                <Title style={styles.sectionTitle}>Category</Title>
                <View style={styles.chipContainer}>
                  {categories.map(category => (
                    <Chip
                      key={category.key}
                      selected={values.category === category.key}
                      onPress={() => setFieldValue('category', category.key)}
                      style={styles.chip}
                    >
                      {category.label}
                    </Chip>
                  ))}
                </View>

                {/* Status Selection */}
                <Title style={styles.sectionTitle}>Status</Title>
                <View style={styles.chipContainer}>
                  {statuses.map(status => (
                    <Chip
                      key={status.key}
                      selected={values.status === status.key}
                      onPress={() => setFieldValue('status', status.key)}
                      style={styles.chip}
                    >
                      {status.label}
                    </Chip>
                  ))}
                </View>

                <TextInput
                  label="Semester"
                  value={values.semester}
                  onChangeText={handleChange('semester')}
                  style={styles.input}
                  placeholder="e.g., Fall 2023"
                />

                {values.status === CourseStatus.COMPLETED && (
                  <TextInput
                    label="Grade"
                    value={values.grade}
                    onChangeText={handleChange('grade')}
                    style={styles.input}
                    placeholder="e.g., A, B+, C"
                  />
                )}

                <View style={styles.buttonContainer}>
                  <Button
                    mode="outlined"
                    onPress={() => navigation.goBack()}
                    style={styles.button}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  
                  <Button
                    mode="contained"
                    onPress={() => handleSubmit()}
                    style={styles.button}
                    loading={isSubmitting}
                    disabled={isSubmitting}
                  >
                    {mode === 'create' ? 'Add Course' : 'Save Changes'}
                  </Button>
                </View>
              </View>
            )}
          </Formik>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  card: {
    marginBottom: 16,
  },
  title: {
    marginBottom: 16,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
});
