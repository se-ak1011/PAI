import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { JobCard } from '@/components/feature/JobCard';
import { CreateInvoiceModal } from '@/components/feature/CreateInvoiceModal';
import { Colors, Typography, Spacing, Radius } from '@/constants/theme';
import { useJobs } from '@/hooks/useJobs';
import { MaterialIcons } from '@expo/vector-icons';

const FILTERS = ['All', 'Invoiced', 'Paid'];

export default function JobsScreen() {
  const router = useRouter();
  const { privateJobs } = useJobs();
  const [filter, setFilter] = useState('All');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  const statusMap: Record<string, string[]> = {
    All: [],
    Invoiced: ['invoiced'],
    Paid: ['paid'],
  };
  const statusList = statusMap[filter] ?? [];
  const filteredJobs = statusList.length === 0
    ? privateJobs
    : privateJobs.filter(j => statusList.includes(j.status));

  const totalValue = privateJobs.reduce((s, j) => s + j.total, 0);
  const paidValue = privateJobs.filter(j => j.status === 'paid').reduce((s, j) => s + j.total, 0);
  const paidCount = privateJobs.filter(j => j.status === 'paid').length;
  const invoicedCount = privateJobs.filter(j => j.status === 'invoiced').length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Invoices</Text>
          <Text style={styles.subtitle}>{privateJobs.length} total · £{totalValue.toLocaleString()} value</Text>
        </View>
        <Pressable style={styles.addBtn} onPress={() => setShowInvoiceModal(true)}>
          <MaterialIcons name="add" size={22} color={Colors.textInverse} />
        </Pressable>
      </View>

      <View style={{ height: Spacing.lg }} />

      <View style={styles.statStrip}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.warning }]}>{invoicedCount}</Text>
          <Text style={styles.statLabel}>UNPAID</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.success }]}>{paidCount}</Text>
          <Text style={styles.statLabel}>PAID</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.success }]}>£{paidValue.toLocaleString()}</Text>
          <Text style={styles.statLabel}>COLLECTED</Text>
        </View>
      </View>

      <View style={styles.filterOuter}>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={item => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.filterChip, filter === item && styles.filterChipActive]}
              onPress={() => setFilter(item)}
            >
              <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text>
            </Pressable>
          )}
        />
      </View>

      <FlatList
        data={filteredJobs}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialIcons name="work-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No {filter !== 'All' ? filter.toLowerCase() : ''} invoices</Text>
            <Text style={styles.emptySubtitle}>Create an invoice to get started</Text>
            <Pressable style={styles.emptyBtn} onPress={() => setShowInvoiceModal(true)}>
              <Text style={styles.emptyBtnText}>New Invoice</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onPress={() => router.push({ pathname: '/job-detail', params: { id: item.id } })}
          />
        )}
      />

      <CreateInvoiceModal visible={showInvoiceModal} onClose={() => setShowInvoiceModal(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: Spacing.md, paddingBottom: Spacing.sm,
  },
  title: { ...Typography.brandMD },
  subtitle: { ...Typography.labelMD, color: Colors.textSecondary, marginTop: 2 },
  addBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  statStrip: {
    flexDirection: 'row', backgroundColor: Colors.card,
    marginHorizontal: Spacing.md, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.border, padding: 12, marginBottom: Spacing.sm,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { ...Typography.dataLG },
  statLabel: { ...Typography.labelXS },
  statDivider: { width: 1, backgroundColor: Colors.border, marginVertical: 4 },
  filterOuter: { minHeight: 52, marginBottom: Spacing.xs },
  filterList: { paddingHorizontal: Spacing.md, gap: 8, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: Radius.pill,
    backgroundColor: Colors.cardAlt, borderWidth: 1, borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { ...Typography.labelMD, color: Colors.textSecondary },
  filterTextActive: { color: Colors.textInverse, fontWeight: '600' },
  list: { padding: Spacing.md, paddingTop: Spacing.xs, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: Spacing.xxl, gap: 12 },
  emptyTitle: { ...Typography.headingMD },
  emptySubtitle: { ...Typography.bodyMD, color: Colors.textMuted, textAlign: 'center' },
  emptyBtn: {
    marginTop: 8, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: Colors.primary, borderRadius: Radius.md,
  },
  emptyBtnText: { ...Typography.btnMD, color: Colors.textInverse },
  menuOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', zIndex: 100,
  },
  addMenu: {
    backgroundColor: Colors.card, borderRadius: Radius.xl,
    borderWidth: 1, borderColor: Colors.border,
    margin: Spacing.md, marginBottom: 100, overflow: 'hidden',
  },
  addMenuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  addMenuIconWrap: {
    width: 44, height: 44, borderRadius: Radius.md,
    backgroundColor: Colors.primaryDim, alignItems: 'center', justifyContent: 'center',
  },
  addMenuText: { flex: 1, gap: 3 },
  addMenuLabel: { ...Typography.dataMD },
  addMenuSub: { ...Typography.labelSM, color: Colors.textMuted },
  addMenuDivider: { height: 1, backgroundColor: Colors.border, marginHorizontal: 18 },
});
