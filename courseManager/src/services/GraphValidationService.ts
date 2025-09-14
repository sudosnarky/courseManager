/**
 * @fileoverview Graph validation and cycle detection for course prerequisites.
 * 
 * Provides algorithms for validating prerequisite relationships between courses,
 * detecting circular dependencies, and ensuring degree plan consistency.
 * Uses depth-first search and graph theory algorithms for efficient validation.
 * 
 * Key Features:
 * - Cycle detection in prerequisite graphs
 * - Prerequisite validation before adding relationships  
 * - Dependency analysis and impact assessment
 * - Topological sorting for course ordering
 * - Graph layout calculation for visualization
 * 
 * @author Course Manager Team
 * @version 1.0.0
 */

import { Course, Prerequisite, CycleDetectionResult, GraphNode, GraphEdge } from '../models/types';

/**
 * Service class for validating course prerequisite graphs.
 * 
 * Implements graph algorithms to ensure prerequisite relationships are valid
 * and don't create impossible graduation scenarios through circular dependencies.
 * All methods are static as the service maintains no state between operations.
 * 
 * Mathematical Background:
 * - Represents courses as graph vertices
 * - Prerequisites as directed edges (prerequisite -> course)
 * - Uses DFS for cycle detection in O(V+E) time complexity
 * - Implements topological sorting for course ordering
 * 
 * @example
 * ```typescript
 * const result = GraphValidationService.detectCycles(courses, prerequisites);
 * if (result.hasCycle) {
 *   console.log('Circular dependency detected:', result.cycleNodes);
 * }
 * ```
 */
export class GraphValidationService {
  /**
   * Detects cycles in the prerequisite graph using depth-first search.
   * 
   * A cycle in a prerequisite graph makes it impossible for a student to
   * complete their degree, as courses would depend on each other in a loop.
   * This method uses the white-gray-black DFS coloring algorithm for detection.
   * 
   * Algorithm:
   * 1. Build adjacency list representation of the graph
   * 2. Perform DFS from each unvisited node
   * 3. Track recursion stack to detect back edges (cycles)
   * 4. Return cycle path if found
   * 
   * Time Complexity: O(V + E) where V = courses, E = prerequisites
   * Space Complexity: O(V) for recursion stack and visited tracking
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @returns Result object indicating if cycle exists and which courses are involved
   * 
   * @example
   * ```typescript
   * const courses = [courseA, courseB, courseC];
   * const prereqs = [
   *   { courseId: 'B', prerequisiteCourseId: 'A' },
   *   { courseId: 'C', prerequisiteCourseId: 'B' },
   *   { courseId: 'A', prerequisiteCourseId: 'C' }  // Creates cycle!
   * ];
   * const result = GraphValidationService.detectCycles(courses, prereqs);
   * // result.hasCycle === true
   * // result.cycleNodes === ['A', 'B', 'C']
   * ```
   */
  public static detectCycles(courses: Course[], prerequisites: Prerequisite[]): CycleDetectionResult {
    const graph = this.buildAdjacencyList(courses, prerequisites);
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const path: string[] = [];

    for (const courseId of Object.keys(graph)) {
      if (!visited.has(courseId)) {
        const result = this.dfsDetectCycle(courseId, graph, visited, recursionStack, path);
        if (result.hasCycle) {
          return result;
        }
      }
    }

    return {
      hasCycle: false,
      message: 'No cycles detected in prerequisite graph.',
    };
  }

  /**
   * Validates if adding a new prerequisite would create a cycle.
   * 
   * Before adding a prerequisite relationship, this method checks if it would
   * create a circular dependency. This prevents invalid graph states and
   * provides immediate feedback to users during course planning.
   * 
   * The validation works by temporarily adding the proposed prerequisite
   * to the graph and running cycle detection on the modified graph.
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Current prerequisite relationships
   * @param fromCourseId - ID of the prerequisite course
   * @param toCourseId - ID of the course that requires the prerequisite
   * @returns Result indicating if the new prerequisite is valid
   * 
   * @example
   * ```typescript
   * const isValid = GraphValidationService.validateNewPrerequisite(
   *   courses, 
   *   prerequisites,
   *   'MATH101',  // prerequisite
   *   'PHYS201'   // course
   * );
   * if (isValid.hasCycle) {
   *   alert('Cannot add prerequisite: would create circular dependency');
   * }
   * ```
   */
  public static validateNewPrerequisite(
    courses: Course[],
    prerequisites: Prerequisite[],
    fromCourseId: string,
    toCourseId: string
  ): CycleDetectionResult {
    // Create a temporary prerequisite to test
    const tempPrerequisite: Prerequisite = {
      id: 'temp',
      courseId: toCourseId,
      prerequisiteCourseId: fromCourseId,
      type: 'required' as any,
    };

    const testPrerequisites = [...prerequisites, tempPrerequisite];
    return this.detectCycles(courses, testPrerequisites);
  }

