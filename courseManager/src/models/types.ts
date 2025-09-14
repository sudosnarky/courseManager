/**
 * @fileoverview Core data models and type definitions for the Course Management App.
 * 
 * This file contains all the TypeScript interfaces, enums, and type definitions
 * used throughout the application for managing courses, degree plans, prerequisites,
 * and academic progress tracking.
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

/**
 * Represents a single academic course with all its metadata.
 * 
 * This interface defines the structure for individual courses, including
 * academic information, user-defined status, and audit trail.
 */
export interface Course {
  /** Unique identifier for the course */
  id: string;
  
  /** Course code (e.g., "CS101", "MATH200") */
  code: string;
  
  /** Full course name (e.g., "Introduction to Computer Science") */
  name: string;
  
  /** Number of credit hours for this course */
  credits: number;
  
  /** Optional detailed description of the course content */
  description?: string;
  
  /** Category classification for graduation requirements */
  category: CourseCategory;
  
  /** Academic subject area (e.g., "Computer Science", "Mathematics") */
  subject?: string;
  
  /** Current enrollment/completion status */
  status: CourseStatus;
  
  /** Semester when course is/was taken (e.g., "Fall 2023") */
  semester?: string;
  
  /** Letter grade received (e.g., "A", "B+", "C") */
  grade?: string;
  
  /** Whether this course was created by the user (true) or from library (false) */
  isCustom: boolean;
  
  /** Timestamp when course was created */
  createdAt: Date;
  
  /** Timestamp when course was last modified */
  updatedAt: Date;
}

/**
 * Represents a complete degree plan with all associated courses and requirements.
 * 
 * A degree plan encapsulates all the information needed to track progress
 * toward graduation, including courses, prerequisites, and credit requirements.
 */
export interface DegreePlan {
  /** Unique identifier for the degree plan */
  id: string;
  
  /** User-friendly name for the plan (e.g., "Computer Science Major") */
  name: string;
  
  /** Optional description of the degree plan */
  description?: string;
  
  /** Total number of credits required for graduation */
  totalCreditsRequired: number;
  
  /** All courses included in this degree plan */
  courses: Course[];
  
  /** Prerequisite relationships between courses */
  prerequisites: Prerequisite[];
  
  /** Credit requirements broken down by category */
  creditRequirements: CreditRequirement[];
  
  /** Timestamp when plan was created */
  createdAt: Date;
  
  /** Timestamp when plan was last modified */
  updatedAt: Date;
}

/**
 * Defines a prerequisite relationship between two courses.
 * 
 * Prerequisites enforce the order in which courses must be taken,
 * ensuring students have proper foundational knowledge.
 */
export interface Prerequisite {
  /** Unique identifier for this prerequisite relationship */
  id: string;
  
  /** ID of the course that has the prerequisite requirement */
  courseId: string;
  
  /** ID of the course that must be completed first */
  prerequisiteCourseId: string;
  
  /** Type of prerequisite relationship */
  type: PrerequisiteType;
}

/**
 * Defines credit requirements for a specific category of courses.
 * 
 * Used to track progress toward graduation requirements by ensuring
 * students complete the minimum required credits in each category.
 */
export interface CreditRequirement {
  /** Unique identifier for this credit requirement */
  id: string;
  
  /** Course category this requirement applies to */
  category: CourseCategory;
  
  /** Number of credits required in this category */
  creditsRequired: number;
  
  /** Number of credits already completed in this category */
  creditsCompleted: number;
}

/**
 * Classification categories for academic courses.
 * 
 * These categories help organize courses by their role in the degree program
 * and are used for tracking graduation requirements.
 */
export enum CourseCategory {
  /** Required courses that all students must take */
  CORE = 'core',
  
  /** Optional courses that students can choose from */
  ELECTIVE = 'elective',
  
  /** Broad educational requirements (e.g., humanities, social sciences) */
  GENERAL_EDUCATION = 'general_education',
  
  /** Laboratory or practical components */
  LAB = 'lab',
  
  /** Electives within the major field of study */
  MAJOR_ELECTIVE = 'major_elective',
  
  /** Courses for a minor concentration */
  MINOR = 'minor',
  
  /** Credits transferred from another institution */
  TRANSFERRED = 'transferred',
}

/**
 * Current status of a student's enrollment in a course.
 * 
 * Tracks the lifecycle of a course from planning through completion,
 * including prerequisite blocking logic.
 */
export enum CourseStatus {
  /** Course has been successfully completed with a grade */
  COMPLETED = 'completed',
  
  /** Currently enrolled and in progress */
  IN_PROGRESS = 'in_progress',
  
  /** Scheduled for future enrollment */
  PLANNED = 'planned',
  
  /** Available for enrollment (prerequisites met) */
  AVAILABLE = 'available',
  
  /** Cannot enroll due to unmet prerequisites */
  BLOCKED = 'blocked',
}

/**
 * Types of prerequisite relationships between courses.
 * 
 * Defines the nature and strictness of course dependencies.
 */
export enum PrerequisiteType {
  /** Must be completed before taking the dependent course */
  REQUIRED = 'required',
  
  /** Suggested but not mandatory for success */
  RECOMMENDED = 'recommended',
  
  /** Must be taken simultaneously with the dependent course */
  COREQUISITE = 'corequisite',
}

