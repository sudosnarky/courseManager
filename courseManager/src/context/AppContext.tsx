/**
 * @fileoverview Global application state management using React Context and useReducer.
 * 
 * Provides centralized state management for the Course Management App, handling
 * degree plans, courses, prerequisites, settings, and UI state. Implements the
 * Context + Reducer pattern for predictable state updates and efficient re-renders.
 * 
 * Key Features:
 * - Centralized state management with useReducer
 * - Database integration with caching and offline support
 * - Network connectivity monitoring
 * - Error handling and loading states
 * - TypeScript support with strict typing
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { DegreePlan, Course, AppSettings, NotificationReminder, Prerequisite } from '../models/types';
import { DatabaseService } from '../services/DatabaseService';
import { ProgressTrackingService } from '../services/ProgressTrackingService';

/**
 * Application-wide state structure.
 * 
 * Contains all shared data and UI state needed across different screens
 * and components. Organized by data type and responsibility.
 */
interface AppState {
  // ========== Core Data ==========
  /** All user degree plans with associated courses and prerequisites */
  degreePlans: DegreePlan[];
  
  /** ID of the currently active degree plan */
  currentPlanId: string | null;
  
  /** Application configuration and user preferences */
  settings: AppSettings;
  
  /** User reminders and scheduled notifications */
  notifications: NotificationReminder[];
  
  // ========== UI State ==========
  /** Whether any async operation is in progress */
  isLoading: boolean;
  
  /** Whether the device is currently offline */
  isOffline: boolean;
  
  /** Current error message, null if no error */
  error: string | null;
  
  // ========== System State ==========
  /** Whether the database has been successfully initialized */
  isDatabaseInitialized: boolean;
}

/**
 * All possible state update actions.
 * 
 * Defines the complete set of operations that can modify the application state.
 * Each action is strongly typed to ensure data consistency and prevent errors.
 */
type AppAction =
  // ========== UI Actions ==========
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_OFFLINE'; payload: boolean }
  | { type: 'SET_DATABASE_INITIALIZED'; payload: boolean }
  
  // ========== Degree Plan Actions ==========
  | { type: 'SET_DEGREE_PLANS'; payload: DegreePlan[] }
  | { type: 'ADD_DEGREE_PLAN'; payload: DegreePlan }
  | { type: 'UPDATE_DEGREE_PLAN'; payload: { id: string; updates: Partial<DegreePlan> } }
  | { type: 'DELETE_DEGREE_PLAN'; payload: string }
  | { type: 'SET_CURRENT_PLAN'; payload: string | null }
  
  // ========== Course Actions ==========
  | { type: 'ADD_COURSE'; payload: { planId: string; course: Course } }
  | { type: 'UPDATE_COURSE'; payload: { planId: string; courseId: string; updates: Partial<Course> } }
  | { type: 'DELETE_COURSE'; payload: { planId: string; courseId: string } }
  
  // ========== Prerequisite Actions ==========
  | { type: 'ADD_PREREQUISITE'; payload: { planId: string; prerequisite: Prerequisite } }
  | { type: 'REMOVE_PREREQUISITE'; payload: { planId: string; prerequisiteId: string } }
  
  // ========== Settings & Notifications ==========
  | { type: 'SET_SETTINGS'; payload: AppSettings }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'SET_NOTIFICATIONS'; payload: NotificationReminder[] }
  | { type: 'ADD_NOTIFICATION'; payload: NotificationReminder }
  | { type: 'REMOVE_NOTIFICATION'; payload: string };

/**
 * Initial application state with sensible defaults.
 * 
 * Provides a clean starting point before data is loaded from storage.
 * All collections start empty and will be populated during initialization.
 */
const initialState: AppState = {
  degreePlans: [],
  currentPlanId: null,
  settings: {
    darkMode: false,
    notifications: true,
    autoBackup: true,
    isFirstTime: true,
  },
  notifications: [],
  isLoading: true,
  isOffline: false,
  error: null,
  isDatabaseInitialized: false,
};

