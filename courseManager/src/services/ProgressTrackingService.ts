/**
 * @fileoverview Progress tracking and degree completion analysis service.
 * 
 * Provides comprehensive analytics for degree plan progress including credit
 * calculations, category requirements tracking, and graduation timeline estimation.
 * Essential for academic planning and advising functionality.
 * 
 * Key Features:
 * - Total and categorical credit progress tracking
 * - Course completion status analysis
 * - Graduation timeline estimation 
 * - Credit requirement validation
 * - Performance metrics and GPA calculation
 * - Academic milestone tracking
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import { 
  Course, 
  DegreePlan, 
  DegreePlanProgress, 
  CategoryProgress, 
  CourseStatus, 
  CourseCategory,
  CreditRequirement 
} from '../models/types';

/**
 * Service class for tracking and analyzing degree plan progress.
 * 
 * Provides comprehensive analytics for students and advisors to monitor
 * progress toward degree completion. Calculates credit totals, category
 * fulfillment, and estimates graduation timelines based on current progress.
 * 
 * All methods are static as the service maintains no state between operations.
 * Calculations are performed in real-time based on current course data.
 * 
 * Mathematical Foundations:
 * - Credit hour accumulation across categories
 * - Weighted GPA calculations
 * - Timeline projection based on average course load
 * - Percentage completion tracking
 * 
 * @example
 * ```typescript
 * const progress = ProgressTrackingService.calculateProgress(degreePlan);
 * console.log(`${progress.completedCredits}/${plan.totalCreditsRequired} credits completed`);
 * console.log(`Estimated graduation: ${progress.estimatedGraduation}`);
 * ```
 */
export class ProgressTrackingService {
  /**
   * Calculates comprehensive progress for a degree plan.
   * 
   * Performs a complete analysis of degree plan progress including credit
   * totals across all categories, remaining requirements, and projected
   * graduation timeline. This is the primary method for progress analysis.
   * 
   * The calculation includes:
   * - Completed credits (courses with 'completed' status)
   * - In-progress credits (courses with 'current' status)
   * - Planned credits (courses with 'planned' status)
   * - Category-specific progress analysis
   * - Graduation timeline estimation
   * 
   * @param plan - The degree plan to analyze for progress
   * @returns Comprehensive progress object with all metrics
   * 
   * @example
   * ```typescript
   * const progress = ProgressTrackingService.calculateProgress(myDegreePlan);
   * 
   * // Check overall progress
   * const completionRate = progress.completedCredits / myDegreePlan.totalCreditsRequired;
   * console.log(`Degree ${Math.round(completionRate * 100)}% complete`);
   * 
   * // Check category requirements
   * progress.categoryProgress.forEach(cat => {
   *   console.log(`${cat.category}: ${cat.completedCredits}/${cat.requiredCredits} credits`);
   * });
   * ```
   */
  public static calculateProgress(plan: DegreePlan): DegreePlanProgress {
    const completedCredits = this.calculateCompletedCredits(plan.courses);
    const inProgressCredits = this.calculateInProgressCredits(plan.courses);
    const plannedCredits = this.calculatePlannedCredits(plan.courses);
    const totalCredits = completedCredits + inProgressCredits + plannedCredits;
    const remainingCredits = Math.max(0, plan.totalCreditsRequired - completedCredits);

    const categoryProgress = this.calculateCategoryProgress(plan.courses, plan.creditRequirements);
    
    // Calculate estimated graduation date without circular dependency
    const estimatedGraduation = this.estimateGraduationDate(remainingCredits);

    return {
      totalCredits,
      completedCredits,
      inProgressCredits,
      plannedCredits,
      remainingCredits,
      categoryProgress,
      estimatedGraduation,
    };
  }

