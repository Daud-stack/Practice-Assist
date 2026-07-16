import React, { useState, useEffect, useContext, useCallback } from 'react';
import { StyleSheet, View, FlatList, RefreshControl } from 'react-native';
import {
  Text,
  Searchbar,
  Card,
  List,
  ActivityIndicator,
  Divider,
  useTheme,
  Icon,
} from 'react-native-paper';
import { getPatients } from '../services/firebaseService';
import { ThemeContext } from '../contexts/ThemeContext';
import AnimatedListItem from '../components/common/AnimatedListItem';

interface Patient {
  id: string;
  name: string;
  createdAt?: any;
  [key: string]: any;
}

export default function PatientsScreen({ navigation }: any) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);

  const fetchPatients = useCallback(async () => {
    try {
      setError(null);
      const data = await getPatients();
      setPatients(data.patients as Patient[]);
    } catch (err: any) {
      setError(err.message || 'Failed to load patients.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchPatients();
      setLoading(false);
    })();
  }, [fetchPatients]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPatients();
    setRefreshing(false);
  }, [fetchPatients]);

  const filteredPatients = patients.filter((p) =>
    p.name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const formatDate = (timestamp: any): string => {
    if (!timestamp) return 'No date';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Invalid date';
    }
  };

  const handlePatientPress = (patient: Patient) => {
    navigation.navigate('PatientDetail', {
      patientId: patient.id,
      patientName: patient.name,
    });
  };

  const renderPatient = ({ item, index }: { item: Patient, index: number }) => (
    <AnimatedListItem index={index}>
      <Card
        style={[styles.patientCard, { backgroundColor: theme.colors.elevation.level1 }]}
        onPress={() => handlePatientPress(item)}
      >
      <List.Item
        title={item.name}
        titleStyle={{ color: theme.colors.onSurface, fontWeight: '600' }}
        description={`Added ${formatDate(item.createdAt)}`}
        descriptionStyle={{ color: theme.colors.onSurfaceVariant }}
        left={(props) => (
          <List.Icon
            {...props}
            icon="account"
            color={theme.colors.primary}
          />
        )}
        right={(props) => (
          <List.Icon
            {...props}
            icon="chevron-right"
            color={theme.colors.onSurfaceVariant}
          />
        )}
      />
    </Card>
    </AnimatedListItem>
  );

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Icon source="account-group-outline" size={64} color={theme.colors.onSurfaceDisabled ?? theme.colors.onSurfaceVariant} />
        <Text
          variant="titleMedium"
          style={[styles.emptyTitle, { color: theme.colors.onSurface }]}
        >
          No patients yet
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.emptySubtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Patients will appear here once you create them during a clinical session.
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text
          variant="bodyLarge"
          style={{ marginTop: 16, color: theme.colors.onSurfaceVariant }}
        >
          Loading patients…
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <Icon source="alert-circle-outline" size={48} color={theme.colors.error} />
        <Text
          variant="bodyLarge"
          style={{ marginTop: 12, color: theme.colors.error, textAlign: 'center', paddingHorizontal: 32 }}
        >
          {error}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Searchbar
        placeholder="Search patients…"
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={[styles.searchbar, { backgroundColor: theme.colors.elevation.level2 }]}
        inputStyle={{ color: theme.colors.onSurface }}
        iconColor={theme.colors.onSurfaceVariant}
        placeholderTextColor={theme.colors.onSurfaceVariant}
      />

      {patients.length > 0 && (
        <Text
          variant="labelMedium"
          style={[styles.countLabel, { color: theme.colors.onSurfaceVariant }]}
        >
          {filteredPatients.length} of {patients.length} patient{patients.length !== 1 ? 's' : ''}
        </Text>
      )}

      <FlatList
        data={filteredPatients}
        keyExtractor={(item) => item.id}
        renderItem={renderPatient}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={
          filteredPatients.length === 0 ? styles.emptyList : styles.listContent
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />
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
  searchbar: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
    elevation: 0,
    borderRadius: 12,
  },
  countLabel: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  patientCard: {
    borderRadius: 12,
  },
  separator: {
    height: 8,
  },
  emptyContainer: {
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtitle: {
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 22,
  },
});
