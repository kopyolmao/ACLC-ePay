import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { paymentService } from '../api';
import { peso } from '../format';

export default function HistoryScreen() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setError('');
      setPayments(await paymentService.getHistory());
    } catch (err) {
      setError(err.message || 'Failed to load payments.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Text style={styles.title}>Payment History</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {payments.length === 0 ? (
        <Text style={styles.empty}>No payments yet.</Text>
      ) : (
        payments.map((payment) => (
          <View key={payment.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.type}>{payment.paymentType}</Text>
              <Text style={[styles.status, statusStyle(payment.status)]}>{payment.status}</Text>
            </View>
            <Text style={styles.amount}>{peso(payment.amount)}</Text>
            <Text style={styles.meta}>
              {new Date(payment.createdAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}
            </Text>
            {payment.description ? (
              <Text style={styles.description}>{payment.description}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

function statusStyle(status) {
  switch (status) {
    case 'Success':
      return { color: '#047857', backgroundColor: '#d1fae5' };
    case 'Pending':
      return { color: '#b45309', backgroundColor: '#fef3c7' };
    default:
      return { color: '#b91c1c', backgroundColor: '#fee2e2' };
  }
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginTop: 6, marginBottom: 12 },
  error: { color: '#b91c1c', marginBottom: 10 },
  empty: { color: '#64748b' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  type: { fontSize: 15, fontWeight: '700', color: '#111827' },
  amount: { fontSize: 20, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  status: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  meta: { color: '#64748b', fontSize: 12, marginTop: 4 },
  description: { color: '#475569', fontSize: 12, marginTop: 6 },
});
