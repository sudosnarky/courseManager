import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, Alert } from 'react-native';
import { Card, Title, Text, Button, Dialog, Portal, List, FAB } from 'react-native-paper';
import Svg, { Circle, Line, Text as SvgText, Defs, Marker, Polygon } from 'react-native-svg';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { GraphValidationService } from '../services/GraphValidationService';
import { CourseStatus, Prerequisite, PrerequisiteType, Course } from '../models/types';

const { width, height } = Dimensions.get('window');

interface PrerequisiteSelectionState {
  isVisible: boolean;
  selectedCourse: Course | null;
  availableCourses: Course[];
}

interface ActionMenuState {
  isVisible: boolean;
  selectedCourse: Course | null;
}

export default function GraphViewScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { planId } = route.params as { planId: string };
  const { state, addPrerequisite, removePrerequisite } = useApp();
  const [prerequisiteDialog, setPrerequisiteDialog] = useState<PrerequisiteSelectionState>({
    isVisible: false,
    selectedCourse: null,
    availableCourses: []
  });
  const [actionMenuDialog, setActionMenuDialog] = useState<ActionMenuState>({
    isVisible: false,
    selectedCourse: null
  });
  
  const plan = state.degreePlans.find(p => p.id === planId);
  
  if (!plan) {
    return (
      <View style={styles.centered}>
        <Text>Plan not found</Text>
      </View>
    );
  }

  const { nodes, edges } = GraphValidationService.createGraphLayout(plan.courses, plan.prerequisites);
  const cycleResult = GraphValidationService.detectCycles(plan.courses, plan.prerequisites);

  const handleNodePress = (course: Course) => {
    // Show action menu instead of directly opening prerequisite dialog
    setActionMenuDialog({
      isVisible: true,
      selectedCourse: course
    });
  };

  const handleSetPrerequisites = (course: Course) => {
    // Close action menu and open prerequisite dialog
    setActionMenuDialog({ isVisible: false, selectedCourse: null });
    
    // Get courses that can be prerequisites (all other courses in the plan)
    const availableCourses = plan.courses.filter(c => 
      c.id !== course.id && // Can't be prerequisite to itself
      !plan.prerequisites.some(p => 
        p.courseId === course.id && p.prerequisiteCourseId === c.id
      ) // Don't show courses that are already prerequisites
    );

    setPrerequisiteDialog({
      isVisible: true,
      selectedCourse: course,
      availableCourses
    });
  };

  const handleEditCourse = (course: Course) => {
    // Close action menu and navigate to edit course screen
    setActionMenuDialog({ isVisible: false, selectedCourse: null });
    (navigation as any).navigate('EditCourse', { 
      planId: planId, 
      courseId: course.id,
      mode: 'edit' 
    });
  };

  const addPrerequisiteRelation = async (prerequisiteCourseId: string) => {
    if (!prerequisiteDialog.selectedCourse) return;

    // Check if this would create a cycle
    const tempPrerequisites = [...plan.prerequisites, {
      id: `temp_${Date.now()}`,
      courseId: prerequisiteDialog.selectedCourse.id,
      prerequisiteCourseId,
      type: PrerequisiteType.REQUIRED
    }];

    const cycleCheck = GraphValidationService.detectCycles(plan.courses, tempPrerequisites);
    if (cycleCheck.hasCycle) {
      Alert.alert(
        'Cycle Detected',
        'Adding this prerequisite would create a circular dependency. Please choose a different prerequisite.',
        [{ text: 'OK' }]
      );
      return;
    }

    const newPrerequisite: Prerequisite = {
      id: `prereq_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      courseId: prerequisiteDialog.selectedCourse.id,
      prerequisiteCourseId,
      type: PrerequisiteType.REQUIRED
    };

    try {
      await addPrerequisite(planId, newPrerequisite);
      setPrerequisiteDialog({ isVisible: false, selectedCourse: null, availableCourses: [] });
    } catch (error) {
      Alert.alert('Error', 'Failed to add prerequisite');
    }
  };

  const removePrerequisiteRelation = async (prerequisiteId: string) => {
    try {
      await removePrerequisite(planId, prerequisiteId);
    } catch (error) {
      Alert.alert('Error', 'Failed to remove prerequisite');
    }
  };

  const showPrerequisitesForCourse = (course: Course) => {
    const prerequisites = plan.prerequisites.filter(p => p.courseId === course.id);
    if (prerequisites.length === 0) {
      Alert.alert('Prerequisites', `${course.code} has no prerequisites.`);
      return;
    }

    const prereqNames = prerequisites.map(p => {
      const prereqCourse = plan.courses.find(c => c.id === p.prerequisiteCourseId);
      return prereqCourse ? `${prereqCourse.code} - ${prereqCourse.name}` : 'Unknown Course';
    });

    Alert.alert(
      `Prerequisites for ${course.code}`,
      prereqNames.join('\n'),
      [
        { text: 'Remove All', onPress: () => {
          prerequisites.forEach(p => removePrerequisiteRelation(p.id));
        }, style: 'destructive' },
        { text: 'OK' }
      ]
    );
  };

  // Simple node color mapping based on course status
  const getNodeColor = (status: CourseStatus) => {
    switch (status) {
      case CourseStatus.COMPLETED:
        return '#4CAF50'; // Green
      case CourseStatus.IN_PROGRESS:
        return '#FF9800'; // Orange
      case CourseStatus.PLANNED:
        return '#2196F3'; // Blue
      default:
        return '#9E9E9E'; // Grey
    }
  };

  const renderGraph = () => {
    if (nodes.length === 0) {
      return (
        <View style={styles.emptyGraph}>
          <Text>No courses to display</Text>
          <Text>Add courses to see the prerequisite graph</Text>
        </View>
      );
    }

    // Calculate SVG dimensions
    const maxX = Math.max(...nodes.map(n => n.x)) + 100;
    const maxY = Math.max(...nodes.map(n => n.y)) + 100;
    const svgWidth = Math.max(width - 32, maxX);
    const svgHeight = Math.max(400, maxY);

    return (
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.graphContainer}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <Svg width={svgWidth} height={svgHeight}>
            {/* Render edges first */}
            {edges.map(edge => {
              const fromNode = nodes.find(n => n.id === edge.from);
              const toNode = nodes.find(n => n.id === edge.to);
              
              if (!fromNode || !toNode) return null;
              
              return (
                <Line
                  key={edge.id}
                  x1={fromNode.x + 40} // Offset for node radius
                  y1={fromNode.y + 20}
                  x2={toNode.x + 40}
                  y2={toNode.y + 20}
                  stroke="#666"
                  strokeWidth="2"
                  markerEnd="url(#arrowhead)"
                />
              );
            })}
            
            {/* Render nodes */}
            {nodes.map(node => (
              <React.Fragment key={node.id}>
                <Circle
                  cx={node.x + 40}
                  cy={node.y + 20}
                  r="35"
                  fill={getNodeColor(node.course.status)}
                  stroke="#333"
                  strokeWidth="3"
                  onPress={() => handleNodePress(node.course)}
                  onLongPress={() => showPrerequisitesForCourse(node.course)}
                />
                <SvgText
                  x={node.x + 40}
                  y={node.y + 12}
                  fontSize="11"
                  fill="white"
                  textAnchor="middle"
                  fontWeight="bold"
                  onPress={() => handleNodePress(node.course)}
                >
                  {node.course.code}
                </SvgText>
                <SvgText
                  x={node.x + 40}
                  y={node.y + 28}
                  fontSize="9"
                  fill="white"
                  textAnchor="middle"
                  onPress={() => handleNodePress(node.course)}
                >
                  {node.course.credits}cr
                </SvgText>
              </React.Fragment>
            ))}
            
            {/* Arrow marker definition */}
            <Defs>
              <Marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <Polygon
                  points="0 0, 10 3.5, 0 7"
                  fill="#666"
                />
              </Marker>
            </Defs>
          </Svg>
        </ScrollView>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      {cycleResult.hasCycle && (
        <Card style={[styles.card, styles.errorCard]}>
          <Card.Content>
            <Title>⚠️ Cycle Detected</Title>
            <Text>{cycleResult.message}</Text>
          </Card.Content>
        </Card>
      )}

      <Card style={styles.card}>
        <Card.Content>
          <Title>Legend</Title>
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#4CAF50' }]} />
              <Text>Completed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#FF9800' }]} />
              <Text>In Progress</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#2196F3' }]} />
              <Text>Planned</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#9E9E9E' }]} />
              <Text>Available</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.graphCard}>
        <Card.Content>
          <Title>Prerequisite Graph - Interactive</Title>
          <Text style={styles.graphDescription}>
            Tap nodes to add prerequisites • Long press to view/remove prerequisites • Scroll and pan to explore
          </Text>
        </Card.Content>
        {renderGraph()}
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Graph Statistics</Title>
          <Text>Total Courses: {plan.courses.length}</Text>
          <Text>Prerequisites: {plan.prerequisites.length}</Text>
          <Text>Graph is Valid: {cycleResult.hasCycle ? 'No' : 'Yes'}</Text>
        </Card.Content>
        <Card.Actions>
          <Button onPress={() => {
            // Graph layout optimization feature temporarily disabled
            Alert.alert('Feature Coming Soon', 'Auto-arrange functionality will be available in a future update.');
          }}>
            Auto Arrange
          </Button>
          <Button onPress={() => {
            // Semester view feature temporarily disabled
            Alert.alert('Feature Coming Soon', 'Semester view will be available in a future update.');
          }}>
            Semester View
          </Button>
        </Card.Actions>
      </Card>

      {/* Action Menu Dialog */}
      <Portal>
        <Dialog 
          visible={actionMenuDialog.isVisible} 
          onDismiss={() => setActionMenuDialog({ isVisible: false, selectedCourse: null })}
          style={styles.dialog}
        >
          <Dialog.Title>
            {actionMenuDialog.selectedCourse?.code} - {actionMenuDialog.selectedCourse?.name}
          </Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              What would you like to do with this course?
            </Text>
            <List.Item
              title="Set Prerequisites"
              description="Add courses that must be completed before this one"
              left={(props) => <List.Icon {...props} icon="arrow-left" />}
              onPress={() => actionMenuDialog.selectedCourse && handleSetPrerequisites(actionMenuDialog.selectedCourse)}
              style={styles.courseListItem}
            />
            <List.Item
              title="Edit Course"
              description="Modify course details and information"
              left={(props) => <List.Icon {...props} icon="pencil" />}
              onPress={() => actionMenuDialog.selectedCourse && handleEditCourse(actionMenuDialog.selectedCourse)}
              style={styles.courseListItem}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setActionMenuDialog({ isVisible: false, selectedCourse: null })}>
              Cancel
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Prerequisite Selection Dialog */}
      <Portal>
        <Dialog 
          visible={prerequisiteDialog.isVisible} 
          onDismiss={() => setPrerequisiteDialog({ isVisible: false, selectedCourse: null, availableCourses: [] })}
          style={styles.dialog}
        >
          <Dialog.Title>
            Add Prerequisite for {prerequisiteDialog.selectedCourse?.code}
          </Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              Select a course that must be completed before taking {prerequisiteDialog.selectedCourse?.code}:
            </Text>
            <ScrollView style={styles.courseList}>
              {prerequisiteDialog.availableCourses.map(course => (
                <List.Item
                  key={course.id}
                  title={`${course.code} - ${course.name}`}
                  description={`${course.credits} credits`}
                  onPress={() => addPrerequisiteRelation(course.id)}
                  left={(props) => <List.Icon {...props} icon="school" />}
                  style={styles.courseListItem}
                />
              ))}
              {prerequisiteDialog.availableCourses.length === 0 && (
                <Text style={styles.noCourses}>
                  No available courses to add as prerequisites
                </Text>
              )}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setPrerequisiteDialog({ isVisible: false, selectedCourse: null, availableCourses: [] })}>
              Cancel
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Instructions FAB */}
      <FAB
        style={styles.fab}
        icon="help"
        onPress={() => Alert.alert(
          'Graph Instructions',
          '• Tap a course node to see action menu (Set Prerequisites or Edit Course)\n• Long press a course node to view/remove existing prerequisites\n• Prerequisites are shown as arrows pointing from prerequisite to dependent course',
          [{ text: 'OK' }]
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  graphCard: {
    margin: 16,
    marginBottom: 8,
    flex: 1,
  },
  errorCard: {
    backgroundColor: '#FFEBEE',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginVertical: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  graphContainer: {
    flex: 1,
    marginTop: 8,
  },
  graphDescription: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  emptyGraph: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    maxHeight: '80%',
  },
  dialogText: {
    marginBottom: 16,
    fontSize: 14,
    color: '#666',
  },
  courseList: {
    maxHeight: 300,
  },
  courseListItem: {
    marginVertical: 4,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  noCourses: {
    textAlign: 'center',
    color: '#999',
    fontStyle: 'italic',
    padding: 20,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200ea',
  },
});
