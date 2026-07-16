import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, Card, Text, useTheme } from 'react-native-paper';
import { ClinicalRecord } from '../../types/clinical';

interface PatientContextBarProps {
  patientName: string;
  setPatientName: (name: string) => void;
  loadingContext: boolean;
  showContext: boolean;
  lastVisit: ClinicalRecord | null;
  disabled?: boolean;
}

export default function PatientContextBar({
  patientName,
  setPatientName,
  loadingContext,
  showContext,
  lastVisit,
  disabled
}: PatientContextBarProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <TextInput
        label="Patient Name"
        mode="outlined"
        value={patientName}
        onChangeText={setPatientName}
        disabled={disabled}
        left={<TextInput.Icon icon="account" />}
        right={loadingContext ? <TextInput.Icon icon="timer-sand" /> : undefined}
        style={{ marginBottom: 12 }}
      />

      {showContext && lastVisit && (
        <Card style={styles.contextCard}>
          <Card.Content>
            <Text variant="labelSmall" style={{ color: theme.colors.primary, marginBottom: 4 }}>
              LAST VISIT CONTEXT
            </Text>
            <Text variant="bodySmall">
              <Text style={{ fontWeight: 'bold' }}>
                {new Date(lastVisit.createdAt?.toDate?.() || Date.now()).toLocaleDateString()}
              </Text>{' '}
              — {lastVisit.encounterType}
            </Text>
            {lastVisit.chiefComplaint && (
              <Text variant="bodySmall" numberOfLines={1}>
                <Text style={{ fontWeight: 'bold' }}>CC:</Text> {lastVisit.chiefComplaint}
              </Text>
            )}
            {lastVisit.clinical_note_sections?.assessment && (
              <Text variant="bodySmall" numberOfLines={2}>
                <Text style={{ fontWeight: 'bold' }}>Assessment:</Text> {lastVisit.clinical_note_sections.assessment}
              </Text>
            )}
          </Card.Content>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 0,
  },
  contextCard: {
    marginBottom: 16,
    backgroundColor: 'rgba(26, 188, 156, 0.1)',
  },
});
