/**
 * @fileoverview Reusable loading spinner component for async operations.
 * 
 * Provides a consistent loading indicator that can be used throughout the app
 * for various async operations. Supports both inline and overlay modes with
 * customizable messaging and sizing.
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';

/**
 * Props interface for the LoadingSpinner component.
 */
interface LoadingSpinnerProps {
  /** Optional message to display below the spinner */
  message?: string;
  
  /** Size of the activity indicator */
  size?: 'small' | 'large';
  
  /** Whether to display as an overlay covering the screen */
  overlay?: boolean;
}

/**
 * Loading spinner component for displaying async operation progress.
 * 
 * A flexible loading indicator that can be used for various loading states
 * throughout the application. Supports both inline usage within components
 * and overlay usage that covers the entire screen.
 * 
 * Features:
 * - Customizable message text
 * - Small or large size options
 * - Overlay mode for full-screen loading
 * - Consistent Material Design styling
 * - Accessibility-friendly implementation
 * 
 * @param message - Text to display below the spinner (default: "Loading...")
 * @param size - Size of the spinner, 'small' or 'large' (default: 'large')
 * @param overlay - Whether to display as overlay (default: false)
 * 
 * @example
 * ```tsx
 * // Basic usage
 * <LoadingSpinner message="Loading courses..." />
 * 
 * // Overlay mode
 * <LoadingSpinner message="Saving..." overlay={true} />
 * 
 * // Small spinner
 * <LoadingSpinner size="small" />
 * ```
 */
export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = 'Loading...',
  size = 'large',
  overlay = false,
}) => {
  const containerStyle = overlay ? [styles.container, styles.overlay] : styles.container;

  return (
    <View style={containerStyle}>
      <ActivityIndicator size={size} />
      {message && (
        <Text variant="bodyMedium" style={styles.message}>
          {message}
        </Text>
      )}
    </View>
  );
};

/**
 * Styles for the LoadingSpinner component.
 * 
 * Provides both normal and overlay styling modes with proper spacing
 * and positioning for different use cases.
 */
const styles = StyleSheet.create({
  /** Base container styles for centering content */
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  
  /** Overlay-specific styles for full-screen coverage */
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    zIndex: 1000,
  },
  
  /** Message text styling with proper spacing */
  message: {
    marginTop: 16,
    textAlign: 'center',
  },
});
