/**
 * @fileoverview Main navigation configuration for the Course Management App.
 * 
 * Implements a nested navigation structure with stack and tab navigators.
 * Handles both authenticated and onboarding flows with proper type safety
 * and theming integration.
 * 
 * Navigation Structure:
 * - Root Stack Navigator (handles onboarding/main flow)
 *   - Main Tab Navigator (bottom tabs for primary features)
 *     - Home, Degree Plan, Progress, Course Library, Settings
 *   - Modal Screens (full-screen overlays)
 *     - Create Plan, Edit Plan, Edit Course, Graph View
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';

// Screen imports
import HomeScreen from '../screens/HomeScreen';
import DegreePlanScreen from '../screens/DegreePlanScreen';
import CourseLibraryScreen from '../screens/CourseLibraryScreen';
import ProgressScreen from '../screens/ProgressScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CreatePlanScreen from '../screens/CreatePlanScreen';
import EditPlanScreen from '../screens/EditPlanScreen';
import EditCourseScreen from '../screens/EditCourseScreen';
import GraphViewScreen from '../screens/GraphViewScreen';
import OnboardingScreen from '../screens/OnboardingScreen';

import { useApp } from '../context/AppContext';

/**
 * Type definitions for the root stack navigator.
 * 
 * Defines all possible screens and their required/optional parameters.
 * Used for type-safe navigation throughout the app.
 */
export type RootStackParamList = {
  /** Main tab navigator (no params) */
  Main: undefined;
  
  /** Onboarding flow for first-time users */
  Onboarding: undefined;
  
  /** Create new degree plan screen */
  CreatePlan: undefined;
  
  /** Edit existing degree plan */
  EditPlan: { planId: string };
  
  /** Create or edit a course */
  EditCourse: { 
    planId: string; 
    courseId?: string; 
    mode: 'create' | 'edit';
  };
  
  /** Interactive prerequisite graph view */
  GraphView: { planId: string };
};

/**
 * Type definitions for the tab navigator.
 * 
 * Defines the main app sections accessible via bottom tabs.
 */
export type TabParamList = {
  /** Home dashboard with overview */
  Home: undefined;
  
  /** Degree plan management */
  DegreePlan: undefined;
  
  /** Academic progress tracking */
  Progress: undefined;
  
  /** Course library and search */
  CourseLibrary: undefined;
  
  /** App settings and preferences */
  Settings: undefined;
};

// Navigator instances
const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

/**
 * Maps tab route names to appropriate Ionicons.
 * 
 * Returns different icons based on whether the tab is currently focused,
 * following Material Design guidelines for visual hierarchy.
 * 
 * @param routeName - Name of the tab route
 * @param focused - Whether the tab is currently active
 * @returns Icon name string for Ionicons component
 */
const getTabIcon = (routeName: keyof TabParamList, focused: boolean) => {
  const iconMap = {
    Home: focused ? 'home' : 'home-outline',
    DegreePlan: focused ? 'school' : 'school-outline',
    Progress: focused ? 'analytics' : 'analytics-outline',
    CourseLibrary: focused ? 'library' : 'library-outline',
    Settings: focused ? 'settings' : 'settings-outline',
  };
  return iconMap[routeName] as keyof typeof Ionicons.glyphMap;
};

/**
 * Bottom tab navigator component for main app sections.
 * 
 * Provides the primary navigation interface with five main tabs.
 * Each tab contains a different aspect of degree planning and management.
 * Styling automatically adapts to light/dark theme settings.
 * 
 * Features:
 * - Material Design 3 theming
 * - Dynamic icon states (filled/outlined)
 * - Responsive to theme changes
 * - Accessible navigation labels
 * - Proper header styling
 * 
 * @returns Tab navigator with all main screens configured
 */
function TabNavigator() {
  const theme = useTheme();
  const { state } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const iconName = getTabIcon(route.name as keyof TabParamList, focused);
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
        },
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.onSurface,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen 
        name="DegreePlan" 
        component={DegreePlanScreen}
        options={{ 
          title: 'Degree Plan',
          tabBarBadge: state.currentPlanId ? undefined : '!',
        }}
      />
      <Tab.Screen 
        name="Progress" 
        component={ProgressScreen}
        options={{ title: 'Progress' }}
      />
      <Tab.Screen 
        name="CourseLibrary" 
        component={CourseLibraryScreen}
        options={{ title: 'Courses' }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

// Main Navigator
export default function AppNavigator() {
  const { state } = useApp();
  const theme = useTheme();

  // Show onboarding for first-time users
  const shouldShowOnboarding = !state.isDatabaseInitialized || state.settings.isFirstTime;

  return (
    <NavigationContainer
      theme={{
        dark: theme.dark,
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.onSurface,
          border: theme.colors.outline,
          notification: theme.colors.error,
        },
        fonts: {
          regular: {
            fontFamily: 'System',
            fontWeight: 'normal',
          },
          medium: {
            fontFamily: 'System',
            fontWeight: '500',
          },
          bold: {
            fontFamily: 'System',
            fontWeight: 'bold',
          },
          heavy: {
            fontFamily: 'System',
            fontWeight: '900',
          },
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.colors.surface,
          },
          headerTintColor: theme.colors.onSurface,
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {shouldShowOnboarding ? (
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Main"
              component={TabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="CreatePlan"
              component={CreatePlanScreen}
              options={{
                title: 'Create Degree Plan',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="EditPlan"
              component={EditPlanScreen}
              options={{
                title: 'Edit Degree Plan',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="EditCourse"
              component={EditCourseScreen}
              options={({ route }) => ({
                title: route.params.mode === 'create' ? 'Add Course' : 'Edit Course',
                presentation: 'modal',
              })}
            />
            <Stack.Screen
              name="GraphView"
              component={GraphViewScreen}
              options={{
                title: 'Prerequisite Graph',
                presentation: 'fullScreenModal',
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
