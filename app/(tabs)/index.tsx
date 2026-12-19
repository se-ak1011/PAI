import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Colors, Typography, Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useJobs } from '@/hooks/useJobs';
import { useTaxPot } from '@/hooks/useTaxPot';
import { AddIncomeModal } from '@/components/feature/AddIncomeModal';
import { CreateJobModal } from '@/components/feature/CreateJobModal';
import { MaterialIcons } from '@expo/vector-icons';
import { useAlert } from '@/template/ui';

const { width } = Dimensions.get('window');

function getDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Morning,';
  if (h < 17) return 'Hey,';
  return 'Evening,';
}

function getDateLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  }).toUpperCase();
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { privateJobs } = useJobs();
  const { summary } = useTaxPot();
  const { showAlert } = useAlert();
  const [showIncome, setShowIncome] = useState(false);
  const [showJob, setShowJob] = useState(false);

  const activeJobs = privateJobs.filter(j => ['active', 'in_progress', 'accepted', 'draft', 'sent'].includes(j.status));
  const invoicedJobs = privateJobs.filter(j => j.status === 'invoiced');
  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
  const todaysJobs = privateJobs
    .filter(j => j.scheduled_date === todayStr && j.status !== 'paid' && j.status !== 'cancelled')
    .sort((a, b) => a.title.localeCompare(b.title));
  const totalEarnings = privateJobs
    .filter(j => j.status === 'paid')
    .reduce((s, j) => s + j.total, 0);

  const setupItems = [
    { label: 'Complete your profile', done: !!(user?.city && user?.trades?.length), route: '/(tabs)/profile' },
    { label: 'Add your rates', done: !!(user?.hourly_rate_from || user?.hourly_rate), route: '/(tabs)/profile' },
    { label: 'Send your first quote', done: privateJobs.length > 0, route: '/(tabs)/jobs' },
  ];
  const doneCount = setupItems.filter(i => i.done).length;
  const setupProgress = doneCount / setupItems.length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />

      <View style={styles.topBar}>
        <Text style={styles.dashTitle}>Dashboard</Text>
        <Pressable style={styles.bellBtn} onPress={() => showAlert('Notifications', 'No new notifications.')}>
          <MaterialIcons name="notifications-none" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>
      <View style={styles.topDivider} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.greetRow}>
          <Text style={styles.dateLabel}>{getDateLabel()}</Text>
          <Text style={styles.greetLine}>
            {getDayGreeting()} <Text style={styles.greetName}>{user?.display_name?.split(' ')[0]}.</Text>
          </Text>
        </View>

        {/* Earnings Card */}
        <View style={styles.earningsCard}>
          <Text style={styles.earningsCardLabel}>EARNINGS · {new Date().getFullYear()}</Text>
          <Text style={styles.earningsAmount}>
            <Text style={styles.earningsSymbol}>£</Text>
            {totalEarnings.toFixed(2)}
          </Text>
          <View style={styles.earningsRow}>
            <View>
              <Text style={styles.earningsSub}>EST. SET-ASIDE</Text>
              <Text style={styles.earningsSubVal}>£{summary.totalSetAside.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={styles.earningsSub}>ACTIVE JOBS</Text>
              <Text style={styles.earningsSubVal}>{activeJobs.length}</Text>
            </View>
          </View>
        </View>

        {/* Today's Jobs */}
        <View style={styles.todaySection}>
          <View style={styles.todayHeader}>
            <View style={styles.todayHeaderLeft}>
              <MaterialIcons name="today" size={18} color={Colors.primaryGlow} />
              <Text style={styles.todayTitle}>Today's Jobs</Text>
            </View>
            <Text style={styles.todayCount}>{todaysJobs.length}</Text>
          </View>
          {todaysJobs.length === 0 ? (
            <View style={styles.todayEmpty}>
              <Text style={styles.todayEmptyText}>Nothing booked in for today. Set a date on a job to see it here.</Text>
            </View>
          ) : (
            todaysJobs.map(j => (
              <Pressable
                key={j.id}
                style={styles.todayCard}
                onPress={() => router.push({ pathname: '/job-detail', params: { id: j.id } })}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.todayJobTitle} numberOfLines={1}>{j.title}</Text>
                  <View style={styles.todayMetaRow}>
                    <MaterialIcons name="person" size={13} color={Colors.textMuted} />
                    <Text style={styles.todayMeta} numberOfLines={1}>{j.customer || 'Customer'}</Text>
                    {j.location ? (
                      <>
                        <MaterialIcons name="location-on" size={13} color={Colors.textMuted} style={{ marginLeft: 6 }} />
                        <Text style={styles.todayMeta} numberOfLines={1}>{j.location}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={Colors.textMuted} />
              </Pressable>
            ))
          )}
        </View>

        {user?.subscription_status === 'past_due' ? (
          <View style={[styles.trialCard, { borderColor: Colors.error }]}>
            <View style={styles.trialHeader}>
              <MaterialIcons name="warning" size={16} color={Colors.error} />
              <Text style={[styles.trialBadge, { color: Colors.error }]}>PAYMENT DUE</Text>
            </View>
            <Text style={styles.trialSubtext}>Your subscription payment failed. Update your payment method to keep using PAI.</Text>
            <Pressable style={[styles.addPaymentBtn, { backgroundColor: Colors.error }]} onPress={() => router.navigate('/(tabs)/profile')}>
              <Text style={styles.addPaymentBtnText}>Update payment method</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Get set up */}
        {doneCount < setupItems.length ? (
          <View style={styles.setupCard}>
            <View style={styles.setupHeader}>
              <Text style={styles.setupTitle}>Get set up</Text>
              <Text style={styles.setupCount}>{doneCount}/{setupItems.length} done</Text>
            </View>
            <View style={styles.setupBar}>
              <View style={[styles.setupBarFill, { width: `${setupProgress * 100}%` as any }]} />
            </View>
            {setupItems.map(item => (
              <Pressable key={item.label} style={styles.setupItem} onPress={() => router.navigate(item.route as any)}>
                <View style={[styles.setupCheck, item.done && styles.setupCheckDone]}>
                  {item.done ? <MaterialIcons name="check" size={12} color={Colors.textInverse} /> : null}
                </View>
                <Text style={[styles.setupItemText, item.done && styles.setupItemTextDone]}>{item.label}</Text>
                <MaterialIcons name="chevron-right" size={18} color={Colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Quick Actions */}
        <View style={styles.quickGrid}>
          <Pressable style={styles.quickBtn} onPress={() => setShowJob(true)}>
            <MaterialIcons name="add" size={26} color={Colors.primaryGlow} />
            <Text style={styles.quickLabel}>New job</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => router.navigate('/(tabs)/jobs')}>
            <MaterialIcons name="folder-open" size={26} color={Colors.primaryGlow} />
            <Text style={styles.quickLabel}>Jobs ({privateJobs.length})</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => router.navigate('/(tabs)/taxpot')}>
            <MaterialIcons name="savings" size={26} color={Colors.primaryGlow} />
            <Text style={styles.quickLabel}>Tax Pot</Text>
          </Pressable>
          <Pressable style={styles.quickBtn} onPress={() => setShowIncome(true)}>
            <MaterialIcons name="payments" size={26} color={Colors.primaryGlow} />
            <Text style={styles.quickLabel}>Add income</Text>
          </Pressable>
        </View>

        {/* Active Jobs */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Active jobs</Text>
          <Text style={styles.sectionValue}>£{activeJobs.reduce((s, j) => s + j.total, 0).toFixed(2)}</Text>
        </View>
        {activeJobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>No active jobs. Tap “New job” to quote one.</Text>
          </View>
        ) : (
          activeJobs.slice(0, 3).map(j => (
            <Pressable
              key={j.id}
              style={styles.jobRow}
              onPress={() => router.push({ pathname: '/job-detail', params: { id: j.id } })}
            >
              <View style={styles.jobRowLeft}>
                <Text style={styles.jobRowTitle} numberOfLines={1}>{j.title}</Text>
                <Text style={styles.jobRowSub}>{j.customer} · {j.status}</Text>
              </View>
              <Text style={styles.jobRowAmount}>£{j.total.toLocaleString()}</Text>
            </Pressable>
          ))
        )}

        {/* Recent Invoices */}
        <View style={[styles.sectionRow, { marginTop: Spacing.md }]}>
          <Text style={styles.sectionTitle}>Recent invoices</Text>
        </View>
        {invoicedJobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardText}>No invoices yet.</Text>
          </View>
        ) : (
          invoicedJobs.slice(0, 3).map(j => (
            <Pressable
              key={j.id}
              style={styles.jobRow}
              onPress={() => router.push({ pathname: '/job-detail', params: { id: j.id } })}
            >
              <View style={styles.jobRowLeft}>
                <Text style={styles.jobRowTitle} numberOfLines={1}>{j.title}</Text>
                <Text style={styles.jobRowSub}>{j.customer}</Text>
              </View>
              <Text style={[styles.jobRowAmount, { color: Colors.warning }]}>£{j.total.toLocaleString()}</Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      <AddIncomeModal visible={showIncome} onClose={() => setShowIncome(false)} />
      <CreateJobModal visible={showJob} onClose={() => setShowJob(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
  },
  dashTitle: { ...Typography.brandMD },
  bellBtn: { padding: 4 },
  topDivider: { height: 1, backgroundColor: Colors.border },
  scroll: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 120 },
  greetRow: { gap: 4 },
  todaySection: { gap: 8 },
  todayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  todayHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayTitle: { ...Typography.headingMD },
  todayCount: { ...Typography.dataMD, color: Colors.primaryGlow },
  todayEmpty: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: 16,
  },
  todayEmptyText: { ...Typography.labelSM, color: Colors.textMuted, lineHeight: 18 },
  todayCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: 14,
  },
  todayJobTitle: { ...Typography.dataMD },
  todayMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, flexWrap: 'wrap' },
  todayMeta: { ...Typography.labelSM, color: Colors.textMuted },
  dateLabel: { ...Typography.labelXS, color: Colors.textMuted },
  greetLine: { fontSize: 30, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -0.6 },
  greetName: { color: Colors.primaryGlow },
  earningsCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: 20, gap: 12,
  },
  earningsCardLabel: { ...Typography.labelXS },
  earningsAmount: { fontSize: 40, fontWeight: '800', color: Colors.textPrimary, letterSpacing: -1 },
  earningsSymbol: { fontSize: 30, fontWeight: '700' },
  earningsRow: { flexDirection: 'row', gap: 40 },
  earningsSub: { ...Typography.labelXS, marginBottom: 2 },
  earningsSubVal: { ...Typography.dataMD },
  trialCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: 20, gap: 10,
  },
  trialHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trialBadge: { ...Typography.labelXS, color: Colors.primaryGlow, letterSpacing: 0.8 },
  trialSubtext: { ...Typography.bodySM, color: Colors.textSecondary },
  addPaymentBtn: {
    height: 52, backgroundColor: Colors.primary, borderRadius: Radius.lg,
    alignItems: 'center', justifyContent: 'center', marginTop: 4,
  },
  addPaymentBtnText: { ...Typography.btnMD, color: Colors.textInverse },
  setupCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: 18, gap: 0,
  },
  setupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  setupTitle: { ...Typography.brandSM },
  setupCount: { ...Typography.labelSM },
  setupBar: { height: 3, backgroundColor: Colors.border, borderRadius: 2, marginBottom: 14 },
  setupBarFill: { height: 3, backgroundColor: Colors.primary, borderRadius: 2 },
  setupItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 13, borderTopWidth: 1, borderTopColor: Colors.border,
  },
  setupCheck: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  setupCheckDone: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  setupItemText: { ...Typography.bodyMD, flex: 1 },
  setupItemTextDone: { color: Colors.textMuted, textDecorationLine: 'line-through' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickBtn: {
    width: (width - Spacing.md * 2 - 10) / 2,
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: 20, gap: 10,
  },
  quickLabel: { ...Typography.bodyMD },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { ...Typography.brandSM },
  sectionValue: { ...Typography.dataMD, color: Colors.textSecondary },
  jobRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
    padding: 14,
  },
  jobRowLeft: { flex: 1, gap: 3 },
  jobRowTitle: { ...Typography.dataMD },
  jobRowSub: { ...Typography.labelSM },
  jobRowAmount: { ...Typography.dataMD, color: Colors.success },
  emptyCard: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.border, padding: 28, alignItems: 'center',
  },
  emptyCardText: { ...Typography.bodyMD, color: Colors.textMuted, textAlign: 'center' },
});
