import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, TextInput, useTheme } from 'react-native-paper';
import { EncounterVitals } from '../../types/clinical';

interface VitalsGridProps {
  vitals: EncounterVitals;
  updateVital: (key: keyof EncounterVitals, value: string) => void;
  disabled?: boolean;
}

export default function VitalsGrid({ vitals, updateVital, disabled }: VitalsGridProps) {
  const theme = useTheme();

  const bmi = useMemo(() => {
    if (vitals.weight && vitals.height) {
      const w = parseFloat(vitals.weight);
      const h = parseFloat(vitals.height) / 100;
      if (w > 0 && h > 0) return (w / (h * h)).toFixed(1);
    }
    return null;
  }, [vitals.weight, vitals.height]);

  return (
    <View style={styles.vitalsContainer}>
      <Text variant="titleSmall" style={{ marginBottom: 8, color: theme.colors.primary }}>
        Vitals (Optional)
      </Text>
      <View style={styles.vitalsRow}>
        <TextInput
          label="BP Systolic"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.bp_systolic || ''}
          onChangeText={t => updateVital('bp_systolic', t)}
          right={<TextInput.Affix text="mmHg" />}
          disabled={disabled}
        />
        <View style={{ width: 8 }} />
        <TextInput
          label="BP Diastolic"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.bp_diastolic || ''}
          onChangeText={t => updateVital('bp_diastolic', t)}
          disabled={disabled}
        />
      </View>
      <View style={styles.vitalsRow}>
        <TextInput
          label="Heart Rate"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.heart_rate || ''}
          onChangeText={t => updateVital('heart_rate', t)}
          right={<TextInput.Affix text="bpm" />}
          disabled={disabled}
        />
        <View style={{ width: 8 }} />
        <TextInput
          label="Temperature"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.temperature || ''}
          onChangeText={t => updateVital('temperature', t)}
          right={<TextInput.Affix text="°C" />}
          disabled={disabled}
        />
      </View>
      <View style={styles.vitalsRow}>
        <TextInput
          label="Weight"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.weight || ''}
          onChangeText={t => updateVital('weight', t)}
          right={<TextInput.Affix text="kg" />}
          disabled={disabled}
        />
        <View style={{ width: 8 }} />
        <TextInput
          label="Height"
          mode="outlined"
          keyboardType="numeric"
          style={styles.vitalInput}
          value={vitals.height || ''}
          onChangeText={t => updateVital('height', t)}
          right={<TextInput.Affix text="cm" />}
          disabled={disabled}
        />
      </View>
      {bmi && (
        <Text variant="bodySmall" style={{ marginTop: 4, color: theme.colors.secondary }}>
          Calculated BMI: {bmi}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  vitalsContainer: {
    marginBottom: 16,
  },
  vitalsRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  vitalInput: {
    flex: 1,
    height: 45,
  },
});