  /**
   * Gets all courses that depend on a given course (directly or indirectly).
   * 
   * This method finds all courses in the degree plan that have the specified
   * course as a prerequisite, either directly or through a chain of dependencies.
   * Useful for impact analysis when considering dropping or changing a course.
   * 
   * Uses depth-first search to traverse the dependency graph starting from
   * the given course and following all outgoing edges to dependent courses.
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships  
   * @param courseId - ID of the course to find dependents for
   * @returns Array of course IDs that depend on the given course
   * 
   * @example
   * ```typescript
   * const dependents = GraphValidationService.getDependentCourses(
   *   courses, 
   *   prerequisites, 
   *   'MATH101'
   * );
   * // Returns ['PHYS201', 'CHEM301'] if these courses require MATH101
   * ```
   */
  public static getDependentCourses(
    courses: Course[],
    prerequisites: Prerequisite[],
    courseId: string
  ): string[] {
    const graph = this.buildAdjacencyList(courses, prerequisites);
    const dependents = new Set<string>();
    
    this.dfsGetDependents(courseId, graph, dependents);
    
    return Array.from(dependents);
  }

  /**
   * Gets all prerequisites for a course (directly or indirectly).
   * 
   * Traverses the prerequisite chain backwards to find all courses that must
   * be completed before the target course. This includes immediate prerequisites
   * and their prerequisites recursively, forming the complete dependency tree.
   * 
   * Uses a reverse adjacency list representation where edges point from
   * courses to their prerequisites, then performs DFS traversal.
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @param courseId - ID of the course to find prerequisites for
   * @returns Array of course IDs that are prerequisites for the given course
   * 
   * @example
   * ```typescript
   * const prereqs = GraphValidationService.getAllPrerequisites(
   *   courses, 
   *   prerequisites, 
   *   'PHYS401'
   * );
   * // Returns ['MATH101', 'MATH201', 'PHYS201', 'PHYS301'] - complete chain
   * ```
   */
  public static getAllPrerequisites(
    courses: Course[],
    prerequisites: Prerequisite[],
    courseId: string
  ): string[] {
    const reverseGraph = this.buildReverseAdjacencyList(courses, prerequisites);
    const prereqs = new Set<string>();
    
    this.dfsGetPrerequisites(courseId, reverseGraph, prereqs);
    
    return Array.from(prereqs);
  }

  /**
   * Performs topological sort to determine optimal course ordering.
   * 
   * Implements Kahn's algorithm for topological sorting, which produces a linear
   * ordering of courses that respects all prerequisite constraints. Courses with
   * no prerequisites appear first, followed by their dependents.
   * 
   * This ordering is essential for:
   * - Semester planning and course sequencing
   * - Validating graduation requirements
   * - Detecting impossible degree plans
   * 
   * Algorithm Steps:
   * 1. Calculate in-degree (number of prerequisites) for each course
   * 2. Add courses with zero in-degree to processing queue
   * 3. Process each course, reducing in-degree of its dependents  
   * 4. Add newly zero-degree courses to queue
   * 5. Repeat until all courses processed
   * 
   * Time Complexity: O(V + E) where V = courses, E = prerequisites
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @returns Array of course IDs in topologically sorted order
   * 
   * @example
   * ```typescript
   * const ordering = GraphValidationService.topologicalSort(courses, prereqs);
   * // Returns ['MATH101', 'ENGL101', 'MATH201', 'PHYS201', ...]
   * // Earlier courses have no prerequisites or only prerequisites from earlier in list
   * ```
   */
  public static topologicalSort(courses: Course[], prerequisites: Prerequisite[]): string[] {
    const graph = this.buildAdjacencyList(courses, prerequisites);
    const inDegree = new Map<string, number>();
    const result: string[] = [];
    
    // Initialize in-degree for all courses
    courses.forEach(course => inDegree.set(course.id, 0));
    
    // Calculate in-degree for each course
    prerequisites.forEach(prereq => {
      const current = inDegree.get(prereq.courseId) || 0;
      inDegree.set(prereq.courseId, current + 1);
    });
    
    // Find courses with no prerequisites
    const queue: string[] = [];
    inDegree.forEach((degree, courseId) => {
      if (degree === 0) {
        queue.push(courseId);
      }
    });
    
    // Process courses
    while (queue.length > 0) {
      const courseId = queue.shift()!;
      result.push(courseId);
      
      // Reduce in-degree for dependent courses
      const dependents = graph[courseId] || [];
      dependents.forEach(dependentId => {
        const currentDegree = inDegree.get(dependentId) || 0;
        const newDegree = currentDegree - 1;
        inDegree.set(dependentId, newDegree);
        
        if (newDegree === 0) {
          queue.push(dependentId);
        }
      });
    }
    
    return result;
  }