  /**
   * Calculates progress for specific course categories.
   * 
   * Analyzes progress within each degree requirement category (e.g., Core,
   * Major, Electives) to determine if students are meeting distribution
   * requirements. Essential for academic advising and course planning.
   * 
   * For each category, calculates:
   * - Completed credits vs required credits
   * - Progress percentage
   * - Remaining credits needed
   * - Course count metrics
   * 
   * @param courses - Array of all courses in the degree plan
   * @param creditRequirements - Array of credit requirements per category
   * @returns Array of progress objects for each category
   * 
   * @example
   * ```typescript
   * const categoryProgress = ProgressTrackingService.calculateCategoryProgress(
   *   courses, 
   *   creditRequirements
   * );
   * 
   * categoryProgress.forEach(category => {
   *   if (category.remainingCredits > 0) {
   *     console.log(`Still need ${category.remainingCredits} credits in ${category.category}`);
   *   }
   * });
   * ```
   */
  private static calculateCategoryProgress(
    courses: Course[], 
    creditRequirements: CreditRequirement[]
  ): CategoryProgress[] {
    const categoryProgress: CategoryProgress[] = [];

    for (const requirement of creditRequirements) {
      const categoryCompletedCredits = courses
        .filter(course => 
          course.category === requirement.category && 
          course.status === CourseStatus.COMPLETED
        )
        .reduce((sum, course) => sum + course.credits, 0);

      const categoryInProgressCredits = courses
        .filter(course => 
          course.category === requirement.category && 
          course.status === CourseStatus.IN_PROGRESS
        )
        .reduce((sum, course) => sum + course.credits, 0);

      const remaining = Math.max(0, requirement.creditsRequired - categoryCompletedCredits);
      const percentage = requirement.creditsRequired > 0 
        ? Math.min(100, (categoryCompletedCredits / requirement.creditsRequired) * 100)
        : 100;

      categoryProgress.push({
        category: requirement.category,
        required: requirement.creditsRequired,
        completed: categoryCompletedCredits,
        remaining,
        percentage: Math.round(percentage * 100) / 100, // Round to 2 decimal places
      });
    }

    return categoryProgress;
  }

