import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Card, Title, HelperText } from 'react-native-paper';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { DegreePlan } from '../models/types';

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

export default function EditPlanScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { updateDegreePlan, state } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get the planId from route params
  const { planId } = route.params as { planId: string };
  
  // Find the current plan
  const currentPlan = state.degreePlans.find((plan: DegreePlan) => plan.id === planId);

  if (!currentPlan) {
    return (
      <View style={styles.centered}>
        <Title>Plan not found</Title>
        <Button onPress={() => navigation.goBack()}>Go Back</Button>
      </View>
    );
  }

  const handleSubmit = async (values: any) => {
    try {
      setIsSubmitting(true);
      
      const updates: Partial<DegreePlan> = {
        name: values.name,
        description: values.description,
        totalCreditsRequired: values.totalCreditsRequired,
        updatedAt: new Date(),
      };

      await updateDegreePlan(planId, updates);
      
      // Navigate back
      navigation.goBack();
    } catch (error) {
      console.error('Failed to update degree plan:', error);
      Alert.alert('Error', 'Failed to update degree plan. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Edit Degree Plan</Title>
          
          <Formik
            initialValues={{
              name: currentPlan.name,
              description: currentPlan.description || '',
              totalCreditsRequired: currentPlan.totalCreditsRequired,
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
                  onChangeText={(text) => setFieldValue('totalCreditsRequired', parseInt(text) || 0)}
                  onBlur={handleBlur('totalCreditsRequired')}
                  error={touched.totalCreditsRequired && !!errors.totalCreditsRequired}
                  keyboardType="numeric"
                  style={styles.input}
                  placeholder="120"
                />
                <HelperText type="error" visible={touched.totalCreditsRequired && !!errors.totalCreditsRequired}>
                  {errors.totalCreditsRequired}
                </HelperText>

                <View style={styles.buttonContainer}>
                  <Button
                    mode="outlined"
                    onPress={() => navigation.goBack()}
                    style={[styles.button, styles.cancelButton]}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  
                  <Button
                    mode="contained"
                    onPress={() => handleSubmit()}
                    style={[styles.button, styles.saveButton]}
                    loading={isSubmitting}
                    disabled={isSubmitting}
                  >
                    Save Changes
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
    backgroundColor: '#f5f5f5',
    padding: 16,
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
  title: {
    textAlign: 'center',
    marginBottom: 24,
    fontSize: 24,
    fontWeight: 'bold',
  },
  input: {
    marginBottom: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 32,
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
  cancelButton: {
    marginRight: 8,
  },
  saveButton: {
    marginLeft: 8,
  },
});