  /**
   * Suggests optimal semester placement for courses.
   * 
   * Creates a suggested course schedule that respects prerequisite constraints
   * while balancing credit loads across semesters. Uses topological ordering
   * as the foundation and applies credit hour limits to distribute courses.
   * 
   * The algorithm places courses as early as possible while respecting:
   * - Prerequisite relationships (from topological sort)
   * - Maximum credit hours per semester limit
   * - Natural progression through the degree plan
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @param maxCreditsPerSemester - Maximum credit hours allowed per semester (default: 18)
   * @returns Object mapping semester numbers to arrays of courses
   * 
   * @example
   * ```typescript
   * const schedule = GraphValidationService.suggestSemesterPlacement(
   *   courses, 
   *   prerequisites, 
   *   15  // 15 credit hours max per semester
   * );
   * // Returns: { 1: [courseA, courseB], 2: [courseC], 3: [courseD, courseE] }
   * ```
   */
  public static suggestSemesterPlacement(
    courses: Course[],
    prerequisites: Prerequisite[],
    maxCreditsPerSemester: number = 18
  ): { [semester: number]: Course[] } {
    const sortedCourseIds = this.topologicalSort(courses, prerequisites);
    const courseMap = new Map(courses.map(c => [c.id, c]));
    const placement: { [semester: number]: Course[] } = {};
    
    let currentSemester = 1;
    let currentCredits = 0;
    
    for (const courseId of sortedCourseIds) {
      const course = courseMap.get(courseId);
      if (!course) continue;
      
      // Check if adding this course would exceed credit limit
      if (currentCredits + course.credits > maxCreditsPerSemester) {
        currentSemester++;
        currentCredits = 0;
      }
      
      if (!placement[currentSemester]) {
        placement[currentSemester] = [];
      }
      
      placement[currentSemester].push(course);
      currentCredits += course.credits;
    }
    
    return placement;
  }

  /**
   * Converts courses and prerequisites to graph nodes and edges for visualization.
   * 
   * Creates a structured representation of the course dependency graph suitable
   * for visual rendering in graph visualization libraries. Automatically calculates
   * optimal positioning using level-based layout based on prerequisite depth.
   * 
   * The layout algorithm:
   * 1. Uses topological sort to determine course ordering
   * 2. Calculates depth levels based on longest prerequisite chain
   * 3. Groups courses by level and distributes horizontally
   * 4. Creates edges for all prerequisite relationships
   * 
   * Positioning Strategy:
   * - Y-coordinate represents prerequisite depth (level)
   * - X-coordinate distributes courses within each level
   * - Higher levels (more prerequisites) appear lower on screen
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @returns Object containing positioned nodes and edges for graph visualization
   * 
   * @example
   * ```typescript
   * const layout = GraphValidationService.createGraphLayout(courses, prerequisites);
   * // Returns: {
   * //   nodes: [{ id: 'MATH101', course: {...}, x: 100, y: 50, level: 0 }, ...],
   * //   edges: [{ id: 'MATH101-PHYS201', from: 'MATH101', to: 'PHYS201', type: 'required' }, ...]
   * // }
   * ```
   */
  public static createGraphLayout(
    courses: Course[],
    prerequisites: Prerequisite[]
  ): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    
    // Create nodes with automatic positioning
    const sortedCourseIds = this.topologicalSort(courses, prerequisites);
    const levels = this.calculateCourseLevels(courses, prerequisites);
    