  /**
   * Estimates graduation date based on remaining credits.
   * 
   * Projects when a student will complete their degree based on remaining
   * credit requirements and typical course load patterns. Uses semester
   * calendar assumptions and average credit hours per semester.
   * 
   * Algorithm:
   * 1. Calculate semesters needed (remaining credits ÷ average per semester)
   * 2. Determine next semester start based on current date
   * 3. Project forward using Fall/Spring semester pattern
   * 4. Format as human-readable date
   * 
   * Assumptions:
   * - 15 credit hours per semester (typical full-time load)
   * - Fall (September) and Spring (January) semester pattern
   * - 4-month semester duration
   * 
   * @param remainingCredits - Number of credits still needed for graduation
   * @returns Formatted graduation date string or completion message
   * 
   * @example
   * ```typescript
   * const graduation = ProgressTrackingService.estimateGraduationDate(30);
   * // Returns something like "May 2025" or "Already completed!"
   * ```
   */
  private static estimateGraduationDate(remainingCredits: number): string | undefined {
    if (remainingCredits === 0) {
      return 'Already completed!';
    }

    // Calculate remaining semesters needed
    const averageCreditsPerSemester = 15; // Typical full-time load
    const remainingSemesters = Math.ceil(remainingCredits / averageCreditsPerSemester);
    
    // Get current date and add semesters
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    
    // Determine next semester start
    let nextSemesterMonth: number;
    let nextSemesterYear = currentDate.getFullYear();
    
    if (currentMonth >= 0 && currentMonth <= 4) { // Jan-May: Next is Fall
      nextSemesterMonth = 8; // September
    } else if (currentMonth >= 5 && currentMonth <= 7) { // Jun-Aug: Next is Fall
      nextSemesterMonth = 8; // September
    } else { // Sep-Dec: Next is Spring
      nextSemesterMonth = 0; // January
      nextSemesterYear++;
    }

    // Add remaining semesters (assuming Fall/Spring pattern)
    const semestersToAdd = remainingSemesters - 1;
    const monthsToAdd = semestersToAdd * 4; // Approximate 4 months per semester
    
    const graduationDate = new Date(nextSemesterYear, nextSemesterMonth + monthsToAdd);
    
    return graduationDate.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });
  }

  /**
   * Calculates total completed credits.
   * 
   * Sums credit hours for all courses marked with 'completed' status.
   * These represent courses successfully finished with passing grades
   * that count toward degree requirements.
   * 
   * @param courses - Array of courses to analyze
   * @returns Total number of completed credit hours
   */
  private static calculateCompletedCredits(courses: Course[]): number {
    return courses
      .filter(course => course.status === CourseStatus.COMPLETED)
      .reduce((sum, course) => sum + course.credits, 0);
  }

  /**
   * Calculates total in-progress credits.
   * 
   * Sums credit hours for all courses marked with 'current' or 'in_progress'
   * status. These represent courses currently being taken that will count
   * toward degree requirements upon successful completion.
   * 
   * @param courses - Array of courses to analyze
   * @returns Total number of in-progress credit hours
   */
  private static calculateInProgressCredits(courses: Course[]): number {
    return courses
      .filter(course => course.status === CourseStatus.IN_PROGRESS)
      .reduce((sum, course) => sum + course.credits, 0);
  }

  /**
   * Calculates total planned credits.
   * 
   * Sums credit hours for all courses marked with 'planned' status.
   * These represent courses scheduled for future semesters but not
   * yet registered or completed.
   * 
   * @param courses - Array of courses to analyze
   * @returns Total number of planned credit hours
   */
  private static calculatePlannedCredits(courses: Course[]): number {
    return courses
      .filter(course => course.status === CourseStatus.PLANNED)
      .reduce((sum, course) => sum + course.credits, 0);
  }

  /**
   * Calculates GPA for completed courses.
   * 
   * Computes Grade Point Average using standard 4.0 scale calculations.
   * Only includes completed courses with valid grades. Uses credit-weighted
   * averaging where courses with more credits have proportionally more
   * impact on the final GPA.
   * 
   * GPA Formula:
   * GPA = Σ(grade_points × credit_hours) ÷ Σ(credit_hours)
   * 
   * Grade Scale:
   * - A: 4.0, B: 3.0, C: 2.0, D: 1.0, F: 0.0
   * - Plus/minus variations: +0.3/-0.3 (e.g., B+ = 3.3, B- = 2.7)
   * 
   * @param courses - Array of courses to include in GPA calculation
   * @returns Calculated GPA on 4.0 scale, or 0 if no graded courses
   * 
   * @example
   * ```typescript
   * const gpa = ProgressTrackingService.calculateGPA(completedCourses);
   * console.log(`Current GPA: ${gpa.toFixed(2)}`); // "Current GPA: 3.45"
   * ```
   */
  public static calculateGPA(courses: Course[]): number {
    const completedCoursesWithGrades = courses.filter(course => 
      course.status === CourseStatus.COMPLETED && 
      course.grade && 
      this.isValidGrade(course.grade)
    );

    if (completedCoursesWithGrades.length === 0) {
      return 0;
    }

    const totalQualityPoints = completedCoursesWithGrades.reduce((sum, course) => {
      const gradePoints = this.gradeToPoints(course.grade!);
      return sum + (gradePoints * course.credits);
    }, 0);

    const totalCredits = completedCoursesWithGrades.reduce((sum, course) => {
      return sum + course.credits;
    }, 0);

    return totalCredits > 0 ? totalQualityPoints / totalCredits : 0;
  }

  /**
   * Simulates GPA with planned courses and grades
   */
  public static simulateGPA(
    courses: Course[], 
    plannedGrades: { [courseId: string]: string }
  ): number {
    const coursesWithSimulatedGrades = courses.map(course => {
      if (course.status === CourseStatus.PLANNED && plannedGrades[course.id]) {
        return { ...course, grade: plannedGrades[course.id], status: CourseStatus.COMPLETED };
      }
      return course;
    });

    return this.calculateGPA(coursesWithSimulatedGrades);
  }

  /**
   * Gets courses that are currently available to take (prerequisites met)
   */
  public static getAvailableCourses(
    courses: Course[], 
    prerequisites: any[]
  ): Course[] {
    const completedCourseIds = new Set(
      courses
        .filter(course => course.status === CourseStatus.COMPLETED)
        .map(course => course.id)
    );

    return courses.filter(course => {
      if (course.status !== CourseStatus.AVAILABLE && course.status !== CourseStatus.PLANNED) {
        return false;
      }

      // Check if all prerequisites are completed
      const coursePrereqs = prerequisites.filter(prereq => prereq.courseId === course.id);
      return coursePrereqs.every(prereq => completedCourseIds.has(prereq.prerequisiteCourseId));
    });
  }

  /**
   * Gets courses that are blocked by unmet prerequisites
   */
  public static getBlockedCourses(
    courses: Course[], 
    prerequisites: any[]
  ): Course[] {
    const completedCourseIds = new Set(
      courses
        .filter(course => course.status === CourseStatus.COMPLETED)
        .map(course => course.id)
    );

    return courses.filter(course => {
      if (course.status === CourseStatus.COMPLETED || course.status === CourseStatus.IN_PROGRESS) {
        return false;
      }

      // Check if any prerequisites are not completed
      const coursePrereqs = prerequisites.filter(prereq => prereq.courseId === course.id);
      return coursePrereqs.some(prereq => !completedCourseIds.has(prereq.prerequisiteCourseId));
    });
  }

  /**
   * Generates progress warnings and recommendations
   */
  public static generateProgressWarnings(plan: DegreePlan): string[] {
    const warnings: string[] = [];
    const progress = this.calculateProgress(plan);

    // Check overall progress
    if (progress.completedCredits === 0) {
      warnings.push('No courses completed yet. Consider starting with foundational courses.');
    }

    // Check category progress
    progress.categoryProgress.forEach(categoryProg => {
      if (categoryProg.completed === 0 && categoryProg.required > 0) {
        warnings.push(`No ${categoryProg.category.replace('_', ' ')} courses completed yet.`);
      } else if (categoryProg.percentage < 25 && categoryProg.required > 0) {
        warnings.push(`Low progress in ${categoryProg.category.replace('_', ' ')} (${Math.round(categoryProg.percentage)}%).`);
      }
    });

    // Check for courses with no prerequisites (good starting points)
    const availableCourses = this.getAvailableCourses(plan.courses, plan.prerequisites);
    if (availableCourses.length === 0) {
      warnings.push('No courses currently available. Check prerequisite mappings.');
    }

    // Check for very high credit semesters (if semester planning is implemented)
    const plannedCourses = plan.courses.filter(course => course.status === CourseStatus.PLANNED);
    if (plannedCourses.length > 6) {
      warnings.push('Consider spreading planned courses across multiple semesters.');
    }

    return warnings;
  }

  /**
   * Converts letter grade to grade points
   */
  private static gradeToPoints(grade: string): number {
    const gradeMap: { [grade: string]: number } = {
      'A+': 4.0, 'A': 4.0, 'A-': 3.7,
      'B+': 3.3, 'B': 3.0, 'B-': 2.7,
      'C+': 2.3, 'C': 2.0, 'C-': 1.7,
      'D+': 1.3, 'D': 1.0, 'D-': 0.7,
      'F': 0.0
    };

    return gradeMap[grade.toUpperCase()] || 0.0;
  }

  /**
   * Validates if a grade is valid according to standard grading scale.
   * 
   * Checks if the provided grade string matches accepted letter grade
   * formats. Used for input validation when entering course grades
   * to ensure GPA calculations are accurate.
   * 
   * @param grade - Grade string to validate
   * @returns True if grade is valid, false otherwise
   */
  private static isValidGrade(grade: string): boolean {
    const validGrades = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'];
    return validGrades.includes(grade.toUpperCase());
  }

  /**
   * Gets intelligent course recommendations for next semester enrollment.
   * 
   * Analyzes degree plan progress and applies academic prioritization logic
   * to suggest optimal course selections. Balances degree requirements,
   * prerequisite chains, and credit load constraints to maximize progress
   * toward graduation.
   * 
   * Recommendation Algorithm:
   * 1. Find all available courses (prerequisites met)
   * 2. Prioritize by category completion percentage (lowest first)
   * 3. Prioritize core courses over electives
   * 4. Consider credit distribution for balanced load
   * 5. Respect maximum credit hour limit
   * 
   * @param plan - The degree plan to analyze for recommendations
   * @param maxCredits - Maximum credit hours for semester (default: 18)
   * @returns Array of recommended courses for optimal progress
   * 
   * @example
   * ```typescript
   * const recommendations = ProgressTrackingService.getNextCourseRecommendations(
   *   degreePlan,
   *   15  // 15 credit hour limit
   * );
   * 
   * console.log('Recommended courses for next semester:');
   * recommendations.forEach(course => {
   *   console.log(`${course.code}: ${course.name} (${course.credits} credits)`);
   * });
   * ```
   */
  public static getNextCourseRecommendations(
    plan: DegreePlan, 
    maxCredits: number = 18
  ): Course[] {
    const availableCourses = this.getAvailableCourses(plan.courses, plan.prerequisites);
    const progress = this.calculateProgress(plan);

    // Prioritize courses based on:
    // 1. Categories with lowest completion percentage
    // 2. Core courses over electives
    // 3. Courses with no dependent courses last (can be delayed)

    const prioritizedCourses = availableCourses.sort((a, b) => {
      // Get category progress for both courses
      const aCategoryProgress = progress.categoryProgress.find(cp => cp.category === a.category);
      const bCategoryProgress = progress.categoryProgress.find(cp => cp.category === b.category);

      const aProgress = aCategoryProgress?.percentage || 0;
      const bProgress = bCategoryProgress?.percentage || 0;

      // Prioritize categories with lower completion
      if (aProgress !== bProgress) {
        return aProgress - bProgress;
      }

      // Prioritize core courses
      if (a.category === CourseCategory.CORE && b.category !== CourseCategory.CORE) {
        return -1;
      }
      if (b.category === CourseCategory.CORE && a.category !== CourseCategory.CORE) {
        return 1;
      }

      // Prioritize by credits (take higher credit courses first)
      return b.credits - a.credits;
    });

    // Select courses up to credit limit
    const recommendations: Course[] = [];
    let totalCredits = 0;

    for (const course of prioritizedCourses) {
      if (totalCredits + course.credits <= maxCredits) {
        recommendations.push(course);
        totalCredits += course.credits;
      }
    }

    return recommendations;
  }
}
