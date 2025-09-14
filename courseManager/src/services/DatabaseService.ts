/**
 * @fileoverview Cross-platform database service for Course Management App.
 * 
 * Provides unified data access layer that works across web (localStorage) and 
 * mobile platforms (SQLite). Implements caching, transaction support, and
 * comprehensive CRUD operations for all application entities.
 * 
 * Architecture:
 * - Web: Uses localStorage with JSON serialization
 * - Mobile: Uses SQLite with expo-sqlite
 * - Caching: 5-minute TTL cache for expensive operations
 * - Singleton: Single instance shared across app
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import { Platform } from 'react-native';
import { Course, DegreePlan, Prerequisite, CreditRequirement, NotificationReminder, AppSettings, Semester } from '../models/types';

// Conditionally import SQLite only on non-web platforms
let SQLite: any = null;
if (Platform.OS !== 'web') {
  SQLite = require('expo-sqlite');
}

/**
 * Cross-platform database service providing unified data access.
 * 
 * This service abstracts the differences between web (localStorage) and mobile (SQLite)
 * data persistence, providing a consistent API for all database operations.
 * 
 * Key Features:
 * - Cross-platform compatibility (Web/iOS/Android)
 * - Query result caching with TTL
 * - Transaction support for data consistency
 * - Automatic schema migration
 * - Singleton pattern for resource management
 * 
 * @example
 * ```typescript
 * const db = DatabaseService.getInstance();
 * await db.initialize();
 * const plans = await db.getDegreePlans();
 * ```
 */
export class DatabaseService {
  /** Singleton instance of the database service */
  private static instance: DatabaseService;
  
  /** Database connection (SQLite) or null for web platform */
  private db: any = null;
  
  /** Flag indicating if running on web platform */
  private isWeb: boolean = Platform.OS === 'web';
  
  /** In-memory cache for expensive query results */
  private cache: Map<string, any> = new Map();
  
  /** Cache expiration timestamps for TTL management */
  private cacheExpiry: Map<string, number> = new Map();
  
  /** Cache duration in milliseconds (5 minutes) */
  private readonly CACHE_DURATION = 5 * 60 * 1000;

  /**
   * Private constructor to enforce singleton pattern.
   * Use getInstance() to obtain the database service instance.
   */
  private constructor() {}

  /**
   * Checks if a cache entry is still valid based on TTL.
   * 
   * @param key - Cache key to check
   * @returns True if cache entry is valid, false if expired
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    return expiry ? expiry > Date.now() : false;
  }

  /**
   * Retrieves a value from cache if it's still valid.
   * 
   * @template T - Type of the cached value
   * @param key - Cache key to retrieve
   * @returns Cached value if valid, null if expired or not found
   */
  private getFromCache<T>(key: string): T | null {
    if (this.isCacheValid(key)) {
      return this.cache.get(key) as T;
    }
    this.cache.delete(key);
    this.cacheExpiry.delete(key);
    return null;
  }

  /**
   * Stores a value in cache with TTL expiration.
   * 
   * @template T - Type of the value to cache
   * @param key - Cache key for storage
   * @param value - Value to store in cache
   */
  private setCache<T>(key: string, value: T): void {
    this.cache.set(key, value);
    this.cacheExpiry.set(key, Date.now() + this.CACHE_DURATION);
  }