    const levelGroups: { [level: number]: string[] } = {};
    sortedCourseIds.forEach(courseId => {
      const level = levels.get(courseId) || 0;
      if (!levelGroups[level]) {
        levelGroups[level] = [];
      }
      levelGroups[level].push(courseId);
    });
    
    const courseMap = new Map(courses.map(c => [c.id, c]));
    
    Object.entries(levelGroups).forEach(([levelStr, courseIds]) => {
      const level = parseInt(levelStr);
      const y = level * 120 + 50; // Vertical spacing
      
      courseIds.forEach((courseId, index) => {
        const course = courseMap.get(courseId);
        if (course) {
          nodes.push({
            id: courseId,
            course,
            x: index * 150 + 100, // Horizontal spacing
            y,
            level,
          });
        }
      });
    });
    
    // Create edges
    prerequisites.forEach(prereq => {
      edges.push({
        id: `${prereq.prerequisiteCourseId}-${prereq.courseId}`,
        from: prereq.prerequisiteCourseId,
        to: prereq.courseId,
        type: prereq.type,
      });
    });
    
    return { nodes, edges };
  }

  // PRIVATE HELPER METHODS

  /**
   * Builds an adjacency list representation of the prerequisite graph.
   * 
   * Creates a mapping from each course ID to an array of courses that depend on it.
   * This forward graph representation is used for cycle detection and finding
   * dependent courses through depth-first search traversal.
   * 
   * @param courses - Array of all courses to include in the graph
   * @param prerequisites - Array of prerequisite relationships
   * @returns Object mapping course IDs to arrays of dependent course IDs
   */
  private static buildAdjacencyList(
    courses: Course[],
    prerequisites: Prerequisite[]
  ): { [courseId: string]: string[] } {
    const graph: { [courseId: string]: string[] } = {};
    
    // Initialize with all courses
    courses.forEach(course => {
      graph[course.id] = [];
    });
    
    // Add edges (from prerequisite to dependent course)
    prerequisites.forEach(prereq => {
      if (!graph[prereq.prerequisiteCourseId]) {
        graph[prereq.prerequisiteCourseId] = [];
      }
      graph[prereq.prerequisiteCourseId].push(prereq.courseId);
    });
    
    return graph;
  }

  /**
   * Builds a reverse adjacency list representation of the prerequisite graph.
   * 
   * Creates a mapping from each course ID to an array of its prerequisites.
   * This reverse graph representation is used for finding all prerequisites
   * of a course through backward traversal.
   * 
   * @param courses - Array of all courses to include in the graph  
   * @param prerequisites - Array of prerequisite relationships
   * @returns Object mapping course IDs to arrays of prerequisite course IDs
   */
  private static buildReverseAdjacencyList(
    courses: Course[],
    prerequisites: Prerequisite[]
  ): { [courseId: string]: string[] } {
    const graph: { [courseId: string]: string[] } = {};
    
    // Initialize with all courses
    courses.forEach(course => {
      graph[course.id] = [];
    });
    
    // Add reverse edges (from dependent course to prerequisite)
    prerequisites.forEach(prereq => {
      if (!graph[prereq.courseId]) {
        graph[prereq.courseId] = [];
      }
      graph[prereq.courseId].push(prereq.prerequisiteCourseId);
    });
    
    return graph;
  }

  /**
   * Depth-first search implementation for cycle detection using recursion stack.
   * 
   * Implements the white-gray-black coloring algorithm where:
   * - White: Unvisited node
   * - Gray: Currently in recursion stack (being processed)
   * - Black: Finished processing (visited)
   * 
   * A back edge to a gray node indicates a cycle in the directed graph.
   * 
   * @param courseId - Current course being processed
   * @param graph - Adjacency list representation of the graph
   * @param visited - Set of courses that have been fully processed
   * @param recursionStack - Set of courses currently in the recursion stack
   * @param path - Current path being explored (for cycle reporting)
   * @returns Result indicating if cycle found and cycle details
   */
  private static dfsDetectCycle(
    courseId: string,
    graph: { [courseId: string]: string[] },
    visited: Set<string>,
    recursionStack: Set<string>,
    path: string[]
  ): CycleDetectionResult {
    visited.add(courseId);
    recursionStack.add(courseId);
    path.push(courseId);

    const neighbors = graph[courseId] || [];
    for (const neighborId of neighbors) {
      if (!visited.has(neighborId)) {
        const result = this.dfsDetectCycle(neighborId, graph, visited, recursionStack, path);
        if (result.hasCycle) {
          return result;
        }
      } else if (recursionStack.has(neighborId)) {
        // Found a cycle
        const cycleStart = path.indexOf(neighborId);
        const cycleNodes = path.slice(cycleStart);
        cycleNodes.push(neighborId); // Complete the cycle
        
        return {
          hasCycle: true,
          cycleNodes,
          message: `Cycle detected: ${cycleNodes.join(' → ')}`,
        };
      }
    }

    recursionStack.delete(courseId);
    path.pop();
    return { hasCycle: false, message: '' };
  }

  /**
   * Depth-first search to find all courses dependent on a given course.
   * 
   * Traverses the graph starting from the specified course and follows
   * all outgoing edges to find courses that directly or indirectly depend
   * on it through prerequisite chains.
   * 
   * @param courseId - Starting course to find dependents for
   * @param graph - Adjacency list representation (prerequisite -> dependents)
   * @param dependents - Set to accumulate all dependent course IDs
   */
  private static dfsGetDependents(
    courseId: string,
    graph: { [courseId: string]: string[] },
    dependents: Set<string>
  ): void {
    const neighbors = graph[courseId] || [];
    for (const neighborId of neighbors) {
      if (!dependents.has(neighborId)) {
        dependents.add(neighborId);
        this.dfsGetDependents(neighborId, graph, dependents);
      }
    }
  }

  /**
   * Depth-first search to find all prerequisites for a given course.
   * 
   * Traverses the reverse graph starting from the specified course and
   * follows all incoming edges to find courses that are direct or indirect
   * prerequisites through the prerequisite chain.
   * 
   * @param courseId - Starting course to find prerequisites for
   * @param reverseGraph - Reverse adjacency list (course -> prerequisites)
   * @param prerequisites - Set to accumulate all prerequisite course IDs
   */
  private static dfsGetPrerequisites(
    courseId: string,
    reverseGraph: { [courseId: string]: string[] },
    prerequisites: Set<string>
  ): void {
    const neighbors = reverseGraph[courseId] || [];
    for (const neighborId of neighbors) {
      if (!prerequisites.has(neighborId)) {
        prerequisites.add(neighborId);
        this.dfsGetPrerequisites(neighborId, reverseGraph, prerequisites);
      }
    }
  }

  /**
   * Calculates the depth level of each course based on prerequisite chains.
   * 
   * Determines how many prerequisite layers deep each course is, where:
   * - Level 0: Courses with no prerequisites
   * - Level 1: Courses depending only on level 0 courses
   * - Level n: Courses depending on level n-1 courses
   * 
   * This creates a hierarchical structure useful for visualization layout
   * and understanding the complexity of prerequisite relationships.
   * 
   * Uses dynamic programming with memoization to efficiently calculate levels
   * by recursively finding the maximum prerequisite level + 1.
   * 
   * @param courses - Array of all courses in the degree plan
   * @param prerequisites - Array of prerequisite relationships
   * @returns Map of course IDs to their calculated depth levels
   */
  private static calculateCourseLevels(
    courses: Course[],
    prerequisites: Prerequisite[]
  ): Map<string, number> {
    const graph = this.buildReverseAdjacencyList(courses, prerequisites);
    const levels = new Map<string, number>();
    const visited = new Set<string>();

    /**
     * Recursive helper function to calculate level using memoization.
     * 
     * @param courseId - Course to calculate level for
     * @returns The calculated level for the course
     */
    const dfs = (courseId: string): number => {
      if (visited.has(courseId)) {
        return levels.get(courseId) || 0;
      }

      visited.add(courseId);
      const prereqs = graph[courseId] || [];
      
      // Base case: courses with no prerequisites are at level 0
      if (prereqs.length === 0) {
        levels.set(courseId, 0);
        return 0;
      }

      // Level is maximum prerequisite level + 1
      const maxPrereqLevel = Math.max(...prereqs.map(dfs));
      const level = maxPrereqLevel + 1;
      levels.set(courseId, level);
      return level;
    };

    // Calculate levels for all courses
    courses.forEach(course => {
      if (!visited.has(course.id)) {
        dfs(course.id);
      }
    });

    return levels;
  }
}
