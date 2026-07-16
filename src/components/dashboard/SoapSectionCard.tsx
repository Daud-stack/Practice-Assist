import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, TextInput, Card, Button, IconButton, useTheme } from 'react-native-paper';

interface SoapSectionCardProps {
  title: string;
  emoji: string;
  value: string;
  onChangeText: (text: string) => void;
  isEditing: boolean;
  onToggleEdit: () => void;
}

export function SoapSectionCard({ title, emoji, value, onChangeText, isEditing, onToggleEdit }: SoapSectionCardProps) {
  const theme = useTheme();

  if (!value && !isEditing) return null; // Don't show empty sections unless editing

  return (
    <Card style={styles.card}>
      <Card.Title
        title={`${emoji} ${title}`}
        titleStyle={{ fontSize: 16, fontWeight: '600', color: theme.colors.primary }}
        right={(props) => (
          <IconButton
            {...props}
            icon={isEditing ? "check" : "pencil"}
            onPress={onToggleEdit}
            iconColor={isEditing ? theme.colors.primary : theme.colors.onSurfaceVariant}
          />
        )}
      />
      <Card.Content>
        {isEditing ? (
          <TextInput
            mode="outlined"
            multiline
            value={value}
            onChangeText={onChangeText}
            style={{ backgroundColor: theme.colors.surface, minHeight: 100 }}
            autoFocus
          />
        ) : (
          <Text variant="bodyMedium" style={{ lineHeight: 22 }}>
            {value}
          </Text>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
});
