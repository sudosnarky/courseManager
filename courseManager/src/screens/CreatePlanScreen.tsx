import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Platform, Alert } from 'react-native';
import { TextInput, Button, Card, Title, HelperText } from 'react-native-paper';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { DegreePlan, CourseCategory, CreditRequirement, Course, CourseStatus, Prerequisite, PrerequisiteType } from '../models/types';
import * as DocumentPicker from 'expo-document-picker';
import * as XLSX from 'xlsx';

const validationSchema = Yup.object().shape({
  name: Yup.string()
    .required('Plan name is required')
    .min(2, 'Name must be at least 2 characters'),
  description: Yup.string(),
  totalCreditsRequired: Yup.number()
    .required('Total credits is required')
    .min(1, 'Must be at least 1 credit')
    .max(300, 'Must be less than 300 credits'),
});

const defaultCreditRequirements = [
  { category: CourseCategory.CORE, credits: 60 },
  { category: CourseCategory.ELECTIVE, credits: 30 },
  { category: CourseCategory.GENERAL_EDUCATION, credits: 30 },
];

export default function CreatePlanScreen() {
  const navigation = useNavigation();
  const { createDegreePlan, addCourse, addPrerequisite } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = async (values: any) => {
    try {
      setIsSubmitting(true);
      
      const planId = `plan_${Date.now()}`;
      const now = new Date();
      
      const newPlan: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'> = {
        id: planId,
        name: values.name,
        description: values.description,
        totalCreditsRequired: values.totalCreditsRequired,
        createdAt: now,
        updatedAt: now,
      };

      await createDegreePlan(newPlan);
      
      // Navigate back
      navigation.goBack();
    } catch (error) {
      console.error('Failed to create degree plan:', error);
      Alert.alert('Error', 'Failed to create degree plan. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadExcel = async () => {
    try {
      setIsUploading(true);
      
      // Pick Excel file
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const file = result.assets[0];
      if (!file) {
        Alert.alert('Error', 'No file selected');
        return;
      }
      
      // Read file content
      let fileData: string;
      if (Platform.OS === 'web') {
        // For web, read as text and convert
        const response = await fetch(file.uri);
        const arrayBuffer = await response.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        fileData = String.fromCharCode.apply(null, Array.from(uint8Array));
      } else {
        // For native, read file differently - simplified approach
        Alert.alert('Upload Feature', 'Excel upload is currently supported on web only. Please use the manual course entry method.');
        return;
      }

      // Parse Excel file
      const workbook = XLSX.read(fileData, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        Alert.alert('Error', 'No worksheets found in the Excel file.');
        return;
      }
      
      const worksheet = workbook.Sheets[sheetName];
      if (!worksheet) {
        Alert.alert('Error', 'Could not read the worksheet from the Excel file.');
        return;
      }
      
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        Alert.alert('Error', 'The Excel file appears to be empty or incorrectly formatted.');
        return;
      }

      // Process and create degree plan
      await processExcelData(jsonData, sheetName);
      
    } catch (error) {
      console.error('Failed to upload Excel:', error);
      Alert.alert('Error', 'Failed to process the Excel file. Please check the format and try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const processExcelData = async (data: any[], sheetName: string) => {
    try {
      // Input validation and sanitization
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Invalid data format');
      }

      // Limit the number of courses to prevent excessive processing
      const MAX_COURSES = 500;
      if (data.length > MAX_COURSES) {
        Alert.alert('Warning', `File contains ${data.length} rows. Only the first ${MAX_COURSES} will be processed.`);
        data = data.slice(0, MAX_COURSES);
      }

      // Create plan first
      const planId = `plan_${Date.now()}`;
      const now = new Date();
      
      // Sanitize sheet name
      const sanitizeString = (str: string): string => {
        if (typeof str !== 'string') return '';
        return str.replace(/[<>\"'&]/g, '').trim().substring(0, 100);
      };
      
      // Use Excel sheet name as the degree plan name, with fallback
      const planName = sanitizeString(sheetName) || `Imported Plan - ${new Date().toLocaleDateString()}`;
      
      const newPlan: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'> = {
        id: planId,
        name: planName,
        description: `Plan created from Excel import (Sheet: ${sanitizeString(sheetName)})`,
        totalCreditsRequired: data.reduce((total, row) => {
          const credits = parseInt(String(row.credits || row.Credits || '0')) || 0;
          return total + Math.max(0, Math.min(credits, 50)); // Limit credits per course
        }, 0),
        createdAt: now,
        updatedAt: now,
      };

      await createDegreePlan(newPlan);

      // Process courses and prerequisites
      const courseMap = new Map<string, Course>();
      const prerequisiteRelations: { courseCode: string; prerequisiteCode: string }[] = [];

      // First pass: create all courses
      for (const row of data) {
        // Sanitize and validate input data
        const courseCode = sanitizeString(String(row['course name'] || row['Course Name'] || row.courseName || ''));
        const description = sanitizeString(String(row.description || row.Description || ''));
        const credits = Math.max(0, Math.min(parseInt(String(row.credits || row.Credits || '0')) || 0, 50));
        const category = mapCategory(String(row.category || row.Category || 'elective'));
        const subject = sanitizeString(String(row.subject || row.Subject || ''));
        const prerequisites = sanitizeString(String(row.prerequisites || row.Prerequisites || row.prereqs || ''));

        // Skip invalid courses
        if (!courseCode || courseCode.length < 2 || courseCode.length > 50) continue;

        const course: Course = {
          id: `course_${Date.now()}_${Math.random()}`,
          code: courseCode,
          name: description || courseCode,
          credits,
          description: description,
          category,
          subject: subject,
          status: CourseStatus.PLANNED,
          isCustom: true,
          createdAt: now,
          updatedAt: now,
        };

        courseMap.set(courseCode.toLowerCase(), course);
        await addCourse(planId, course);

        // Parse prerequisites with validation
        if (prerequisites) {
          const prereqCodes = prerequisites.split(',')
            .map((p: string) => sanitizeString(p))
            .filter((p: string) => p.length >= 2 && p.length <= 50);
          prereqCodes.forEach((prereqCode: string) => {
            prerequisiteRelations.push({
              courseCode: courseCode,
              prerequisiteCode: prereqCode
            });
          });
        }
      }

      // Second pass: create prerequisite relationships
      for (const relation of prerequisiteRelations) {
        const course = courseMap.get(relation.courseCode.toLowerCase());
        const prerequisiteCourse = courseMap.get(relation.prerequisiteCode.toLowerCase());

        if (course && prerequisiteCourse) {
          const prerequisite: Prerequisite = {
            id: `prereq_${Date.now()}_${Math.random()}`,
            courseId: course.id,
            prerequisiteCourseId: prerequisiteCourse.id,
            type: PrerequisiteType.REQUIRED
          };
          await addPrerequisite(planId, prerequisite);
        }
      }

      Alert.alert(
        'Success!', 
        `Successfully created degree plan "${planName}" with ${courseMap.size} courses and ${prerequisiteRelations.length} prerequisite relationships.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack()
          }
        ]
      );

    } catch (error) {
      console.error('Failed to process Excel data:', error);
      throw error;
    }
  };

  const mapCategory = (categoryStr: string): CourseCategory => {
    const category = categoryStr.toLowerCase().trim();
    switch (category) {
      case 'core':
        return CourseCategory.CORE;
      case 'elective':
        return CourseCategory.ELECTIVE;
      case 'general education':
      case 'general_education':
      case 'gen ed':
        return CourseCategory.GENERAL_EDUCATION;
      case 'lab':
        return CourseCategory.LAB;
      case 'major elective':
      case 'major_elective':
        return CourseCategory.MAJOR_ELECTIVE;
      case 'minor':
        return CourseCategory.MINOR;
      default:
        return CourseCategory.ELECTIVE;
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Create New Degree Plan</Title>
          
          <Formik
            initialValues={{
              name: '',
              description: '',
              totalCreditsRequired: 120,
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldValue }) => (
              <View>
                <TextInput
                  label="Plan Name *"
                  value={values.name}
                  onChangeText={handleChange('name')}
                  onBlur={handleBlur('name')}
                  error={touched.name && !!errors.name}
                  style={styles.input}
                  placeholder="e.g., Computer Science Major"
                />
                <HelperText type="error" visible={touched.name && !!errors.name}>
                  {errors.name}
                </HelperText>

                <TextInput
                  label="Description"
                  value={values.description}
                  onChangeText={handleChange('description')}
                  onBlur={handleBlur('description')}
                  multiline
                  numberOfLines={3}
                  style={styles.input}
                  placeholder="Optional description of your degree plan"
                />

                <TextInput
                  label="Total Credits Required *"
                  value={values.totalCreditsRequired.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text) || 0;
                    setFieldValue('totalCreditsRequired', num);
                  }}
                  onBlur={handleBlur('totalCreditsRequired')}
                  error={touched.totalCreditsRequired && !!errors.totalCreditsRequired}
                  keyboardType="numeric"
                  style={styles.input}
                />
                <HelperText type="error" visible={touched.totalCreditsRequired && !!errors.totalCreditsRequired}>
                  {errors.totalCreditsRequired}
                </HelperText>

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
                    Create Plan
                  </Button>
                </View>
              </View>
            )}
          </Formik>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Quick Setup Templates</Title>
          <Button
            mode="outlined"
            style={styles.templateButton}
            onPress={() => {
              // Template functionality temporarily disabled - would apply CS degree template with common courses
              Alert.alert('Template Feature', 'Quick templates are coming soon! For now, please use manual entry or Excel upload.');
            }}
          >
            Computer Science (120 credits)
          </Button>
          
          <Button
            mode="outlined"
            style={styles.templateButton}
            onPress={() => {
              // Template functionality temporarily disabled - would apply Business degree template with common courses
              Alert.alert('Template Feature', 'Quick templates are coming soon! For now, please use manual entry or Excel upload.');
            }}
          >
            Business Administration (120 credits)
          </Button>
          
          <Button
            mode="outlined"
            style={styles.templateButton}
            onPress={() => {
              // Template functionality temporarily disabled - would apply Engineering degree template with common courses
              Alert.alert('Template Feature', 'Quick templates are coming soon! For now, please use manual entry or Excel upload.');
            }}
          >
            Engineering (128 credits)
          </Button>

          <Button
            mode="contained"
            style={[styles.templateButton, styles.uploadButton]}
            onPress={handleUploadExcel}
            loading={isUploading}
            disabled={isUploading}
            icon="upload"
          >
            Upload Plan from Excel
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Excel Upload Format</Title>
          <HelperText type="info">
            Your Excel file should have these columns:{'\n'}
            • <strong>Course Name</strong> (e.g., CS101){'\n'}
            • <strong>Description</strong> (e.g., Intro to Computer Science){'\n'}
            • <strong>Credits</strong> (e.g., 3){'\n'}
            • <strong>Prerequisites</strong> (e.g., MATH101,PHYS101){'\n'}
            • <strong>Category</strong> (core, elective, general education, lab){'\n'}
            • <strong>Subject</strong> (e.g., Computer Science, Mathematics){'\n\n'}
            <strong>Note:</strong> The Excel sheet name will be used as your degree plan name.
          </HelperText>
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
  input: {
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
  templateButton: {
    marginVertical: 4,
  },
  uploadButton: {
    marginTop: 12,
    backgroundColor: '#6200ea',
  },
});
