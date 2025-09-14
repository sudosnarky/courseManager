import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Card, Title, List, Switch, Button, Divider } from 'react-native-paper';
import { useApp } from '../context/AppContext';

export default function SettingsScreen() {
  const { state, updateSettings, exportData } = useApp();

  const handleToggleDarkMode = async () => {
    try {
      await updateSettings({ darkMode: !state.settings.darkMode });
    } catch (error) {
      console.error('Failed to update dark mode setting:', error);
    }
  };

  const handleToggleNotifications = async () => {
    try {
      await updateSettings({ notifications: !state.settings.notifications });
    } catch (error) {
      console.error('Failed to update notifications setting:', error);
    }
  };

  const handleToggleAutoBackup = async () => {
    try {
      await updateSettings({ autoBackup: !state.settings.autoBackup });
    } catch (error) {
      console.error('Failed to update auto backup setting:', error);
    }
  };

  const handleExportData = async () => {
    try {
      const data = await exportData();
      // Data export functionality - would implement sharing/saving here
      Alert.alert('Data Exported', 'Your data has been prepared for export. Full export functionality coming soon.');
    } catch (error) {
      console.error('Failed to export data:', error);
      Alert.alert('Error', 'Failed to export data. Please try again.');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Appearance</Title>
          <List.Item
            title="Dark Mode"
            description="Use dark theme throughout the app"
            left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
            right={() => (
              <Switch
                value={state.settings.darkMode}
                onValueChange={handleToggleDarkMode}
              />
            )}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Notifications</Title>
          <List.Item
            title="Enable Notifications"
            description="Receive reminders and alerts"
            left={(props) => <List.Icon {...props} icon="bell" />}
            right={() => (
              <Switch
                value={state.settings.notifications}
                onValueChange={handleToggleNotifications}
              />
            )}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Data & Backup</Title>
          <List.Item
            title="Auto Backup"
            description="Automatically backup your data"
            left={(props) => <List.Icon {...props} icon="backup-restore" />}
            right={() => (
              <Switch
                value={state.settings.autoBackup}
                onValueChange={handleToggleAutoBackup}
              />
            )}
          />
          
          <Divider style={styles.divider} />
          
          <List.Item
            title="Export Data"
            description="Export all your degree plans and data"
            left={(props) => <List.Icon {...props} icon="export" />}
            onPress={handleExportData}
          />
          
          <List.Item
            title="Import Data"
            description="Import data from a backup file"
            left={(props) => <List.Icon {...props} icon="import" />}
            onPress={() => {
              // Data import functionality temporarily disabled
              Alert.alert('Feature Coming Soon', 'Data import functionality will be available in a future update.');
            }}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>About</Title>
          <List.Item
            title="App Version"
            description="1.0.0"
            left={(props) => <List.Icon {...props} icon="information" />}
          />
          
          <List.Item
            title="Help & Tutorial"
            description="Learn how to use the app"
            left={(props) => <List.Icon {...props} icon="help-circle" />}
            onPress={() => {
              // Help and tutorial functionality temporarily disabled
              Alert.alert('Help & Support', 'Comprehensive help documentation will be available in a future update.');
            }}
          />
          
          <List.Item
            title="Send Feedback"
            description="Report bugs or suggest features"
            left={(props) => <List.Icon {...props} icon="message-text" />}
            onPress={() => {
              // Feedback functionality temporarily disabled
              Alert.alert('Send Feedback', 'Feedback system will be available in a future update. Thank you for your interest!');
            }}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Development Info</Title>
          <List.Item
            title="Total Degree Plans"
            description={state.degreePlans.length.toString()}
            left={(props) => <List.Icon {...props} icon="school" />}
          />
          
          <List.Item
            title="Database Status"
            description={state.isDatabaseInitialized ? 'Initialized' : 'Not initialized'}
            left={(props) => <List.Icon {...props} icon="database" />}
          />
          
          <List.Item
            title="Network Status"
            description={state.isOffline ? 'Offline' : 'Online'}
            left={(props) => <List.Icon {...props} icon="wifi" />}
          />
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  card: {
    marginBottom: 16,
  },
  divider: {
    marginVertical: 8,
  },
});