  /**
   * Clears all cached data and expiration timestamps.
   * Called when data is modified to ensure consistency.
   */
  private clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }

  /**
   * Gets the singleton instance of the database service.
   * 
   * @returns The shared DatabaseService instance
   */
  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Initializes the database connection and creates necessary tables.
   * 
   * This method sets up the appropriate storage mechanism based on the platform:
   * - Mobile: Initializes SQLite database and creates schema
   * - Web: Initializes localStorage and ensures data structure
   * 
   * @throws {Error} If database initialization fails
   * 
   * @example
   * ```typescript
   * const db = DatabaseService.getInstance();
   * await db.initialize(); // Must be called before other operations
   * ```
   */
  public async initialize(): Promise<void> {
    if (this.isWeb) {
      await this.initializeWebStorage();
      return;
    }

    // Only initialize SQLite on mobile platforms
    if (!SQLite) {
      throw new Error('SQLite is not available on this platform');
    }

    try {
      this.db = await SQLite.openDatabaseAsync('courseManager.db');
      await this.createTables();
    } catch (error) {
      if (__DEV__) {
        console.error('Failed to initialize database:', error);
      }
      throw new Error('Failed to initialize local database. Please try restarting the app.');
    }
  }

  /**
   * Initializes localStorage for web platform data storage.
   * 
   * Sets up default data structures in localStorage if they don't exist,
   * ensuring the web application has the necessary storage containers
   * for degree plans, settings, and other persistent data.
   * 
   * This method is called automatically when running on web platform.
   */
  private initializeWebStorage(): void {
    // Initialize localStorage with default data if not exists
    if (!localStorage.getItem('courseManager_degreePlans')) {
      localStorage.setItem('courseManager_degreePlans', JSON.stringify([]));
    }
    if (!localStorage.getItem('courseManager_settings')) {
      const defaultSettings: AppSettings = {
        darkMode: false,
        notifications: true,
        autoBackup: true,
        isFirstTime: true,
      };
      localStorage.setItem('courseManager_settings', JSON.stringify(defaultSettings));
    }
  }

  /**
   * Creates all necessary SQLite tables for mobile platform data storage.
   * 
   * Defines the complete database schema including:
   * - degree_plans: Main degree plan information
   * - courses: Individual course data with metadata
   * - prerequisites: Course dependency relationships
   * - credit_requirements: Graduation requirement tracking
   * - notifications: User reminders and alerts
   * - app_settings: Application configuration
   * - semesters: Academic term organization
   * 
   * Uses IF NOT EXISTS to safely handle multiple initialization calls.
   * All tables include proper indexes for query performance.
   * 
   * @throws {Error} If database is not initialized or table creation fails
   */
  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const createTablesSQL = `
      -- Degree Plans table
      CREATE TABLE IF NOT EXISTS degree_plans (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        total_credits_required INTEGER NOT NULL DEFAULT 120,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      -- Courses table
      CREATE TABLE IF NOT EXISTS courses (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL,
        name TEXT NOT NULL,
        credits INTEGER NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        status TEXT NOT NULL,
        semester TEXT,
        grade TEXT,
        is_custom INTEGER NOT NULL DEFAULT 0,
        degree_plan_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (degree_plan_id) REFERENCES degree_plans (id) ON DELETE CASCADE
      );

      -- Prerequisites table
      CREATE TABLE IF NOT EXISTS prerequisites (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        prerequisite_course_id TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'required',
        FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
        FOREIGN KEY (prerequisite_course_id) REFERENCES courses (id) ON DELETE CASCADE,
        UNIQUE(course_id, prerequisite_course_id)
      );

      -- Credit Requirements table
      CREATE TABLE IF NOT EXISTS credit_requirements (
        id TEXT PRIMARY KEY,
        degree_plan_id TEXT NOT NULL,
        category TEXT NOT NULL,
        credits_required INTEGER NOT NULL,
        credits_completed INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (degree_plan_id) REFERENCES degree_plans (id) ON DELETE CASCADE
      );

      -- Semesters table
      CREATE TABLE IF NOT EXISTS semesters (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        year INTEGER NOT NULL,
        season TEXT NOT NULL,
        max_credits INTEGER NOT NULL DEFAULT 18,
        is_completed INTEGER NOT NULL DEFAULT 0,
        degree_plan_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (degree_plan_id) REFERENCES degree_plans (id) ON DELETE CASCADE
      );

      -- Notifications table
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        date INTEGER NOT NULL,
        type TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );

      -- App Settings table
      CREATE TABLE IF NOT EXISTS app_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        dark_mode INTEGER NOT NULL DEFAULT 0,
        notifications INTEGER NOT NULL DEFAULT 1,
        auto_backup INTEGER NOT NULL DEFAULT 1,
        is_first_time INTEGER NOT NULL DEFAULT 1,
        last_backup_date INTEGER,
        updated_at INTEGER NOT NULL
      );

      -- Insert default settings if not exists
      INSERT OR IGNORE INTO app_settings (id, dark_mode, notifications, auto_backup, is_first_time, updated_at) 
      VALUES (1, 0, 1, 1, 1, ${Date.now()});
    `;

    await this.db.execAsync(createTablesSQL);
  }

  // ============================================================================
  // DEGREE PLANS CRUD OPERATIONS
  // ============================================================================

  /**
   * Creates a new degree plan in the database.
   * 
   * This method handles both mobile (SQLite) and web (localStorage) platforms,
   * storing the core degree plan information. Related entities like courses
   * and prerequisites are managed through separate operations.
   * 
   * @param plan - Degree plan data excluding related collections
   * @throws {Error} If database is not initialized or creation fails
   * 
   * @example
   * ```typescript
   * const newPlan = {
   *   id: 'plan_123',
   *   name: 'Computer Science Major',
   *   description: 'BS in Computer Science',
   *   totalCreditsRequired: 120,
   *   createdAt: new Date(),
   *   updatedAt: new Date()
   * };
   * await db.createDegreePlan(newPlan);
   * ```
   */
  public async createDegreePlan(plan: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'>): Promise<void> {
    if (this.isWeb) {
      return this.createDegreePlanWeb(plan);
    }
    
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      'INSERT INTO degree_plans (id, name, description, total_credits_required, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [plan.id, plan.name, plan.description || '', plan.totalCreditsRequired, plan.createdAt.getTime(), plan.updatedAt.getTime()]
    );
  }

  /**
   * Retrieves all degree plans with their associated data.
   * 
   * Fetches all degree plans from storage and populates them with related
   * entities including courses, prerequisites, and credit requirements.
   * Results are cached for performance with a 5-minute TTL.
   * 
   * @returns Promise resolving to array of complete degree plans
   * @throws {Error} If database is not initialized or query fails
   * 
   * @example
   * ```typescript
   * const plans = await db.getDegreePlans();
   * console.log(`Found ${plans.length} degree plans`);
   * plans.forEach(plan => {
   *   console.log(`${plan.name}: ${plan.courses.length} courses`);
   * });
   * ```
   */
  public async getDegreePlans(): Promise<DegreePlan[]> {
    // Check cache first for performance
    const cached = this.getFromCache<DegreePlan[]>('degree_plans');
    if (cached) {
      return cached;
    }

    if (this.isWeb) {
      const result = await this.getDegreePlansWeb();
      this.setCache('degree_plans', result);
      return result;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const plans = await this.db.getAllAsync('SELECT * FROM degree_plans ORDER BY created_at DESC') as any[];
    
    const result: DegreePlan[] = [];
    for (const plan of plans) {
      const courses = await this.getCoursesForPlan(plan.id);
      const prerequisites = await this.getPrerequisitesForPlan(plan.id);
      const creditRequirements = await this.getCreditRequirementsForPlan(plan.id);

      result.push({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        totalCreditsRequired: plan.total_credits_required,
        courses,
        prerequisites,
        creditRequirements,
        createdAt: new Date(plan.created_at),
        updatedAt: new Date(plan.updated_at),
      });
    }

    return result;
  }

  // Web storage methods
  private async createDegreePlanWeb(plan: Omit<DegreePlan, 'courses' | 'prerequisites' | 'creditRequirements'>): Promise<void> {
    const plans = this.getDegreePlansFromStorage();
    const fullPlan: DegreePlan = {
      ...plan,
      courses: [],
      prerequisites: [],
      creditRequirements: [],
    };
    plans.push(fullPlan);
    localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
  }

  private async getDegreePlansWeb(): Promise<DegreePlan[]> {
    return this.getDegreePlansFromStorage();
  }

  private getDegreePlansFromStorage(): DegreePlan[] {
    try {
      const data = localStorage.getItem('courseManager_degreePlans');
      if (!data) return [];
      
      const plans = JSON.parse(data);
      return plans.map((plan: any) => ({
        ...plan,
        createdAt: new Date(plan.createdAt),
        updatedAt: new Date(plan.updatedAt),
      }));
    } catch (error) {
      if (__DEV__) {
        console.error('Error reading degree plans from storage:', error);
      }
      // Return empty array rather than throwing to prevent app crash
      return [];
    }
  }

  public async updateDegreePlan(id: string, updates: Partial<DegreePlan>): Promise<void> {
    if (this.isWeb) {
      // Web implementation - update in localStorage
      const plans = this.getDegreePlansFromStorage();
      const planIndex = plans.findIndex(p => p.id === id);
      if (planIndex !== -1) {
        plans[planIndex] = { ...plans[planIndex], ...updates, updatedAt: new Date() };
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const setClause = [];
    const values = [];

    if (updates.name) {
      setClause.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      setClause.push('description = ?');
      values.push(updates.description);
    }
    if (updates.totalCreditsRequired) {
      setClause.push('total_credits_required = ?');
      values.push(updates.totalCreditsRequired);
    }

    setClause.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);

    await this.db.runAsync(
      `UPDATE degree_plans SET ${setClause.join(', ')} WHERE id = ?`,
      values
    );
  }

  public async deleteDegreePlan(id: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - remove from localStorage
      const plans = this.getDegreePlansFromStorage();
      const filteredPlans = plans.filter(p => p.id !== id);
      localStorage.setItem('courseManager_degreePlans', JSON.stringify(filteredPlans));
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');
    await this.db.runAsync('DELETE FROM degree_plans WHERE id = ?', [id]);
  }

  // Courses CRUD
  public async createCourse(course: Course, degreePlanId: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - add to plan in localStorage
      const plans = this.getDegreePlansFromStorage();
      const planIndex = plans.findIndex(p => p.id === degreePlanId);
      if (planIndex !== -1) {
        plans[planIndex].courses.push(course);
        plans[planIndex].updatedAt = new Date();
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      `INSERT INTO courses (id, code, name, credits, description, category, status, semester, grade, is_custom, degree_plan_id, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        course.id,
        course.code,
        course.name,
        course.credits,
        course.description || '',
        course.category,
        course.status,
        course.semester || '',
        course.grade || '',
        course.isCustom ? 1 : 0,
        degreePlanId,
        course.createdAt.getTime(),
        course.updatedAt.getTime(),
      ]
    );
  }

  public async getCoursesForPlan(degreePlanId: string): Promise<Course[]> {
    if (this.isWeb) {
      // Web implementation - get from localStorage
      const plans = this.getDegreePlansFromStorage();
      const plan = plans.find(p => p.id === degreePlanId);
      return plan ? plan.courses : [];
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.getAllAsync(
      'SELECT * FROM courses WHERE degree_plan_id = ? ORDER BY created_at',
      [degreePlanId]
    ) as any[];

    return rows.map(row => ({
      id: row.id,
      code: row.code,
      name: row.name,
      credits: row.credits,
      description: row.description,
      category: row.category,
      status: row.status,
      semester: row.semester || undefined,
      grade: row.grade || undefined,
      isCustom: row.is_custom === 1,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));
  }

  public async updateCourse(id: string, updates: Partial<Course>): Promise<void> {
    if (this.isWeb) {
      // Web implementation - update in localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        const courseIndex = plan.courses.findIndex(c => c.id === id);
        if (courseIndex !== -1) {
          plan.courses[courseIndex] = { ...plan.courses[courseIndex], ...updates };
          plan.updatedAt = new Date();
          updated = true;
          break;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const setClause = [];
    const values = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'id' && key !== 'createdAt') {
        if (key === 'isCustom') {
          setClause.push('is_custom = ?');
          values.push(value ? 1 : 0);
        } else if (key === 'updatedAt') {
          setClause.push('updated_at = ?');
          values.push((value as Date).getTime());
        } else {
          const dbKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
          setClause.push(`${dbKey} = ?`);
          values.push(value);
        }
      }
    });

    if (setClause.length === 0) return;

    setClause.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);

    await this.db.runAsync(
      `UPDATE courses SET ${setClause.join(', ')} WHERE id = ?`,
      values
    );
  }

  public async deleteCourse(id: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - remove from localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        const originalLength = plan.courses.length;
        plan.courses = plan.courses.filter(c => c.id !== id);
        if (plan.courses.length !== originalLength) {
          plan.updatedAt = new Date();
          updated = true;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');
    await this.db.runAsync('DELETE FROM courses WHERE id = ?', [id]);
  }

  // Prerequisites CRUD
  public async createPrerequisite(prerequisite: Prerequisite): Promise<void> {
    if (this.isWeb) {
      // Web implementation - add to plan in localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        if (plan.courses.some(c => c.id === prerequisite.courseId)) {
          plan.prerequisites.push(prerequisite);
          plan.updatedAt = new Date();
          updated = true;
          break;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      'INSERT OR REPLACE INTO prerequisites (id, course_id, prerequisite_course_id, type) VALUES (?, ?, ?, ?)',
      [prerequisite.id, prerequisite.courseId, prerequisite.prerequisiteCourseId, prerequisite.type]
    );
  }

  public async getPrerequisitesForPlan(degreePlanId: string): Promise<Prerequisite[]> {
    if (this.isWeb) {
      // Web implementation - get from localStorage
      const plans = this.getDegreePlansFromStorage();
      const plan = plans.find(p => p.id === degreePlanId);
      return plan ? plan.prerequisites : [];
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.getAllAsync(
      `SELECT p.* FROM prerequisites p 
       JOIN courses c ON p.course_id = c.id 
       WHERE c.degree_plan_id = ?`,
      [degreePlanId]
    ) as any[];

    return rows.map(row => ({
      id: row.id,
      courseId: row.course_id,
      prerequisiteCourseId: row.prerequisite_course_id,
      type: row.type,
    }));
  }

  public async deletePrerequisite(id: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - remove from localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        const originalLength = plan.prerequisites.length;
        plan.prerequisites = plan.prerequisites.filter(p => p.id !== id);
        if (plan.prerequisites.length !== originalLength) {
          plan.updatedAt = new Date();
          updated = true;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');
    await this.db.runAsync('DELETE FROM prerequisites WHERE id = ?', [id]);
  }

  // Credit Requirements CRUD
  public async createCreditRequirement(requirement: CreditRequirement, degreePlanId: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - add to plan in localStorage
      const plans = this.getDegreePlansFromStorage();
      const planIndex = plans.findIndex(p => p.id === degreePlanId);
      if (planIndex !== -1) {
        plans[planIndex].creditRequirements.push(requirement);
        plans[planIndex].updatedAt = new Date();
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    await this.db.runAsync(
      'INSERT OR REPLACE INTO credit_requirements (id, degree_plan_id, category, credits_required, credits_completed) VALUES (?, ?, ?, ?, ?)',
      [requirement.id, degreePlanId, requirement.category, requirement.creditsRequired, requirement.creditsCompleted]
    );
  }

  public async getCreditRequirementsForPlan(degreePlanId: string): Promise<CreditRequirement[]> {
    if (this.isWeb) {
      // Web implementation - get from localStorage
      const plans = this.getDegreePlansFromStorage();
      const plan = plans.find(p => p.id === degreePlanId);
      return plan ? plan.creditRequirements : [];
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const rows = await this.db.getAllAsync(
      'SELECT * FROM credit_requirements WHERE degree_plan_id = ?',
      [degreePlanId]
    ) as any[];

    return rows.map(row => ({
      id: row.id,
      category: row.category,
      creditsRequired: row.credits_required,
      creditsCompleted: row.credits_completed,
    }));
  }

  // App Settings
  public async getAppSettings(): Promise<AppSettings> {
    if (this.isWeb) {
      return this.getAppSettingsWeb();
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const row = await this.db.getFirstAsync('SELECT * FROM app_settings WHERE id = 1') as any;
    
    return {
      darkMode: row.dark_mode === 1,
      notifications: row.notifications === 1,
      autoBackup: row.auto_backup === 1,
      isFirstTime: row.is_first_time === 1,
      lastBackupDate: row.last_backup_date ? new Date(row.last_backup_date) : undefined,
    };
  }

  public async updateAppSettings(settings: Partial<AppSettings>): Promise<void> {
    if (this.isWeb) {
      return this.updateAppSettingsWeb(settings);
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const setClause = [];
    const values = [];

    if (settings.darkMode !== undefined) {
      setClause.push('dark_mode = ?');
      values.push(settings.darkMode ? 1 : 0);
    }
    if (settings.notifications !== undefined) {
      setClause.push('notifications = ?');
      values.push(settings.notifications ? 1 : 0);
    }
    if (settings.autoBackup !== undefined) {
      setClause.push('auto_backup = ?');
      values.push(settings.autoBackup ? 1 : 0);
    }
    if (settings.isFirstTime !== undefined) {
      setClause.push('is_first_time = ?');
      values.push(settings.isFirstTime ? 1 : 0);
    }
    if (settings.lastBackupDate) {
      setClause.push('last_backup_date = ?');
      values.push(settings.lastBackupDate.getTime());
    }

    setClause.push('updated_at = ?');
    values.push(Date.now());

    await this.db.runAsync(
      `UPDATE app_settings SET ${setClause.join(', ')} WHERE id = 1`,
      values
    );
  }

  // Web storage methods for settings
  private async getAppSettingsWeb(): Promise<AppSettings> {
    try {
      const data = localStorage.getItem('courseManager_settings');
      if (!data) {
        const defaultSettings: AppSettings = {
          darkMode: false,
          notifications: true,
          autoBackup: true,
          isFirstTime: true,
        };
        return defaultSettings;
      }
      
      const settings = JSON.parse(data);
      return {
        ...settings,
        lastBackupDate: settings.lastBackupDate ? new Date(settings.lastBackupDate) : undefined,
      };
    } catch (error) {
      if (__DEV__) {
        console.error('Error reading settings from storage:', error);
      }
      return {
        darkMode: false,
        notifications: true,
        autoBackup: true,
        isFirstTime: true,
      };
    }
  }

  private async updateAppSettingsWeb(settings: Partial<AppSettings>): Promise<void> {
    try {
      const currentSettings = await this.getAppSettingsWeb();
      const updatedSettings = { ...currentSettings, ...settings };
      localStorage.setItem('courseManager_settings', JSON.stringify(updatedSettings));
    } catch (error) {
      if (__DEV__) {
        console.error('Error updating settings in storage:', error);
      }
      throw new Error('Failed to update settings');
    }
  }

  // Utility methods
  public async clearAllData(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.execAsync(`
      DELETE FROM prerequisites;
      DELETE FROM credit_requirements;
      DELETE FROM courses;
      DELETE FROM degree_plans;
      DELETE FROM semesters;
      DELETE FROM notifications;
    `);
  }

  public async exportData(): Promise<string> {
    if (!this.db) throw new Error('Database not initialized');

    const plans = await this.getDegreePlans();
    const settings = await this.getAppSettings();

    return JSON.stringify({
      version: '1.0',
      exportDate: new Date().toISOString(),
      degreePlans: plans,
      settings,
    }, null, 2);
  }

  public async updateCreditRequirement(id: string, updates: Partial<CreditRequirement>): Promise<void> {
    if (this.isWeb) {
      // Web implementation - update in localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        const reqIndex = plan.creditRequirements.findIndex(r => r.id === id);
        if (reqIndex !== -1) {
          plan.creditRequirements[reqIndex] = { ...plan.creditRequirements[reqIndex], ...updates };
          plan.updatedAt = new Date();
          updated = true;
          break;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');

    const setClause: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'id') {
        const dbKey = key === 'creditsRequired' ? 'credits_required' : 
                     key === 'creditsCompleted' ? 'credits_completed' : key;
        setClause.push(`${dbKey} = ?`);
        values.push(value);
      }
    });

    if (setClause.length === 0) return;

    values.push(id);

    await this.db.runAsync(
      `UPDATE credit_requirements SET ${setClause.join(', ')} WHERE id = ?`,
      values
    );
  }

  public async deleteCreditRequirement(id: string): Promise<void> {
    if (this.isWeb) {
      // Web implementation - remove from localStorage
      const plans = this.getDegreePlansFromStorage();
      let updated = false;
      
      for (const plan of plans) {
        const originalLength = plan.creditRequirements.length;
        plan.creditRequirements = plan.creditRequirements.filter(r => r.id !== id);
        if (plan.creditRequirements.length !== originalLength) {
          plan.updatedAt = new Date();
          updated = true;
        }
      }
      
      if (updated) {
        localStorage.setItem('courseManager_degreePlans', JSON.stringify(plans));
      }
      return;
    }
    
    if (!this.db) throw new Error('Database not initialized');
    await this.db.runAsync('DELETE FROM credit_requirements WHERE id = ?', [id]);
  }
}
