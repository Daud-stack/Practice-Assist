import React, { useState, useEffect, useContext } from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { Text, TextInput, Button, Card, Chip, Divider, Snackbar, ActivityIndicator, useTheme } from 'react-native-paper';
import { ThemeContext } from '../contexts/ThemeContext';
import { auth, logoutUser } from '../services/firebaseService';
import { loadSettings, saveSettings, PracticeSettings } from '../services/settingsService';

export default function SettingsScreen({ navigation }: any) {
  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const [doctorName, setDoctorName] = useState('');
  const [practiceName, setPracticeName] = useState('');
  const [practiceAddress, setPracticeAddress] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const settings = await loadSettings();
        setDoctorName(settings.doctorName);
        setPracticeName(settings.practiceName);
        setPracticeAddress(settings.practiceAddress);
        setContactNumber(settings.contactNumber);
        setEmail(settings.email);
        setRegistrationNumber(settings.registrationNumber);
      } catch (err) {
        console.error('Failed to load settings', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const settings: PracticeSettings = {
        doctorName,
        practiceName,
        practiceAddress,
        contactNumber,
        email,
        registrationNumber,
      };
      await saveSettings(settings);
      setSnackbarMessage('Settings saved successfully.');
      setSnackbarVisible(true);
    } catch (err) {
      setSnackbarMessage('Failed to save settings. Please try again.');
      setSnackbarVisible(true);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 12, color: theme.colors.onSurfaceVariant }}>Loading settings…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Current User Chip */}
        {auth.currentUser?.email && (
          <View style={styles.chipRow}>
            <Chip
              icon="account-circle"
              mode="outlined"
              style={{ borderColor: theme.colors.primary }}
              textStyle={{ color: theme.colors.onSurface }}
            >
              Signed in as {auth.currentUser.email}
            </Chip>
          </View>
        )}

        {/* Doctor Profile Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Title
            title="Doctor Profile"
            subtitle="Your personal and professional details"
            left={(props) => (
              <Chip icon="doctor" compact {...props}>
                DR
              </Chip>
            )}
          />
          <Card.Content>
            <TextInput
              mode="outlined"
              label="Doctor Name"
              value={doctorName}
              onChangeText={setDoctorName}
              left={<TextInput.Icon icon="account" />}
              style={styles.input}
            />
            <TextInput
              mode="outlined"
              label="Practice Number / Registration Number"
              value={registrationNumber}
              onChangeText={setRegistrationNumber}
              left={<TextInput.Icon icon="card-account-details" />}
              style={styles.input}
            />
          </Card.Content>
        </Card>

        {/* Practice Details Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Title
            title="Practice Details"
            subtitle="Your practice location and branding"
          />
          <Card.Content>
            <TextInput
              mode="outlined"
              label="Practice Name"
              value={practiceName}
              onChangeText={setPracticeName}
              left={<TextInput.Icon icon="hospital-building" />}
              style={styles.input}
            />
            <TextInput
              mode="outlined"
              label="Practice Address"
              value={practiceAddress}
              onChangeText={setPracticeAddress}
              left={<TextInput.Icon icon="map-marker" />}
              multiline
              numberOfLines={3}
              style={styles.input}
            />
          </Card.Content>
        </Card>

        {/* Contact Information Card */}
        <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Title
            title="Contact Information"
            subtitle="How patients and medical aids reach you"
          />
          <Card.Content>
            <TextInput
              mode="outlined"
              label="Contact Number"
              value={contactNumber}
              onChangeText={setContactNumber}
              keyboardType="phone-pad"
              left={<TextInput.Icon icon="phone" />}
              style={styles.input}
            />
            <TextInput
              mode="outlined"
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              left={<TextInput.Icon icon="email" />}
              style={styles.input}
            />
          </Card.Content>
        </Card>

        {/* Save Button */}
        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          icon="content-save"
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          Save Settings
        </Button>

        <Divider style={styles.divider} />

        {/* Logout Section */}
        <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
          <Card.Title
            title="Account"
            subtitle="Manage your authentication session"
          />
          <Card.Content>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Logging out will return you to the sign-in screen. Your settings are saved locally on this device.
            </Text>
            <Button
              mode="outlined"
              onPress={handleLogout}
              icon="logout"
              textColor={theme.colors.error}
              style={{ borderColor: theme.colors.error }}
            >
              Logout
            </Button>
          </Card.Content>
        </Card>

      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{ label: 'OK', onPress: () => setSnackbarVisible(false) }}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  card: {
    marginBottom: 20,
  },
  input: {
    marginBottom: 12,
  },
  saveButton: {
    marginVertical: 8,
    borderRadius: 8,
  },
  saveButtonContent: {
    paddingVertical: 6,
  },
  divider: {
    marginVertical: 16,
  },
});
