import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Card, Divider, useTheme } from 'react-native-paper';
import { ClinicalRecord } from '../../types/clinical';

interface ReviewCardsProps {
  result: Partial<ClinicalRecord>;
}

export default function ReviewCards({ result }: ReviewCardsProps) {
  const theme = useTheme();

  return (
    <View>
      {/* ─── Orders (Rx, Labs, Imaging) ──────────────── */}
      {result.orders && (
        <Card style={styles.card}>
          <Card.Title title="⚕️ Orders & Prescriptions" titleStyle={{ color: theme.colors.primary }} />
          <Card.Content>
            {result.orders.prescriptions && result.orders.prescriptions.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text variant="titleSmall">Medications:</Text>
                {result.orders.prescriptions.map((rx: any, i: number) => (
                  <Text key={i} variant="bodyMedium">
                    • {rx.medication} - {rx.dosage} ({rx.instructions})
                  </Text>
                ))}
              </View>
            )}
            
            {result.orders.labs && result.orders.labs.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text variant="titleSmall">Labs Required:</Text>
                {result.orders.labs.map((lab: string, i: number) => (
                  <Text key={i} variant="bodyMedium">• {lab}</Text>
                ))}
              </View>
            )}

            {result.orders.imaging && result.orders.imaging.length > 0 && (
              <View>
                <Text variant="titleSmall">Imaging:</Text>
                {result.orders.imaging.map((img: string, i: number) => (
                  <Text key={i} variant="bodyMedium">• {img}</Text>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>
      )}

      {/* ─── Clinical Coding & Billing ───────────────── */}
      {(result.coding || result.billing) && (
        <Card style={styles.card}>
          <Card.Title title="🏷️ Coding & Billing" titleStyle={{ color: theme.colors.primary }} />
          <Card.Content>
            {result.coding?.diagnoses && (
              <View style={{ marginBottom: 8 }}>
                <Text variant="titleSmall">ICD-10 / Diagnoses:</Text>
                {result.coding.diagnoses.map((c: any, i: number) => (
                  <Text key={i} variant="bodyMedium">• {c.code}: {c.description}</Text>
                ))}
              </View>
            )}
            {result.coding?.procedures && (
              <View style={{ marginBottom: 8 }}>
                <Text variant="titleSmall">CPT / Procedures:</Text>
                {result.coding.procedures.map((c: any, i: number) => (
                  <Text key={i} variant="bodyMedium">• {c.code}: {c.description}</Text>
                ))}
              </View>
            )}
            {result.billing?.billable_items && (
              <View>
                <Text variant="titleSmall">Billable Items:</Text>
                {result.billing.billable_items.map((item: any, i: number) => {
                  if (typeof item === 'string') {
                    return <Text key={i} variant="bodyMedium">• {item}</Text>;
                  }
                  return (
                    <Text key={i} variant="bodyMedium">
                      • {item.code || ''} {item.description || ''} {item.price ? `(${item.price})` : ''} {item.tariff ? `(${item.tariff})` : ''}
                    </Text>
                  );
                })}
              </View>
            )}
          </Card.Content>
        </Card>
      )}

      {/* ─── Admin Tasks ─────────────────────────────── */}
      {result.admin_tasks && result.admin_tasks.tasks && result.admin_tasks.tasks.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title="📅 Admin & Workflow" titleStyle={{ color: theme.colors.primary }} />
          <Card.Content>
            {result.admin_tasks.tasks.map((task: string, i: number) => (
              <Text key={i} variant="bodyMedium">• {task}</Text>
            ))}
          </Card.Content>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
});
