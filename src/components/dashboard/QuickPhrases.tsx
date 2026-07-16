import React from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Text, Chip, TextInput, useTheme } from 'react-native-paper';

interface QuickPhrasesProps {
  chiefComplaint: string;
  setChiefComplaint: (text: string) => void;
  appendPhrase: (phrase: string) => void;
  disabled?: boolean;
}

const COMMON_CHIEF_COMPLAINTS = [
  "Annual wellness exam", "Blood pressure follow-up", "Diabetes medication review", "Cough and congestion",
  "Lower back pain", "Joint pain / Arthritis", "Fatigue and lethargy", "Skin rash / Lesion check", "Prescription refill"
];

const QUICK_PHRASES = [
  "Patient denies fever, chills, or night sweats.",
  "No known drug allergies.",
  "Patient is compliant with current medication.",
  "Advised to return to clinic if symptoms worsen or fail to improve.",
  "Blood pressure is well controlled.",
  "Counseled on diet, exercise, and lifestyle modifications.",
  "Labs ordered; follow up in 2 weeks.",
  "Referred to specialist for further evaluation."
];

export default function QuickPhrases({ chiefComplaint, setChiefComplaint, appendPhrase, disabled }: QuickPhrasesProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <TextInput
        label="Chief Complaint (Optional)"
        mode="outlined"
        value={chiefComplaint}
        onChangeText={setChiefComplaint}
        disabled={disabled}
        left={<TextInput.Icon icon="clipboard-text-outline" />}
        style={{ marginBottom: 8 }}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
        {COMMON_CHIEF_COMPLAINTS.map(cc => (
          <Chip
            key={cc}
            mode="outlined"
            style={styles.chip}
            textStyle={{ fontSize: 11 }}
            onPress={() => setChiefComplaint(cc)}
            disabled={disabled}
          >
            {cc}
          </Chip>
        ))}
      </ScrollView>

      <Text variant="titleSmall" style={{ marginBottom: 8, color: theme.colors.primary }}>
        Quick Insert Phrases
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
        {QUICK_PHRASES.map((phrase, i) => (
          <Pressable key={i} onPress={() => appendPhrase(phrase)} disabled={disabled}>
            <View style={[styles.phraseChip, { borderColor: theme.colors.outline, backgroundColor: theme.colors.surfaceVariant }]}>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
                {phrase.length > 30 ? phrase.substring(0, 30) + '...' : phrase}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  chipsScroll: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  chip: {
    marginRight: 8,
    height: 28,
  },
  phraseChip: {
    marginRight: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
});
