import React, { useContext } from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { Text, IconButton, useTheme, Chip } from 'react-native-paper';
import { ThemeContext } from '../../contexts/ThemeContext';

export default function CollapsibleSection({ title, icon, expanded, onToggle, children, badge }: {
  title: string; icon: string; expanded: boolean; onToggle: () => void; children: React.ReactNode; badge?: string;
}) {
  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);
  return (
    <View style={[styles.collapsibleSection, { backgroundColor: theme.colors.elevation.level1, borderColor: theme.colors.surfaceVariant }]}>
      <Pressable onPress={onToggle} style={styles.collapsibleHeader}>
        <View style={styles.collapsibleHeaderLeft}>
          <IconButton icon={icon} size={18} style={{ margin: 0 }} />
          <Text variant="titleSmall" style={{ color: theme.colors.onSurface }}>{title}</Text>
          {badge ? (
            <Chip compact mode="flat" style={styles.sectionBadge} textStyle={{ fontSize: 10 }}>{badge}</Chip>
          ) : null}
        </View>
        <IconButton icon={expanded ? 'chevron-up' : 'chevron-down'} size={20} style={{ margin: 0 }} />
      </Pressable>
      {expanded && <View style={styles.collapsibleBody}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  collapsibleSection: {
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
    overflow: 'hidden',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 4,
    paddingVertical: 2,
  },
  collapsibleHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  collapsibleBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  sectionBadge: {
    marginLeft: 8,
    height: 22,
  },
});