/**
 * State reducer function implementing all application state transitions.
 * 
 * Handles all state updates in a predictable, immutable way following Redux patterns.
 * Each action type corresponds to a specific business operation and ensures
 * proper state consistency across the application.
 * 
 * @param state - Current application state
 * @param action - Action to perform with payload data
 * @returns New state with applied changes
 */
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    // ========== UI State Management ==========
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    case 'SET_OFFLINE':
      return { ...state, isOffline: action.payload };
    
    case 'SET_DATABASE_INITIALIZED':
      return { ...state, isDatabaseInitialized: action.payload };
    
    // ========== Degree Plan Management ==========
    case 'SET_DEGREE_PLANS':
      return { ...state, degreePlans: action.payload };
    
    case 'ADD_DEGREE_PLAN':
      return { 
        ...state, 
        degreePlans: [...state.degreePlans, action.payload] 
      };
    
    case 'UPDATE_DEGREE_PLAN':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.id
            ? { ...plan, ...action.payload.updates, updatedAt: new Date() }
            : plan
        ),
      };
    
    case 'DELETE_DEGREE_PLAN':
      return {
        ...state,
        degreePlans: state.degreePlans.filter(plan => plan.id !== action.payload),
        currentPlanId: state.currentPlanId === action.payload ? null : state.currentPlanId,
      };
    
    case 'SET_CURRENT_PLAN':
      return { ...state, currentPlanId: action.payload };
    
    case 'ADD_COURSE':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.planId
            ? { 
                ...plan, 
                courses: [...plan.courses, action.payload.course],
                updatedAt: new Date()
              }
            : plan
        ),
      };
    
    case 'UPDATE_COURSE':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.planId
            ? {
                ...plan,
                courses: plan.courses.map(course =>
                  course.id === action.payload.courseId
                    ? { ...course, ...action.payload.updates, updatedAt: new Date() }
                    : course
                ),
                updatedAt: new Date()
              }
            : plan
        ),
      };
    
    case 'DELETE_COURSE':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.planId
            ? {
                ...plan,
                courses: plan.courses.filter(course => course.id !== action.payload.courseId),
                updatedAt: new Date()
              }
            : plan
        ),
      };

    case 'ADD_PREREQUISITE':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.planId
            ? {
                ...plan,
                prerequisites: [...plan.prerequisites, action.payload.prerequisite],
                updatedAt: new Date()
              }
            : plan
        ),
      };

    case 'REMOVE_PREREQUISITE':
      return {
        ...state,
        degreePlans: state.degreePlans.map(plan =>
          plan.id === action.payload.planId
            ? {
                ...plan,
                prerequisites: plan.prerequisites.filter(prereq => prereq.id !== action.payload.prerequisiteId),
                updatedAt: new Date()
              }
            : plan
        ),
      };
    
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    
    case 'UPDATE_SETTINGS':
      return { 
        ...state, 
        settings: { ...state.settings, ...action.payload } 
      };
    
    case 'SET_NOTIFICATIONS':
      return { ...state, notifications: action.payload };
    
    case 'ADD_NOTIFICATION':
      return { 
        ...state, 
        notifications: [...state.notifications, action.payload] 
      };
    
    case 'REMOVE_NOTIFICATION':
      return {
        ...state,
        notifications: state.notifications.filter(notif => notif.id !== action.payload),
      };
    
    default:
      return state;
  }
}

// ============================================================================
// CONTEXT TYPE DEFINITION
// ============================================================================

/**
 * Shape of the context value provided to consuming components.
 * 
 * Combines the application state with action dispatcher and convenience methods
 * for common operations. This provides a clean API for components to interact
 * with the global state without directly dispatching actions.
 */
interface AppContextType {
  /** Current application state */
  state: AppState;
  
  /** Function to dispatch state update actions */
  dispatch: React.Dispatch<AppAction>;
  
  // ========== Convenience Methods ==========
  
  /** Gets the currently selected degree plan or null if none selected */
  getCurrentPlan: () => DegreePlan | null;
  
  /** Calculates progress metrics for a degree plan */
  getProgress: (planId?: string) => any;
  
  /** Initializes the application (database, settings, etc.) */
  initializeApp: () => Promise<void>;
  
  /** Completes user onboarding and updates settings */
  completeOnboarding: () => Promise<void>;
  
  // ========== Degree Plan Operations ==========
  
