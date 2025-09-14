/**
 * @fileoverview React Error Boundary component for graceful error handling.
 * 
 * Provides application-level error handling that catches JavaScript errors
 * anywhere in the component tree and displays a fallback UI instead of
 * crashing the entire application.
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button, Card } from 'react-native-paper';

/**
 * Props interface for the ErrorBoundary component.
 */
interface Props {
  /** Child components to monitor for errors */
  children: React.ReactNode;
}

/**
 * State interface for error tracking.
 */
interface State {
  /** Whether an error has been caught */
  hasError: boolean;
  
  /** The error object if one was caught */
  error?: Error;
  
  /** Additional error information from React */
  errorInfo?: React.ErrorInfo;
}

/**
 * Error Boundary component that catches and handles React errors gracefully.
 * 
 * This class component implements React's error boundary pattern to prevent
 * JavaScript errors from crashing the entire application. Instead, it displays
 * a user-friendly error message with recovery options.
 * 
 * Features:
 * - Catches errors in any child component
 * - Displays user-friendly error UI
 * - Provides "Try Again" recovery option
 * - Logs detailed error information in development
 * - Maintains app stability during errors
 * 
 * @example
 * ```tsx
 * <ErrorBoundary>
 *   <MyComponent />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends React.Component<Props, State> {
  /**
   * Initializes the error boundary with no error state.
   * 
   * @param props - Component props containing children to monitor
   */
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  /**
   * Static method called when an error is thrown during rendering.
   * 
   * Updates the component state to indicate an error has occurred,
   * which triggers the error UI to be displayed.
   * 
   * @param error - The error that was thrown
   * @returns New state indicating error status
   */
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Lifecycle method called after an error has been caught.
   * 
   * Logs error details in development and updates state with full error context.
   * In production, this could be used to send error reports to a logging service.
   * 
   * @param error - The error that was thrown
   * @param errorInfo - Additional context about where the error occurred
   */
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console in development
    if (__DEV__) {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
    
    // In production, you might want to log to an error reporting service
    this.setState({
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Card style={styles.errorCard}>
            <Card.Content>
              <Text variant="headlineMedium" style={styles.title}>
                Oops! Something went wrong
              </Text>
              <Text variant="bodyMedium" style={styles.message}>
                We encountered an unexpected error. Please try restarting the app.
              </Text>
              {__DEV__ && this.state.error && (
                <Text variant="bodySmall" style={styles.errorDetails}>
                  {this.state.error.toString()}
                </Text>
              )}
            </Card.Content>
            <Card.Actions>
              <Button
                mode="contained"
                onPress={() => this.setState({ hasError: false, error: undefined, errorInfo: undefined })}
              >
                Try Again
              </Button>
            </Card.Actions>
          </Card>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  errorCard: {
    maxWidth: 400,
    width: '100%',
  },
  title: {
    marginBottom: 16,
    textAlign: 'center',
  },
  message: {
    marginBottom: 16,
    textAlign: 'center',
  },
  errorDetails: {
    marginTop: 8,
    fontFamily: 'monospace',
    backgroundColor: '#f5f5f5',
    padding: 8,
    borderRadius: 4,
  },
});