/**
 * Represents a course node in the prerequisite dependency graph.
 * 
 * Used for visual representation and layout calculations in the
 * interactive course dependency visualization.
 */
export interface GraphNode {
  /** Unique identifier matching the course ID */
  id: string;
  
  /** Course data associated with this node */
  course: Course;
  
  /** X coordinate for graph layout */
  x: number;
  
  /** Y coordinate for graph layout */
  y: number;
  
  /** Hierarchical level for automatic layout (represents semester level) */
  level: number;
}

/**
 * Represents a prerequisite relationship edge in the dependency graph.
 * 
 * Used to visualize the connections between courses in the
 * interactive prerequisite graph.
 */
export interface GraphEdge {
  /** Unique identifier for this edge */
  id: string;
  
  /** ID of the prerequisite course (source node) */
  from: string;
  
  /** ID of the dependent course (target node) */
  to: string;
  
  /** Type of prerequisite relationship */
  type: PrerequisiteType;
}

/**
 * Comprehensive progress tracking for a degree plan.
 * 
 * Provides detailed metrics on credit completion, category progress,
 * and graduation timeline estimation.
 */
export interface DegreePlanProgress {
  /** Total credits in the degree plan */
  totalCredits: number;
  
  /** Credits already completed with grades */
  completedCredits: number;
  
  /** Credits currently being taken */
  inProgressCredits: number;
  
  /** Credits scheduled for future semesters */
  plannedCredits: number;
  
  /** Credits still needed for graduation */
  remainingCredits: number;
  
  /** Progress breakdown by course category */
  categoryProgress: CategoryProgress[];
  
  /** Estimated graduation date based on current progress */
  estimatedGraduation?: string;
}

/**
 * Progress tracking for a specific course category.
 * 
 * Tracks completion status within individual requirement categories
 * (e.g., core courses, electives, general education).
 */
export interface CategoryProgress {
  /** Course category being tracked */
  category: CourseCategory;
  
  /** Number of credits required in this category */
  required: number;
  
  /** Number of credits completed in this category */
  completed: number;
  
  /** Number of credits still needed in this category */
  remaining: number;
  
  /** Completion percentage (0-100) */
  percentage: number;
}

/**
 * Application-wide configuration settings.
 * 
 * Stores user preferences and application state that persists
 * across sessions, including theme, notifications, and backup settings.
 */
export interface AppSettings {
  /** Whether to use dark mode theme */
  darkMode: boolean;
  
  /** Whether to enable push notifications */
  notifications: boolean;
  
  /** Whether to enable automatic data backup */
  autoBackup: boolean;
  
  /** Whether this is the user's first time using the app */
  isFirstTime: boolean;
  
  /** Timestamp of the last successful data backup */
  lastBackupDate?: Date;
}

/**
 * Represents a scheduled notification or reminder.
 * 
 * Used for alerting users about important academic deadlines,
 * registration periods, and custom reminders.
 */
export interface NotificationReminder {
  /** Unique identifier for the reminder */
  id: string;
  
  /** Short title for the notification */
  title: string;
  
  /** Detailed message content */
  message: string;
  
  /** When the notification should be triggered */
  date: Date;
  
  /** Category of notification for filtering and prioritization */
  type: NotificationType;
  
  /** Whether the user has acknowledged this notification */
  isCompleted: boolean;
}

/**
 * Categories for different types of notifications and reminders.
 * 
 * Helps organize and prioritize different kinds of academic alerts.
 */
export enum NotificationType {
  /** Course registration deadline approaching */
  REGISTRATION_DEADLINE = 'registration_deadline',
  
  /** Assignment or exam deadline */
  COURSE_DEADLINE = 'course_deadline',
  
  /** Major academic milestone (graduation, degree completion) */
  GRADUATION_MILESTONE = 'graduation_milestone',
  
  /** User-defined custom reminder */
  CUSTOM = 'custom',
}

/**
 * Result of cycle detection algorithm for prerequisite validation.
 * 
 * Used to prevent circular dependencies in course prerequisites,
 * which would make degree completion impossible.
 */
export interface CycleDetectionResult {
  /** Whether a circular dependency was found */
  hasCycle: boolean;
  
  /** Array of course IDs involved in the cycle, if any */
  cycleNodes?: string[];
  
  /** Human-readable description of the result */
  message: string;
}

/**
 * Represents a single academic semester.
 * 
 * Groups courses by time period and enforces credit limits
 * for realistic semester planning.
 */
export interface Semester {
  /** Unique identifier for the semester */
  id: string;
  
  /** Display name (e.g., "Fall 2023") */
  name: string;
  
  /** Calendar year */
  year: number;
  
  /** Season within the academic year */
  season: 'Spring' | 'Summer' | 'Fall' | 'Winter';
  
  /** List of courses scheduled for this semester */
  courses: Course[];
  
  /** Maximum credit hours allowed in this semester */
  maxCredits: number;
  
  /** Whether this semester has been completed */
  isCompleted: boolean;
}

/**
 * Represents a complete academic year with multiple semesters.
 * 
 * Organizes semesters chronologically and provides year-level
 * progress tracking and planning capabilities.
 */
export interface AcademicYear {
  /** Calendar year */
  year: number;
  
  /** All semesters within this academic year */
  semesters: Semester[];
}