  /** Creates a new degree plan */
  createDegreePlan: (plan: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'>) => Promise<void>;
  
  /** Updates an existing degree plan */
  updateDegreePlan: (id: string, updates: Partial<DegreePlan>) => Promise<void>;
  
  /** Deletes a degree plan and all associated data */
  deleteDegreePlan: (id: string) => Promise<void>;
  
  // ========== Course Operations ==========
  
  /** Adds a course to a degree plan */
  addCourse: (planId: string, course: Course) => Promise<void>;
  
  /** Updates course information */
  updateCourse: (planId: string, courseId: string, updates: Partial<Course>) => Promise<void>;
  
  /** Removes a course from a degree plan */
  deleteCourse: (planId: string, courseId: string) => Promise<void>;
  
  // ========== Prerequisite Operations ==========
  
  /** Adds a prerequisite relationship between courses */
  addPrerequisite: (planId: string, prerequisite: Prerequisite) => Promise<void>;
  
  /** Removes a prerequisite relationship */
  removePrerequisite: (planId: string, prerequisiteId: string) => Promise<void>;
  
  // ========== Settings & Data ==========
  
  /** Updates application settings */
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  
  /** Exports all user data as JSON string */
  exportData: () => Promise<string>;
}

/**
 * React context for global application state management.
 * 
 * Provides state and actions to all child components. Use the useApp()
 * hook to access this context in components.
 */
const AppContext = createContext<AppContextType | undefined>(undefined);

// ============================================================================
// PROVIDER COMPONENT
// ============================================================================

/**
 * Props for the AppProvider component.
 */
interface AppProviderProps {
  /** Child components that need access to the app context */
  children: ReactNode;
}

/**
 * Application context provider component.
 * 
 * This component manages the global application state and provides it to all
 * child components. It handles initialization, network monitoring, and exposes
 * convenience methods for common operations.
 * 
 * Features:
 * - Initializes database and loads user data on mount
 * - Monitors network connectivity for offline support
 * - Provides optimized re-render behavior
 * - Exposes convenient methods for common operations
 * 
 * @param children - Components that need access to app state
 * 
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <AppProvider>
 *       <NavigationContainer>
 *         <AppNavigator />
 *       </NavigationContainer>
 *     </AppProvider>
 *   );
 * }
 * ```
 */
export function AppProvider({ children }: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const dbService = DatabaseService.getInstance();

  // Initialize app on mount
  useEffect(() => {
    initializeApp();
  }, []);

  // Monitor network status
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(networkState => {
      dispatch({ type: 'SET_OFFLINE', payload: !networkState.isConnected });
    });

    return unsubscribe;
  }, []);

  // Convenience methods
  const getCurrentPlan = (): DegreePlan | null => {
    if (!state.currentPlanId) return null;
    return state.degreePlans.find(plan => plan.id === state.currentPlanId) || null;
  };

  const getProgress = (planId?: string) => {
    const plan = planId 
      ? state.degreePlans.find(p => p.id === planId)
      : getCurrentPlan();
    
    if (!plan) return null;
    return ProgressTrackingService.calculateProgress(plan);
  };

  const initializeApp = async (): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });

      // Initialize database
      await dbService.initialize();
      dispatch({ type: 'SET_DATABASE_INITIALIZED', payload: true });

      // Load data
      const [plans, settings] = await Promise.all([
        dbService.getDegreePlans(),
        dbService.getAppSettings(),
      ]);

      dispatch({ type: 'SET_DEGREE_PLANS', payload: plans });
      dispatch({ type: 'SET_SETTINGS', payload: settings });

      // Set current plan if none selected
      if (plans.length > 0 && !state.currentPlanId) {
        dispatch({ type: 'SET_CURRENT_PLAN', payload: plans[0].id });
      }

    } catch (error) {
      console.error('Failed to initialize app:', error);
      dispatch({ type: 'SET_ERROR', payload: 'Failed to initialize app' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const createDegreePlan = async (planData: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'>): Promise<void> => {
    try {
      await dbService.createDegreePlan(planData);
      
      const fullPlan: DegreePlan = {
        ...planData,
        courses: [],
        prerequisites: [],
        creditRequirements: [],
      };
      
      dispatch({ type: 'ADD_DEGREE_PLAN', payload: fullPlan });
      
      // Set as current plan if it's the first one
      if (state.degreePlans.length === 0) {
        dispatch({ type: 'SET_CURRENT_PLAN', payload: planData.id });
      }
    } catch (error) {
      console.error('Failed to create degree plan:', error);
      throw error;
    }
  };

  const updateDegreePlan = async (id: string, updates: Partial<DegreePlan>): Promise<void> => {
    try {
      await dbService.updateDegreePlan(id, updates);
      dispatch({ type: 'UPDATE_DEGREE_PLAN', payload: { id, updates } });
    } catch (error) {
      console.error('Failed to update degree plan:', error);
      throw error;
    }
  };

  const deleteDegreePlan = async (id: string): Promise<void> => {
    try {
      await dbService.deleteDegreePlan(id);
      dispatch({ type: 'DELETE_DEGREE_PLAN', payload: id });
    } catch (error) {
      console.error('Failed to delete degree plan:', error);
      throw error;
    }
  };

  const addCourse = async (planId: string, course: Course): Promise<void> => {
    try {
      await dbService.createCourse(course, planId);
      dispatch({ type: 'ADD_COURSE', payload: { planId, course } });
    } catch (error) {
      console.error('Failed to add course:', error);
      throw error;
    }
  };

  const updateCourse = async (planId: string, courseId: string, updates: Partial<Course>): Promise<void> => {
    try {
      const updatesWithTimestamp = { ...updates, updatedAt: new Date() };
      await dbService.updateCourse(courseId, updatesWithTimestamp);
      dispatch({ type: 'UPDATE_COURSE', payload: { planId, courseId, updates: updatesWithTimestamp } });
    } catch (error) {
      console.error('Failed to update course:', error);
      throw error;
    }
  };

  const deleteCourse = async (planId: string, courseId: string): Promise<void> => {
    try {
      await dbService.deleteCourse(courseId);
      dispatch({ type: 'DELETE_COURSE', payload: { planId, courseId } });
    } catch (error) {
      console.error('Failed to delete course:', error);
      throw error;
    }
  };

  const addPrerequisite = async (planId: string, prerequisite: Prerequisite): Promise<void> => {
    try {
      await dbService.createPrerequisite(prerequisite);
      dispatch({ type: 'ADD_PREREQUISITE', payload: { planId, prerequisite } });
    } catch (error) {
      console.error('Failed to add prerequisite:', error);
      throw error;
    }
  };

  const removePrerequisite = async (planId: string, prerequisiteId: string): Promise<void> => {
    try {
      await dbService.deletePrerequisite(prerequisiteId);
      dispatch({ type: 'REMOVE_PREREQUISITE', payload: { planId, prerequisiteId } });
    } catch (error) {
      console.error('Failed to remove prerequisite:', error);
      throw error;
    }
  };

  const updateSettings = async (settingsUpdates: Partial<AppSettings>): Promise<void> => {
    try {
      await dbService.updateAppSettings(settingsUpdates);
      dispatch({ type: 'UPDATE_SETTINGS', payload: settingsUpdates });
    } catch (error) {
      console.error('Failed to update settings:', error);
      throw error;
    }
  };

  const completeOnboarding = async (): Promise<void> => {
    try {
      // Mark onboarding as complete
      await updateSettings({ isFirstTime: false });
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      throw error;
    }
  };

  const exportData = async (): Promise<string> => {
    try {
      return await dbService.exportData();
    } catch (error) {
      console.error('Failed to export data:', error);
      throw error;
    }
  };

  const contextValue: AppContextType = {
    state,
    dispatch,
    getCurrentPlan,
    getProgress,
    initializeApp,
    completeOnboarding,
    createDegreePlan,
    updateDegreePlan,
    deleteDegreePlan,
    addCourse,
    updateCourse,
    deleteCourse,
    addPrerequisite,
    removePrerequisite,
    updateSettings,
    exportData,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

// ============================================================================
// CONTEXT HOOK
// ============================================================================

/**
 * Custom hook to access the application context.
 * 
 * Provides type-safe access to the global application state and actions.
 * Includes runtime validation to ensure the hook is used within the provider.
 * 
 * @returns The app context with state and action methods
 * @throws {Error} If used outside of AppProvider
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { state, createDegreePlan, getCurrentPlan } = useApp();
 *   
 *   const handleCreatePlan = () => {
 *     const newPlan = {
 *       id: generateId(),
 *       name: 'New Plan',
 *       totalCreditsRequired: 120,
 *       createdAt: new Date(),
 *       updatedAt: new Date()
 *     };
 *     createDegreePlan(newPlan);
 *   };
 *   
 *   return (
 *     <div>
 *       <p>Plans: {state.degreePlans.length}</p>
 *       <button onClick={handleCreatePlan}>Create Plan</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useApp(): AppContextType {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
