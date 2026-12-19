import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Switch, TextInput, Modal, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { Colors, Typography, Spacing, Radius } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { TRADE_CATEGORIES } from '@/constants/config';
import { pickAndUploadLogo } from '@/services/photoService';
import { MaterialIcons } from '@expo/vector-icons';
import { useAlert } from '@/template/ui';

// ─────────────────────────────────────────────
// Edit Profile Modal
// ─────────────────────────────────────────────
function EditProfileModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, updateProfile, operationLoading } = useAuth();
  const { showAlert } = useAlert();
  const [name, setName] = useState(user?.display_name || '');
  const [businessName, setBusinessName] = useState(user?.business_name || '');
  const [city, setCity] = useState(user?.city || '');
  const [postcode, setPostcode] = useState(user?.postcode_area || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [dayRate, setDayRate] = useState(String(user?.hourly_rate_from || ''));
  const [hourlyRate, setHourlyRate] = useState(String((user as any)?.hourly_rate || ''));
  const [preferredShop, setPreferredShop] = useState((user as any)?.preferred_shop || '');
  const [flexiblePricing, setFlexiblePricing] = useState((user as any)?.flexible_pricing ?? false);
  const [selectedTrades, setSelectedTrades] = useState<string[]>(user?.trades || []);
  const [website, setWebsite] = useState((user as any)?.website || '');
  const [logoUrl, setLogoUrl] = useState((user as any)?.logo_url || '');
  const [logoBusy, setLogoBusy] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setName(user?.display_name || '');
      setBusinessName(user?.business_name || '');
      setCity(user?.city || '');
      setPostcode(user?.postcode_area || '');
      setBio(user?.bio || '');
      setDayRate(String(user?.hourly_rate_from || ''));
      setHourlyRate(String((user as any)?.hourly_rate || ''));
      setPreferredShop((user as any)?.preferred_shop || '');
      setFlexiblePricing((user as any)?.flexible_pricing ?? false);
      setSelectedTrades(user?.trades || []);
      setWebsite((user as any)?.website || '');
      setLogoUrl((user as any)?.logo_url || '');
    }
  }, [visible]);

  const toggleTrade = (t: string) =>
    setSelectedTrades(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);

  const handleUploadLogo = async () => {
    if (!user?.id) return;
    setLogoBusy(true);
    const { url, error, cancelled } = await pickAndUploadLogo(user.id);
    setLogoBusy(false);
    if (cancelled) return;
    if (error || !url) { showAlert('Upload failed', error || 'Could not upload the logo.'); return; }
    setLogoUrl(url);
  };

  const handleSave = async () => {
    await updateProfile({
      display_name: name,
      business_name: businessName || undefined,
      bio: bio || undefined,
      city: city || undefined,
      postcode_area: postcode || undefined,
      trades: selectedTrades,
      hourly_rate_from: parseFloat(dayRate) || undefined,
      hourly_rate: parseFloat(hourlyRate) || undefined,
      preferred_shop: preferredShop || undefined,
      flexible_pricing: flexiblePricing,
      website: website || undefined,
      logo_url: logoUrl || undefined,
    });
    showAlert('Saved', 'Your profile has been updated.');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={editStyles.container} edges={['top', 'bottom']}>
        <View style={editStyles.header}>
          <Pressable onPress={onClose} hitSlop={8}>
            <MaterialIcons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
          <Text style={editStyles.title}>Edit Profile</Text>
          <Pressable onPress={handleSave} disabled={operationLoading} hitSlop={8}>
            {operationLoading
              ? <ActivityIndicator size="small" color={Colors.primaryGlow} />
              : <Text style={editStyles.saveText}>Save</Text>}
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={editStyles.scroll} showsVerticalScrollIndicator={false}>
          <View style={editStyles.section}>
            <Text style={editStyles.label}>DISPLAY NAME</Text>
            <TextInput style={editStyles.input} value={name} onChangeText={setName} placeholderTextColor={Colors.textMuted} placeholder="Your name" />
          </View>
          <View style={editStyles.section}>
            <Text style={editStyles.label}>BUSINESS NAME</Text>
            <TextInput style={editStyles.input} value={businessName} onChangeText={setBusinessName} placeholderTextColor={Colors.textMuted} placeholder="Webb & Sons Electrical" />
          </View>
          <View style={editStyles.twoCol}>
            <View style={[editStyles.section, { flex: 1 }]}>
              <Text style={editStyles.label}>CITY</Text>
              <TextInput style={editStyles.input} value={city} onChangeText={setCity} placeholderTextColor={Colors.textMuted} placeholder="Manchester" />
            </View>
            <View style={[editStyles.section, { flex: 1 }]}>
              <Text style={editStyles.label}>POSTCODE AREA</Text>
              <TextInput style={editStyles.input} value={postcode} onChangeText={setPostcode} placeholderTextColor={Colors.textMuted} placeholder="M1" autoCapitalize="characters" />
            </View>
          </View>

          <View style={editStyles.section}>
            <Text style={editStyles.label}>TRADES</Text>
            <View style={editStyles.tradesGrid}>
              {TRADE_CATEGORIES.map(t => (
                <Pressable
                  key={t}
                  style={[editStyles.tradeChip, selectedTrades.includes(t) && editStyles.tradeChipActive]}
                  onPress={() => toggleTrade(t)}
                >
                  <Text style={[editStyles.tradeChipText, selectedTrades.includes(t) && editStyles.tradeChipTextActive]}>{t}</Text>
                  {selectedTrades.includes(t) ? <MaterialIcons name="check" size={12} color={Colors.textInverse} /> : null}
                </Pressable>
              ))}
            </View>
          </View>

          <View style={editStyles.section}>
            <Text style={editStyles.label}>ABOUT / BIO</Text>
            <TextInput
              style={[editStyles.input, editStyles.textarea]}
              value={bio}
              onChangeText={setBio}
              placeholderTextColor={Colors.textMuted}
              placeholder="A short line about your work — shows nowhere public, just for your own records."
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={editStyles.twoCol}>
            <View style={[editStyles.section, { flex: 1 }]}>
              <Text style={editStyles.label}>DAY RATE (£)</Text>
              <TextInput style={editStyles.input} value={dayRate} onChangeText={setDayRate} keyboardType="decimal-pad" placeholderTextColor={Colors.textMuted} placeholder="250" />
            </View>
            <View style={[editStyles.section, { flex: 1 }]}>
              <Text style={editStyles.label}>HOURLY RATE (£)</Text>
              <TextInput style={editStyles.input} value={hourlyRate} onChangeText={setHourlyRate} keyboardType="decimal-pad" placeholderTextColor={Colors.textMuted} placeholder="35" />
            </View>
          </View>

          <View style={editStyles.section}>
            <Text style={editStyles.label}>PREFERRED MATERIALS SUPPLIER</Text>
            <TextInput style={editStyles.input} value={preferredShop} onChangeText={setPreferredShop} placeholderTextColor={Colors.textMuted} placeholder="e.g. Screwfix, Toolstation" />
            <Text style={editStyles.hint}>The AI uses your rates + preferred supplier when building quotes.</Text>
          </View>

          <View style={editStyles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={editStyles.toggleLabel}>Flexible pricing</Text>
              <Text style={editStyles.toggleSub}>AI gives price ranges rather than exact figures.</Text>
            </View>
            <Switch
              value={flexiblePricing}
              onValueChange={setFlexiblePricing}
              trackColor={{ false: Colors.border, true: Colors.primary }}
              thumbColor={Colors.textInverse}
            />
          </View>

          <View style={editStyles.section}>
            <Text style={editStyles.label}>WEBSITE (optional)</Text>
            <TextInput style={editStyles.input} value={website} onChangeText={setWebsite} placeholderTextColor={Colors.textMuted} placeholder="https://yourwebsite.com" autoCapitalize="none" />
          </View>

          {/* Business logo — shown on quotes & invoices */}
          <View style={editStyles.section}>
            <Text style={editStyles.label}>BUSINESS LOGO (optional)</Text>
            <View style={editStyles.logoRow}>
              {logoUrl ? (
                <Image source={{ uri: logoUrl }} style={editStyles.logoPreview} contentFit="contain" />
              ) : (
                <View style={[editStyles.logoPreview, editStyles.logoPlaceholder]}>
                  <MaterialIcons name="image" size={24} color={Colors.textMuted} />
                </View>
              )}
              <Pressable style={editStyles.logoBtn} onPress={handleUploadLogo} disabled={logoBusy}>
                {logoBusy ? (
                  <ActivityIndicator size="small" color={Colors.primaryGlow} />
                ) : (
                  <Text style={editStyles.logoBtnText}>{logoUrl ? 'Change logo' : 'Upload logo'}</Text>
                )}
              </Pressable>
              {logoUrl ? (
                <Pressable hitSlop={8} onPress={() => setLogoUrl('')}>
                  <MaterialIcons name="delete-outline" size={20} color={Colors.error} />
                </Pressable>
              ) : null}
            </View>
            <Text style={editStyles.hint}>Shown on your quotes & invoices.</Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Settings Modal
// ─────────────────────────────────────────────
function SettingsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, logout, deleteAccount, operationLoading } = useAuth();
  const { showAlert } = useAlert();
  const router = useRouter();

  const handleLogout = () => {
    showAlert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive', onPress: async () => {
          onClose();
          await logout();
          router.replace('/auth');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    showAlert(
      'Delete Account',
      'This will permanently delete your account, all jobs, invoices and income records. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: async () => {
            onClose();
            const { error } = await deleteAccount();
            if (error) showAlert('Error', `Could not delete account: ${error}`);
            else router.replace('/auth');
          },
        },
      ]
    );
  };

  const rows = [
    { icon: 'notifications-none', label: 'Notifications', action: () => showAlert('Coming Soon', 'Notification settings coming soon.') },
    { icon: 'lock-outline', label: 'Password & Security', action: () => showAlert('Coming Soon', 'Security settings coming soon.') },
    { icon: 'payment', label: 'Subscription & Billing', action: () => showAlert('Subscription', 'Manage your PAI subscription.') },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={settStyles.container} edges={['top', 'bottom']}>
        <View style={settStyles.header}>
          <Pressable onPress={onClose} hitSlop={8}>
            <MaterialIcons name="close" size={22} color={Colors.textSecondary} />
          </Pressable>
          <Text style={settStyles.title}>Settings</Text>
          <View style={{ width: 30 }} />
        </View>
        <ScrollView contentContainerStyle={settStyles.scroll} showsVerticalScrollIndicator={false}>
          <View style={settStyles.list}>
            {rows.map((row, i) => (
              <Pressable
                key={row.label}
                style={[settStyles.row, i === rows.length - 1 && settStyles.rowLast]}
                onPress={row.action}
              >
                <View style={settStyles.rowLeft}>
                  <MaterialIcons name={row.icon as any} size={20} color={Colors.textSecondary} />
                  <Text style={settStyles.rowLabel}>{row.label}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={Colors.textMuted} />
              </Pressable>
            ))}
          </View>

          <Text style={settStyles.version}>PAI v{Constants.expoConfig?.version ?? '?'} · {user?.id?.slice(0, 8)}</Text>

          <Pressable style={settStyles.signOutBtn} onPress={handleLogout}>
            <MaterialIcons name="logout" size={18} color={Colors.error} />
            <Text style={settStyles.signOutText}>Sign Out</Text>
          </Pressable>

          <Pressable
            style={[settStyles.deleteAccountBtn, operationLoading && { opacity: 0.5 }]}
            onPress={handleDeleteAccount}
            disabled={operationLoading}
          >
            <MaterialIcons name="delete-forever" size={18} color={Colors.textMuted} />
            <Text style={settStyles.deleteAccountText}>Delete Account</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Profile Screen
// ─────────────────────────────────────────────
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [showEdit, setShowEdit] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const logoUrl = (user as any)?.logo_url as string | undefined;
  const initial = (user?.business_name || user?.display_name || '?').charAt(0).toUpperCase();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <View style={styles.topBar}>
        <Text style={styles.title}>Profile</Text>
        <Pressable style={styles.iconBtn} onPress={() => setShowSettings(true)} hitSlop={8}>
          <MaterialIcons name="settings" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>
      <View style={styles.topDivider} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Identity */}
        <View style={styles.identity}>
          <View style={styles.avatar}>
            {logoUrl ? (
              <Image source={{ uri: logoUrl }} style={styles.avatarImg} contentFit="contain" />
            ) : (
              <Text style={styles.avatarText}>{initial}</Text>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{user?.business_name || user?.display_name || 'Your business'}</Text>
            {user?.display_name && user?.business_name ? (
              <Text style={styles.sub}>{user.display_name}</Text>
            ) : null}
            {user?.city ? <Text style={styles.sub}>{user.city}{user.postcode_area ? ` · ${user.postcode_area}` : ''}</Text> : null}
          </View>
          <Pressable style={styles.editBtn} onPress={() => setShowEdit(true)}>
            <MaterialIcons name="edit" size={15} color={Colors.primaryGlow} />
            <Text style={styles.editBtnText}>Edit</Text>
          </Pressable>
        </View>

        {/* Trades */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>TRADES</Text>
          {user?.trades && user.trades.length > 0 ? (
            <View style={styles.chips}>
              {user.trades.map(t => (
                <View key={t} style={styles.chip}><Text style={styles.chipText}>{t}</Text></View>
              ))}
            </View>
          ) : (
            <Pressable onPress={() => setShowEdit(true)}><Text style={styles.addLink}>+ Add your trades</Text></Pressable>
          )}
        </View>

        {/* Rates */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>YOUR RATES</Text>
          <View style={styles.rateRow}>
            <View style={styles.rateItem}>
              <Text style={styles.rateVal}>{user?.hourly_rate_from ? `£${user.hourly_rate_from}` : '—'}</Text>
              <Text style={styles.rateSub}>DAY RATE</Text>
            </View>
            <View style={styles.rateDivider} />
            <View style={styles.rateItem}>
              <Text style={styles.rateVal}>{(user as any)?.hourly_rate ? `£${(user as any).hourly_rate}` : '—'}</Text>
              <Text style={styles.rateSub}>HOURLY</Text>
            </View>
            <View style={styles.rateDivider} />
            <View style={styles.rateItem}>
              <Text style={styles.rateVal} numberOfLines={1}>{(user as any)?.preferred_shop || '—'}</Text>
              <Text style={styles.rateSub}>SUPPLIER</Text>
            </View>
          </View>
          <Text style={styles.cardHint}>The AI quote builder uses these.</Text>
        </View>

        {/* Branding note */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>INVOICE BRANDING</Text>
          <View style={styles.brandRow}>
            {logoUrl ? (
              <Image source={{ uri: logoUrl }} style={styles.brandLogo} contentFit="contain" />
            ) : (
              <View style={[styles.brandLogo, styles.brandLogoEmpty]}>
                <MaterialIcons name="image" size={20} color={Colors.textMuted} />
              </View>
            )}
            <Text style={styles.brandText}>
              {logoUrl ? 'Your logo appears on every quote & invoice.' : 'Add a logo to brand your quotes & invoices.'}
            </Text>
          </View>
        </View>
      </ScrollView>

      <EditProfileModal visible={showEdit} onClose={() => setShowEdit(false)} />
      <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />
    </View>
  );
}

const editStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { ...Typography.headingMD },
  saveText: { ...Typography.btnSM, color: Colors.primaryGlow, fontWeight: '600' },
  scroll: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  section: { marginBottom: 20 },
  label: { ...Typography.labelXS, marginBottom: 8 },
  hint: { ...Typography.labelSM, color: Colors.textMuted, marginTop: 6 },
  input: {
    backgroundColor: Colors.card, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.border, paddingHorizontal: 16, paddingVertical: 14,
    ...Typography.bodyMD, color: Colors.textPrimary,
  },
  textarea: { height: 100, textAlignVertical: 'top', paddingTop: 14 },
  twoCol: { flexDirection: 'row', gap: 12 },
  tradesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tradeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill,
    backgroundColor: Colors.cardAlt, borderWidth: 1, borderColor: Colors.border,
  },
  tradeChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  tradeChipText: { ...Typography.labelMD, color: Colors.textSecondary },
  tradeChipTextActive: { color: Colors.textInverse, fontWeight: '600' },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.cardAlt, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.border, padding: 14, marginBottom: 20,
  },
  toggleLabel: { ...Typography.bodyMD },
  toggleSub: { ...Typography.labelSM, color: Colors.textMuted, marginTop: 2 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoPreview: { width: 64, height: 48, borderRadius: Radius.sm, backgroundColor: Colors.card },
  logoPlaceholder: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  logoBtn: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.primaryLight, backgroundColor: Colors.primaryDim,
  },
  logoBtnText: { ...Typography.btnSM, color: Colors.primaryGlow },
});

const settStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { ...Typography.headingMD },
  scroll: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xxl },
  list: { backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  rowLast: { borderBottomWidth: 0 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { ...Typography.bodyMD },
  version: { ...Typography.labelXS, textAlign: 'center', color: Colors.textMuted },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    padding: 16, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.errorDim,
    backgroundColor: Colors.errorDim,
  },
  signOutText: { ...Typography.btnMD, color: Colors.error },
  deleteAccountBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    padding: 16, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: 'transparent',
  },
  deleteAccountText: { ...Typography.btnMD, color: Colors.textMuted },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 12,
  },
  title: { ...Typography.brandMD },
  iconBtn: { padding: 4 },
  topDivider: { height: 1, backgroundColor: Colors.border },
  scroll: { padding: Spacing.md, gap: Spacing.md, paddingBottom: 120 },
  identity: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: 16,
  },
  avatar: {
    width: 56, height: 56, borderRadius: 16, backgroundColor: Colors.primaryDim,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { fontSize: 24, fontWeight: '800', color: Colors.primaryGlow },
  name: { ...Typography.headingMD },
  sub: { ...Typography.labelSM, color: Colors.textSecondary },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.pill,
    borderWidth: 1, borderColor: Colors.primaryLight, backgroundColor: Colors.primaryDim,
  },
  editBtnText: { ...Typography.btnSM, color: Colors.primaryGlow },
  card: {
    backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1,
    borderColor: Colors.border, padding: 16, gap: 12,
  },
  cardLabel: { ...Typography.labelXS },
  cardHint: { ...Typography.labelSM, color: Colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.pill,
    backgroundColor: Colors.cardAlt, borderWidth: 1, borderColor: Colors.border,
  },
  chipText: { ...Typography.labelMD, color: Colors.textSecondary },
  addLink: { ...Typography.labelMD, color: Colors.primaryGlow },
  rateRow: { flexDirection: 'row', alignItems: 'center' },
  rateItem: { flex: 1, alignItems: 'center', gap: 4 },
  rateVal: { ...Typography.dataMD, maxWidth: '100%' },
  rateSub: { ...Typography.labelXS },
  rateDivider: { width: 1, height: 32, backgroundColor: Colors.border },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandLogo: { width: 56, height: 42, borderRadius: Radius.sm, backgroundColor: Colors.cardAlt },
  brandLogoEmpty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  brandText: { ...Typography.labelSM, color: Colors.textSecondary, flex: 1, lineHeight: 18 },
});
