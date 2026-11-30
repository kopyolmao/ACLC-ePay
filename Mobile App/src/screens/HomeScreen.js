import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { feeService, paymentService } from '../api';
import { formatDate, peso } from '../format';

export default function HomeScreen({ user }) {
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [payFee, setPayFee] = useState(null);
  const [selected, setSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      setError('');
      setBalance(await feeService.getMyBalance());
    } catch (err) {
      setError(err.message || 'Failed to load balance.');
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

  const openPay = (fee) => {
    setSelected([]);
    setPayFee(fee);
  };

  const togglePeriod = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const unpaid = payFee ? payFee.paymentPeriods.filter((p) => !p.isPaid) : [];
  const total = unpaid
    .filter((p) => selected.includes(p.id))
    .reduce((sum, p) => sum + p.amount, 0);

  const confirmPayment = async () => {
    if (selected.length === 0) return;
    setSubmitting(true);
    try {
      const response = await paymentService.initiatePayment({
        paymentType: payFee.feeType,
        amount: total,
        description: `${payFee.semester} - ${selected.length} period(s)`,
        feeStructureId: payFee.id,
        selectedPeriodIds: selected,
      });
      setPayFee(null);
      if (response?.checkoutUrl) {
        await Linking.openURL(response.checkoutUrl);
        setTimeout(load, 2000);
      } else {
        Alert.alert('Payment created', 'No checkout link was returned.');
      }
    } catch (err) {
      Alert.alert('Payment failed', err.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <Text style={styles.greeting}>Hello, {user.fullName}</Text>
        <Text style={styles.usn}>USN: {user.studentNumber}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {balance ? (
          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, styles.balanceCard]}>
              <Text style={styles.summaryLabel}>Total Balance</Text>
              <Text style={styles.summaryValue}>{peso(balance.totalBalance)}</Text>
            </View>
            <View style={[styles.summaryCard, styles.paidCard]}>
              <Text style={styles.summaryLabel}>Total Paid</Text>
              <Text style={styles.summaryValue}>{peso(balance.totalPaid)}</Text>
            </View>
          </View>
        ) : null}

        {balance?.overdueAmount > 0 ? (
          <Text style={styles.overdue}>Overdue: {peso(balance.overdueAmount)}</Text>
        ) : null}

        <Text style={styles.sectionTitle}>My Fees</Text>
        {balance?.fees?.length ? (
          balance.fees.map((fee) => (
            <View key={fee.id} style={styles.feeCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.feeType}>{fee.feeType}</Text>
                <Text style={[styles.status, statusStyle(fee.status)]}>{fee.status}</Text>
              </View>
              <Text style={styles.semester}>{fee.semester}</Text>
              <View style={styles.rowBetween}>
                <Text style={styles.meta}>Balance {peso(fee.balance)}</Text>
                <Text style={styles.meta}>Due {formatDate(fee.dueDate)}</Text>
              </View>
              {fee.balance > 0 ? (
                <Pressable style={styles.payButton} onPress={() => openPay(fee)}>
                  <Text style={styles.payButtonText}>Pay Now</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        ) : (
          <Text style={styles.empty}>No fees assigned yet.</Text>
        )}
      </ScrollView>

      <Modal visible={!!payFee} transparent animationType="slide" onRequestClose={() => setPayFee(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {payFee?.feeType} · {payFee?.semester}
            </Text>
            <Text style={styles.modalHint}>Select the periods to pay:</Text>

            {unpaid.map((period) => {
              const isSelected = selected.includes(period.id);
              return (
                <Pressable
                  key={period.id}
                  style={styles.periodRow}
                  onPress={() => togglePeriod(period.id)}
                >
                  <View style={[styles.checkbox, isSelected && styles.checkboxOn]}>
                    {isSelected ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <Text style={styles.periodName}>{period.periodName}</Text>
                  <Text style={styles.periodAmount}>{peso(period.amount)}</Text>
                </Pressable>
              );
            })}

            <View style={styles.rowBetween}>
              <Text style={styles.modalTotalLabel}>Total</Text>
              <Text style={styles.modalTotal}>{peso(total)}</Text>
            </View>

            <Pressable
              style={[styles.payButton, (selected.length === 0 || submitting) && styles.disabled]}
              onPress={confirmPayment}
              disabled={selected.length === 0 || submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.payButtonText}>Continue to Checkout</Text>
              )}
            </Pressable>
            <Pressable onPress={() => setPayFee(null)} disabled={submitting}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function statusStyle(status) {
  switch (status) {
    case 'Paid':
      return { color: '#047857', backgroundColor: '#d1fae5' };
    case 'Partial':
      return { color: '#b45309', backgroundColor: '#fef3c7' };
    default:
      return { color: '#b91c1c', backgroundColor: '#fee2e2' };
  }
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 32 },
  greeting: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginTop: 6 },
  usn: { fontSize: 13, color: '#475569', marginTop: 2 },
  error: { color: '#b91c1c', marginTop: 12 },
  summaryRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  summaryCard: { flex: 1, borderRadius: 18, padding: 16 },
  balanceCard: { backgroundColor: '#4f46e5' },
  paidCard: { backgroundColor: '#059669' },
  summaryLabel: { color: '#e0e7ff', fontSize: 12, fontWeight: '600' },
  summaryValue: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 6 },
  overdue: { color: '#b91c1c', fontWeight: '700', marginTop: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginTop: 24, marginBottom: 10 },
  feeCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feeType: { fontSize: 16, fontWeight: '700', color: '#111827' },
  semester: { color: '#64748b', fontSize: 13, marginTop: 2, marginBottom: 8 },
  status: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  meta: { color: '#334155', fontSize: 12, marginTop: 4 },
  payButton: { backgroundColor: '#4f46e5', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  payButtonText: { color: '#fff', fontWeight: '700' },
  disabled: { opacity: 0.5 },
  empty: { color: '#64748b', marginTop: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 34 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  modalHint: { color: '#64748b', fontSize: 13, marginTop: 4, marginBottom: 12 },
  periodRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#cbd5e1', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  checkboxOn: { backgroundColor: '#4f46e5', borderColor: '#4f46e5' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  periodName: { flex: 1, color: '#111827', fontWeight: '600' },
  periodAmount: { color: '#334155', fontWeight: '600' },
  modalTotalLabel: { fontWeight: '700', color: '#111827', marginTop: 12 },
  modalTotal: { fontWeight: '800', color: '#4f46e5', fontSize: 18, marginTop: 12 },
  cancel: { textAlign: 'center', color: '#64748b', fontWeight: '600', marginTop: 14 },
});
