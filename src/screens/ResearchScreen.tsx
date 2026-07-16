import React, { useState, useContext } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, TextInput, Button, ActivityIndicator, Banner, useTheme } from 'react-native-paper';
import { getAllPatientsWithHistory } from '../services/firebaseService';
import { identifyClinicalTrialCohorts } from '../services/llmService';
import { ThemeContext } from '../contexts/ThemeContext';

export default function ResearchScreen({ navigation }: any) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setResults(null);
    setErrorMsg(null);
    try {
      const allPatients = await getAllPatientsWithHistory();
      const matchedCohorts = await identifyClinicalTrialCohorts(allPatients, query);
      setResults(matchedCohorts);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to identify cohorts.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} contentContainerStyle={styles.content}>
      <Banner
        visible={!!errorMsg}
        actions={[{ label: 'Dismiss', onPress: () => setErrorMsg(null) }]}
        icon="alert"
      >
        {errorMsg}
      </Banner>

      <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
        <Card.Title title="🧪 Clinical Trial Support" subtitle="Identify Patient Cohorts via Natural Language" />
        <Card.Content>
          <TextInput
            mode="outlined"
            label="Inclusion / Exclusion Criteria"
            placeholder="e.g. Type 2 Diabetes over 50 on Metformin"
            value={query}
            onChangeText={setQuery}
            disabled={loading}
            multiline
            numberOfLines={3}
            style={{ marginBottom: 15 }}
          />
          <Button mode="contained" onPress={handleSearch} loading={loading} disabled={loading || !query.trim()} icon="database-search">
            Find Cohorts
          </Button>
        </Card.Content>
      </Card>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ marginTop: 15, color: theme.colors.onSurfaceVariant }}>Scanning patient database...</Text>
        </View>
      )}

      {results && (
        <View style={styles.resultsContainer}>
          <Text variant="titleMedium" style={{ marginBottom: 10, color: theme.colors.onBackground }}>
            Found {results.length} Matching Patients
          </Text>
          {results.length === 0 ? (
            <Card style={{ backgroundColor: theme.colors.elevation.level2 }}>
              <Card.Content>
                <Text>No patients matched the criteria.</Text>
              </Card.Content>
            </Card>
          ) : (
            results.map((patient: any, idx: number) => (
              <Card key={idx} style={[styles.resultCard, { backgroundColor: theme.colors.elevation.level2 }]}>
                <Card.Title title={patient.patientName} subtitle={`ID: ${patient.patientId}`} />
                <Card.Content>
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                    {patient.reason}
                  </Text>
                </Card.Content>
                <Card.Actions>
                  <Button onPress={() => navigation.navigate('Patients', { screen: 'PatientDetail', params: { patientId: patient.patientId, patientName: patient.patientName } })}>
                    View Chart
                  </Button>
                </Card.Actions>
              </Card>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    marginBottom: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 40,
  },
  resultsContainer: {
    marginTop: 10,
  },
  resultCard: {
    marginBottom: 12,
  },
});
