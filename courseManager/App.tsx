/**
 * @fileoverview Main application entry point and theme configuration.
 * 
 * Sets up the root component structure with error boundaries, theme providers,
 * safe area handling, and global state management. Implements Material Design 3
 * theming with light/dark mode support.
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider as PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { AppProvider, useApp } from './src/context/AppContext';
import AppNavigator from './src/navigation/AppNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';

/**
 * Custom light theme configuration extending Material Design 3.
 * 
 * Provides brand-specific colors while maintaining accessibility
 * and consistency with Material Design principles.
 */
const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#2196F3',      // Blue primary color
    secondary: '#03DAC6',    // Teal secondary color  
    surface: '#FFFFFF',      // White surfaces
    background: '#F5F5F5',   // Light gray background
    error: '#B00020',        // Red for errors
  },
};

/**
 * Custom dark theme configuration extending Material Design 3.
 * 
 * Provides consistent dark mode experience with proper contrast
 * ratios for accessibility compliance.
 */
const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#2196F3',      // Blue primary (same as light)
    secondary: '#03DAC6',    // Teal secondary (same as light)
    surface: '#1E1E1E',      // Dark gray surfaces
    background: '#121212',   // Very dark background
    error: '#CF6679',        // Light red for dark mode
  },
};

/**
 * Inner app content component that accesses theme settings.
 * 
 * This component needs to be inside the AppProvider to access the settings
 * for theme selection. Handles the theme switching and status bar styling.
 */
function AppContent() {
  const { state } = useApp();
  const theme = state.settings.darkMode ? darkTheme : lightTheme;

  return (
    <PaperProvider theme={theme}>
      <StatusBar style={state.settings.darkMode ? 'light' : 'dark'} />
      <AppNavigator />
    </PaperProvider>
  );
}

/**
 * Root application component with error boundary and providers.
 * 
 * Sets up the complete provider hierarchy:
 * 1. ErrorBoundary - Catches and handles any React errors gracefully
 * 2. SafeAreaProvider - Handles device safe areas (notches, home indicators)
 * 3. AppProvider - Provides global state management
 * 4. AppContent - Handles theme and navigation
 * 
 * @returns The complete application component tree
 */
export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
