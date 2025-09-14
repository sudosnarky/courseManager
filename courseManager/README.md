# Course Manager - University Academic Planning App

A comprehensive React Native mobile application for university students to plan, track, and visualize their academic progress through their degree programs.

## 🎯 Overview

Course Manager helps students take control of their academic planning by providing tools to:
- Create and manage degree plans
- Map course prerequisites and dependencies
- Track academic progress and credits
- Visualize course flows with interactive graphs
- Work offline with robust local data storage
- Get personalized recommendations for course planning

## 🚀 Features

### Core Functionality
- **Degree Plan Management**: Create multiple degree plans for majors, minors, or specializations
- **Course Library**: Browse and add courses from a comprehensive library or create custom courses
- **Prerequisite Mapping**: Define and visualize course dependencies with cycle detection
- **Progress Tracking**: Monitor completion status, credits earned, and GPA calculation
- **Graph Visualization**: Interactive directed graph showing course prerequisites and dependencies
- **Offline Support**: Full functionality without internet connection using SQLite storage

### Smart Features
- **Cycle Detection**: Automatic validation prevents invalid prerequisite loops
- **Semester Planning**: AI-powered suggestions for optimal course scheduling
- **Progress Analytics**: Detailed breakdowns by category (core, elective, general education)
- **Graduation Estimation**: Predicted graduation timeline based on current progress
- **Course Recommendations**: Smart suggestions for next semester based on prerequisites and progress

### User Experience
- **Intuitive Interface**: Clean, modern UI with Material Design 3
- **Dark Mode Support**: Full theme customization
- **Onboarding Tutorial**: Step-by-step guidance for new users
- **Data Export/Import**: Backup and share your academic plans
- **Accessibility**: Screen reader support and accessibility best practices

## 📱 Technology Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Database**: SQLite (expo-sqlite)
- **State Management**: React Context API
- **Navigation**: React Navigation 6
- **UI Components**: React Native Paper (Material Design 3)
- **Graph Visualization**: React Native SVG
- **Form Handling**: Formik + Yup validation
- **Network Detection**: @react-native-community/netinfo

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development) or Android Studio (for Android development)

### Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd courseManager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npx expo start
   ```

4. **Run on device/simulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app for physical device testing

### Project Structure
```
src/
├── components/          # Reusable UI components
├── context/            # React Context for state management
├── models/             # TypeScript type definitions
├── navigation/         # Navigation configuration
├── screens/            # Main application screens
├── services/           # Business logic and data services
└── utils/              # Helper functions and utilities
```

## 📖 Usage Guide

### Creating Your First Degree Plan

1. **Launch the app** - First-time users will see an onboarding tutorial
2. **Create a degree plan** - Tap "Create Degree Plan" and fill in:
   - Plan name (e.g., "Computer Science Major")
   - Description (optional)
   - Total credits required (e.g., 120)
3. **Add courses** - Use the course library or create custom courses
4. **Set prerequisites** - Define which courses must be completed before others
5. **Track progress** - Mark courses as completed, in-progress, or planned

### Managing Courses

- **Add from Library**: Browse the course library and add relevant courses
- **Create Custom**: Add courses not in the library with custom details
- **Edit Details**: Update course information, status, grades, and semesters
- **Set Prerequisites**: Link courses to show dependencies
- **Track Status**: Mark as planned, in-progress, completed, or available

### Viewing Progress

- **Dashboard**: Quick overview of current plan and progress
- **Progress Screen**: Detailed analytics with category breakdowns
- **Graph View**: Visual representation of course dependencies
- **Recommendations**: AI-suggested courses for next semester

## 🔧 Development

### Key Components

#### DatabaseService
Handles all SQLite operations including:
- CRUD operations for degree plans, courses, and prerequisites
- Data validation and error handling
- Export/import functionality

#### GraphValidationService  
Provides graph algorithm functionality:
- Cycle detection in prerequisite graphs
- Topological sorting for course ordering
- Dependency analysis and validation

#### ProgressTrackingService
Calculates academic progress metrics:
- Credit completion tracking
- GPA calculation and simulation
- Graduation timeline estimation
- Course availability determination

#### AppContext
Centralized state management with:
- Global application state
- Async action handlers
- Database integration
- Network status monitoring

### Development Guidelines

1. **Code Style**: Follow TypeScript best practices and ESLint rules
2. **Component Structure**: Use functional components with hooks
3. **Error Handling**: Implement comprehensive try-catch blocks
4. **Testing**: Test all core functionality, especially offline capabilities
5. **Performance**: Optimize database queries and rendering

### Adding New Features

1. **Define Types**: Add TypeScript interfaces in `src/models/types.ts`
2. **Database Schema**: Update schema in `DatabaseService.ts`
3. **Services**: Implement business logic in appropriate service files
4. **UI Components**: Create reusable components in `src/components/`
5. **Screens**: Add new screens and navigation routes
6. **Context**: Update state management if needed

## 🧪 Testing

### Manual Testing Checklist

- [ ] Create and edit degree plans
- [ ] Add, edit, and delete courses
- [ ] Create and validate prerequisites
- [ ] Test cycle detection
- [ ] Verify progress calculations
- [ ] Test offline functionality
- [ ] Verify data persistence
- [ ] Test graph visualization
- [ ] Check dark mode toggle
- [ ] Verify export/import

### Offline Testing
1. Start the app with internet connection
2. Create some test data
3. Turn off Wi-Fi/mobile data
4. Verify all features work offline
5. Make changes offline
6. Reconnect and verify data integrity

## 📚 Architecture Decisions

### Offline-First Design
- All data stored locally in SQLite
- Network status monitoring
- Future-ready for cloud sync

### Graph-Based Prerequisites
- Directed acyclic graph (DAG) for course dependencies
- Automatic cycle detection prevents invalid configurations
- Topological sorting for optimal course ordering

### Modular Service Layer
- Separation of concerns between UI and business logic
- Testable and maintainable code structure
- Easy to extend with new functionality

### React Native Paper
- Material Design 3 compliance
- Consistent theming system
- Accessibility built-in
- Dark mode support

## 🚀 Deployment

### Building for Production

1. **Configure app.json**
   ```json
   {
     "expo": {
       "name": "Course Manager",
       "slug": "course-manager",
       "version": "1.0.0",
       "platforms": ["ios", "android"]
     }
   }
   ```

2. **Build for iOS**
   ```bash
   npx expo build:ios
   ```

3. **Build for Android**
   ```bash
   npx expo build:android
   ```

### App Store Submission
- Follow platform-specific guidelines
- Include privacy policy for data handling
- Provide detailed app description and screenshots
- Test on multiple devices and screen sizes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with proper TypeScript typing
4. Test thoroughly including offline scenarios
5. Submit a pull request with detailed description

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For questions, issues, or feature requests:
- Open an issue on GitHub
- Check the troubleshooting guide below
- Review the onboarding tutorial in the app

## 🐛 Troubleshooting

### Common Issues

**Database not initializing**
- Check device storage space
- Restart the app
- Clear app cache if needed

**Graph not displaying**
- Ensure courses are added to the plan
- Check for prerequisite cycles
- Verify SVG component compatibility

**Performance issues**
- Check number of courses in plan (limit: ~200)
- Optimize graph layout for large plans
- Clear old notification data

**Offline sync issues**
- Verify SQLite database integrity
- Check network status detection
- Restart app to refresh connection

### Debug Mode
Enable debug logging by setting `__DEV__` flag and check console for detailed error messages.

---

**Built with ❤️ for students, by students**
