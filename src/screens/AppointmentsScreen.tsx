import React, { useState, useEffect, useCallback, useContext } from 'react';
import { StyleSheet, View, ScrollView, RefreshControl } from 'react-native';
import {
  Text,
  Card,
  FAB,
  Portal,
  Modal,
  TextInput,
  Button,
  useTheme,
  ActivityIndicator,
  Banner,
  IconButton,
  Chip
} from 'react-native-paper';
import { getAppointments, scheduleAppointment, getOrCreatePatient, updateAppointmentStatus } from '../services/firebaseService';
import { Appointment } from '../types/clinical';
import { ThemeContext } from '../contexts/ThemeContext';
import AnimatedListItem from '../components/common/AnimatedListItem';

export default function AppointmentsScreen({ navigation }: any) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal State
  const [visible, setVisible] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [reason, setReason] = useState('');
  const [dateStr, setDateStr] = useState(''); // e.g. YYYY-MM-DD HH:MM
  const [saving, setSaving] = useState(false);

  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);

  const fetchAppointments = useCallback(async () => {
    try {
      setErrorMsg(null);
      const data = await getAppointments();
      setAppointments(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load appointments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAppointments();
  };

  const handleSchedule = async () => {
    if (!patientName.trim() || !reason.trim() || !dateStr.trim()) {
      setErrorMsg("Please fill in all fields (Name, Reason, Date/Time).");
      return;
    }

    setSaving(true);
    try {
      // Create or fetch patient ID
      const patient = await getOrCreatePatient(patientName.trim());
      
      const aptDate = new Date(dateStr);
      if (isNaN(aptDate.getTime())) {
        throw new Error("Invalid date format. Use YYYY-MM-DD HH:MM");
      }

      const newApt: Omit<Appointment, 'id' | 'userId'> = {
        patientId: patient.id,
        patientName: patient.name,
        date: aptDate.getTime(),
        durationMinutes: 30, // Default duration
        reason: reason.trim(),
        status: 'Scheduled'
      };

      await scheduleAppointment(newApt);
      setVisible(false);
      
      // Reset form
      setPatientName('');
      setReason('');
      setDateStr('');
      
      // Refresh list
      fetchAppointments();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to schedule appointment.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (appointment: Appointment) => {
    try {
      const newStatus = appointment.status === 'Scheduled' ? 'Completed' : 'Scheduled';
      if (appointment.id) {
        await updateAppointmentStatus(appointment.id, newStatus);
        fetchAppointments(); // Refresh to get updated list
      }
    } catch (err) {
      console.error(err);
    }
  };

  const showModal = () => {
    setErrorMsg(null);
    setVisible(true);
  };
  
  const hideModal = () => setVisible(false);

  const formatDate = (timestamp: any): string => {
    const raw = timestamp?.toDate?.() || timestamp;
    return new Date(raw).toLocaleString([], {
      weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 12, color: theme.colors.onSurfaceVariant }}>Loading appointments...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Banner
        visible={!!errorMsg && !visible}
        actions={[{ label: 'Dismiss', onPress: () => setErrorMsg(null) }]}
        icon="alert"
      >
        {errorMsg}
      </Banner>

      <ScrollView
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {appointments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
              No appointments scheduled.
            </Text>
          </View>
        ) : (
          appointments.map((apt, index) => (
            <AnimatedListItem key={apt.id} index={index}>
              <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]} onPress={() => navigation.navigate('Patients', { screen: 'PatientDetail', params: { patientId: apt.patientId, patientName: apt.patientName }})}>
                <Card.Title
                  title={apt.patientName}
                  subtitle={formatDate(apt.date)}
                  right={(props) => (
                    <IconButton 
                      {...props} 
                      icon={apt.status === 'Completed' ? "check-circle" : "circle-outline"} 
                      iconColor={apt.status === 'Completed' ? theme.colors.primary : theme.colors.onSurfaceVariant}
                      onPress={() => toggleStatus(apt)}
                    />
                  )}
                />
                <Card.Content>
                  <Text variant="bodyMedium" style={{ marginBottom: 8, color: theme.colors.onSurface }}>
                    {apt.reason}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Chip 
                      compact 
                      mode="flat" 
                      style={{ backgroundColor: apt.status === 'Completed' ? theme.colors.secondaryContainer : theme.colors.primaryContainer }}
                      textStyle={{ color: apt.status === 'Completed' ? theme.colors.onSecondaryContainer : theme.colors.onPrimaryContainer, fontSize: 11 }}
                    >
                      {apt.status}
                    </Chip>
                    <Text variant="labelSmall" style={{ marginLeft: 8, color: theme.colors.onSurfaceVariant }}>
                      {apt.durationMinutes} mins
                    </Text>
                  </View>
                </Card.Content>
              </Card>
            </AnimatedListItem>
          ))
        )}
      </ScrollView>

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color={theme.colors.onPrimary}
        onPress={showModal}
      />

      <Portal>
        <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <Text variant="titleLarge" style={{ marginBottom: 16, color: theme.colors.onSurface }}>
            Schedule Appointment
          </Text>
          
          {errorMsg && visible && (
            <Text style={{ color: theme.colors.error, marginBottom: 12 }}>{errorMsg}</Text>
          )}

          <TextInput
            label="Patient Name"
            value={patientName}
            onChangeText={setPatientName}
            style={styles.input}
            disabled={saving}
          />
          <TextInput
            label="Reason for Visit"
            value={reason}
            onChangeText={setReason}
            style={styles.input}
            disabled={saving}
          />
          <TextInput
            label="Date & Time (YYYY-MM-DD HH:MM)"
            value={dateStr}
            onChangeText={setDateStr}
            placeholder="e.g. 2026-07-20 09:30"
            style={styles.input}
            disabled={saving}
          />

          <View style={styles.modalActions}>
            <Button onPress={hideModal} disabled={saving} style={{ marginRight: 8 }}>Cancel</Button>
            <Button mode="contained" onPress={handleSchedule} loading={saving} disabled={saving}>
              Schedule
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingBottom: 80 },
  card: { marginBottom: 12, borderRadius: 12 },
  emptyState: { marginTop: 40, alignItems: 'center' },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    padding: 20,
    margin: 20,
    borderRadius: 12,
  },
  input: {
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  }
});
