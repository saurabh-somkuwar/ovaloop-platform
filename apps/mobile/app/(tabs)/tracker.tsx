import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const SIGNALS = [
  'Mild Cramps',
  'Severe Cramps',
  'Bloating',
  'High Energy',
  'Fatigue',
  'Acne Flare',
  'Skipped Period (>45d)',
  'Heavy Bleeding',
];
const FLOW_OPTIONS = ['none', 'spotting', 'light', 'medium', 'heavy'] as const;

const BBT_MIN = 35.8;
const BBT_MAX = 37.5;
const BBT_STEP = 0.05;

function getHealthSnapshot(symptoms: string[], energyLevel: number) {
  const highAlertSymptoms = ['Severe Cramps', 'Heavy Bleeding', 'Skipped Period (>45d)'];
  const hasAlert = symptoms.some((s) => highAlertSymptoms.includes(s));

  if (hasAlert || symptoms.length >= 4) {
    return {
      statusLabel: 'Worth an OB/GYN Check',
      tone: 'rose' as const,
      headline: 'Notable cycle or symptom load detected',
      guidance:
        'Logging 2-3 weeks of symptoms and sharing your 1-Page OPD Summary helps an OB/GYN evaluate hormones, thyroid, or iron levels.',
    };
  }

  if (symptoms.includes('Skipped Period (>45d)') || symptoms.length >= 2 || energyLevel <= 2) {
    return {
      statusLabel: 'Watch & Track',
      tone: 'amber' as const,
      headline: 'Mild hormonal or metabolic fluctuations',
      guidance:
        'Consistent daily logs of energy, cycle flow, and habits help distinguish temporary shifts from ongoing patterns.',
    };
  }

  return {
    statusLabel: 'Steady Rhythm',
    tone: 'emerald' as const,
    headline: 'Your reproductive wellness markers look balanced',
    guidance:
      'Regular check-ins establish your personal baseline so subtle changes stand out early.',
  };
}

export default function ReproductiveHealthTrackerScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const [energy, setEnergy] = useState<number>(4);
  const [bbt, setBbt] = useState<number>(36.55);
  const [trackWidth, setTrackWidth] = useState<number>(280);
  const [selectedSignals, setSelectedSignals] = useState<string[]>(['High Energy']);
  const [flow, setFlow] = useState<(typeof FLOW_OPTIONS)[number]>('none');
  const [showOpdModal, setShowOpdModal] = useState<boolean>(false);
  const [savingSummary, setSavingSummary] = useState<boolean>(false);
  const [savedSummaryId, setSavedSummaryId] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string>('');

  const safeBbt = Number.isFinite(bbt) ? bbt : 36.55;
  const snapshot = getHealthSnapshot(selectedSignals, energy);

  const summaryText = [
    'OVALOOP - 1-PAGE REPRODUCTIVE & OPD SUMMARY',
    `Status: ${snapshot.statusLabel} (${snapshot.headline})`,
    `Energy: ${energy}/5 | Flow: ${flow} | Morning BBT: ${safeBbt.toFixed(2)} C`,
    `Logged Signals: ${selectedSignals.length > 0 ? selectedSignals.join(', ') : 'None'}`,
    'Active Habits: 10-min post-meal walk, Daily pulse check-in',
    `Clinical Guidance: ${snapshot.guidance}`,
  ].join('\n');

  const setClampedBbt = (nextVal: number) => {
    if (!Number.isFinite(nextVal)) return;
    const stepped = Math.round(nextVal / BBT_STEP) * BBT_STEP;
    const bounded = Math.min(BBT_MAX, Math.max(BBT_MIN, +stepped.toFixed(2)));
    if (Number.isFinite(bounded)) setBbt(bounded);
  };

  const applyPointerX = (rawX: unknown) => {
    const x = typeof rawX === 'number' ? rawX : Number(rawX);
    if (!Number.isFinite(x) || trackWidth <= 0) return;
    const ratio = Math.min(1, Math.max(0, x / trackWidth));
    setClampedBbt(BBT_MIN + ratio * (BBT_MAX - BBT_MIN));
  };

  const sliderProgress = Math.min(
    100,
    Math.max(0, ((safeBbt - BBT_MIN) / (BBT_MAX - BBT_MIN)) * 100)
  );

  const toggleSignal = (signal: string) => {
    setSelectedSignals((prev) =>
      prev.includes(signal) ? prev.filter((s) => s !== signal) : [...prev, signal]
    );
  };

  const handleSaveSummaryToDb = async () => {
    setSavingSummary(true);
    try {
      if (isSupabaseConfigured) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          const today = new Date().toISOString().split('T')[0];
          await supabase.from('daily_logs').upsert({
            user_id: userData.user.id,
            log_date: today,
            flow_intensity: flow,
            energy_level: energy,
            bbt_celsius: safeBbt,
            symptoms: selectedSignals,
            habits_completed: ['10-min post-meal walk'],
            mood_score: energy,
          });

          const { data: inserted, error } = await supabase
            .from('opd_summaries')
            .insert({
              user_id: userData.user.id,
              status_label: snapshot.statusLabel,
              headline: snapshot.headline,
              guidance: snapshot.guidance,
              window_days: 90,
              energy_score: energy,
              flow_intensity: flow,
              bbt_celsius: safeBbt,
              symptoms: selectedSignals,
              habits_snapshot: ['10-min post-meal walk'],
              target_consult_minutes: 30,
              summary_text: summaryText,
            })
            .select('id')
            .single();

          if (!error && inserted) {
            setSavedSummaryId(inserted.id);
            setSyncMessage('Saved to Supabase (opd_summaries + daily_logs).');
            return;
          }
        }
      }
      setSavedSummaryId(`local-${Date.now()}`);
      setSyncMessage('Preview ready (connect Supabase Auth to persist in opd_summaries).');
    } finally {
      setSavingSummary(false);
    }
  };

  const handleOpenSummary = async () => {
    setShowOpdModal(true);
    await handleSaveSummaryToDb();
  };

  const badgeColor =
    snapshot.tone === 'emerald' ? '#10b981' : snapshot.tone === 'amber' ? '#f59e0b' : '#f43f5e';

  return (
    <View style={styles.outerWebWrapper}>
      <View
        style={[
          styles.phoneFrame,
          { minHeight: Platform.OS === 'web' ? Math.min(height - 60, 780) : height - 60 },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Daily Reproductive Pulse</Text>
              <Text style={styles.headerSub}>20-second check-in for regular & irregular cycles</Text>
            </View>
            <Pressable style={styles.importBtn} onPress={() => router.push('/import-bridge')}>
              <Text style={styles.importBtnText}>Import</Text>
            </Pressable>
          </View>

          <View style={[styles.snapshotCard, { borderColor: badgeColor }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.snapshotEyebrow}>REPRODUCTIVE HEALTH SNAPSHOT</Text>
              <Text style={[styles.statusPill, { backgroundColor: badgeColor }]}>
                {snapshot.statusLabel}
              </Text>
            </View>
            <Text style={styles.snapshotHeadline}>{snapshot.headline}</Text>
            <Text style={styles.snapshotGuidance}>{snapshot.guidance}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Today&apos;s Energy Level ({energy}/5)</Text>
            <View style={styles.flowRow}>
              {[1, 2, 3, 4, 5].map((lvl) => (
                <Pressable
                  key={lvl}
                  onPress={() => setEnergy(lvl)}
                  style={[styles.flowChip, energy === lvl && styles.flowChipActive]}
                >
                  <Text style={[styles.flowText, energy === lvl && styles.flowTextActive]}>
                    {lvl === 1 ? 'Low' : lvl === 3 ? 'Steady' : lvl === 5 ? 'Peak' : `${lvl}/5`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Period / Spotting Flow</Text>
            <View style={styles.flowRow}>
              {FLOW_OPTIONS.map((opt) => {
                const active = flow === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setFlow(opt)}
                    style={[styles.flowChip, active && styles.flowChipActive]}
                  >
                    <Text style={[styles.flowText, active && styles.flowTextActive]}>
                      {opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Body Signals (Tap any that apply)</Text>
            <View style={styles.chipWrap}>
              {SIGNALS.map((s) => {
                const active = selectedSignals.includes(s);
                return (
                  <Pressable
                    key={s}
                    onPress={() => toggleSignal(s)}
                    style={[styles.symptomChip, active && styles.symptomChipActive]}
                  >
                    <Text style={[styles.symptomText, active && styles.symptomTextActive]}>{s}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Morning BBT (Ovulation Cue)</Text>
              <Text style={styles.bbtValue}>{safeBbt.toFixed(2)} °C</Text>
            </View>

            <View
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (Number.isFinite(w) && w > 0) setTrackWidth(w);
              }}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(e) => applyPointerX(e.nativeEvent.locationX)}
              onResponderMove={(e) => applyPointerX(e.nativeEvent.locationX)}
              style={styles.sliderHitArea}
            >
              <View style={styles.sliderTrack}>
                <View style={[styles.sliderFill, { width: `${sliderProgress}%` }]} />
                <View style={[styles.sliderThumb, { left: `${sliderProgress}%` }]} />
              </View>
            </View>

            <View style={styles.scaleLabelsRow}>
              <Text style={styles.scaleLabel}>{BBT_MIN.toFixed(1)}°C</Text>
              <Text style={styles.scaleHint}>Drag or tap bar to adjust</Text>
              <Text style={styles.scaleLabel}>{BBT_MAX.toFixed(1)}°C</Text>
            </View>

            <View style={styles.bbtControls}>
              <Pressable style={styles.stepBtn} onPress={() => setClampedBbt(safeBbt - BBT_STEP)}>
                <Text style={styles.stepBtnText}>- 0.05°</Text>
              </Pressable>
              <Pressable style={styles.stepBtn} onPress={() => setClampedBbt(safeBbt + BBT_STEP)}>
                <Text style={styles.stepBtnText}>+ 0.05°</Text>
              </Pressable>
            </View>
          </View>

          <Pressable style={styles.primaryBtn} onPress={handleOpenSummary}>
            <Text style={styles.primaryBtnText}>Generate & Save 1-Page OPD Summary</Text>
          </Pressable>
        </ScrollView>

        {showOpdModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>1-Page OPD & Health Summary</Text>
                <Pressable onPress={() => setShowOpdModal(false)}>
                  <Text style={styles.modalClose}>✕</Text>
                </Pressable>
              </View>
              <Text style={styles.modalSub}>
                {savingSummary ? 'Saving summary to database...' : syncMessage}
              </Text>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryHeading}>WELLNESS & CYCLE OVERVIEW (30-MIN BRIEF)</Text>
                <Text style={styles.summaryLine}>• Status: {snapshot.statusLabel}</Text>
                <Text style={styles.summaryLine}>• Energy & Flow: {energy}/5 • {flow}</Text>
                <Text style={styles.summaryLine}>• Morning BBT: {safeBbt.toFixed(2)} °C</Text>
                <Text style={styles.summaryLine}>
                  • Signals: {selectedSignals.length > 0 ? selectedSignals.join(', ') : 'None logged'}
                </Text>
                <Text style={styles.summaryLine}>• Note: {snapshot.guidance}</Text>
              </View>
              {savedSummaryId && (
                <Text style={styles.savedTag}>✓ Summary Record ID: {savedSummaryId}</Text>
              )}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <Pressable
                  style={[styles.exportBtn, { flex: 1, backgroundColor: '#2a2636' }]}
                  onPress={handleSaveSummaryToDb}
                >
                  <Text style={[styles.exportBtnText, { color: '#fff' }]}>Re-Save Snapshot</Text>
                </Pressable>
                <Pressable
                  style={[styles.exportBtn, { flex: 1 }]}
                  onPress={() => setShowOpdModal(false)}
                >
                  <Text style={styles.exportBtnText}>Close</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWebWrapper: { flex: 1, backgroundColor: '#09080c', alignItems: 'center', justifyContent: 'center' },
  phoneFrame: {
    width: '100%',
    maxWidth: 420,
    flex: 1,
    backgroundColor: '#121016',
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: '#2d2838',
  },
  scrollContent: { padding: 20, paddingTop: 28, paddingBottom: 90, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#9ca3af', fontSize: 12 },
  importBtn: {
    backgroundColor: '#1e192b',
    borderWidth: 1,
    borderColor: '#ec4899',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  importBtnText: { color: '#f472b6', fontSize: 11, fontWeight: '800' },
  snapshotCard: { backgroundColor: '#181520', padding: 15, borderRadius: 16, borderWidth: 1, gap: 6 },
  snapshotEyebrow: { color: '#9ca3af', fontSize: 10, fontWeight: '800' },
  statusPill: { color: '#09080c', fontSize: 10, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  snapshotHeadline: { color: '#fff', fontSize: 15, fontWeight: '800' },
  snapshotGuidance: { color: '#cbd5e1', fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: '#1a1721', padding: 14, borderRadius: 16, gap: 10, borderWidth: 1, borderColor: '#2d2838' },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { color: '#f3f4f6', fontSize: 13, fontWeight: '700' },
  bbtValue: { color: '#f472b6', fontSize: 17, fontWeight: '800' },
  sliderHitArea: { paddingVertical: 12, justifyContent: 'center', cursor: 'pointer' as any },
  sliderTrack: { height: 8, backgroundColor: '#2a2636', borderRadius: 999, position: 'relative', justifyContent: 'center' },
  sliderFill: { height: 8, backgroundColor: '#ec4899', borderRadius: 999 },
  sliderThumb: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 3, borderColor: '#ec4899', marginLeft: -11, top: -7 },
  scaleLabelsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scaleLabel: { color: '#9ca3af', fontSize: 10, fontWeight: '700' },
  scaleHint: { color: '#6b7280', fontSize: 10 },
  bbtControls: { flexDirection: 'row', gap: 10 },
  stepBtn: { backgroundColor: '#2a2636', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  stepBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  flowRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  flowChip: { backgroundColor: '#2a2636', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 8 },
  flowChipActive: { backgroundColor: '#ec4899' },
  flowText: { color: '#d1d5db', fontSize: 11, fontWeight: '600' },
  flowTextActive: { color: '#fff', fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  symptomChip: { backgroundColor: '#2a2636', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999 },
  symptomChipActive: { backgroundColor: '#10b981' },
  symptomText: { color: '#d1d5db', fontSize: 11 },
  symptomTextActive: { color: '#052e16', fontWeight: '700' },
  primaryBtn: { backgroundColor: '#ec4899', padding: 15, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  modalOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#1c1824', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#10b981', gap: 10 },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: '#6ee7b7', fontSize: 15, fontWeight: '800' },
  modalClose: { color: '#9ca3af', fontSize: 18, fontWeight: '700' },
  modalSub: { color: '#cbd5e1', fontSize: 12 },
  summaryBox: { backgroundColor: '#121016', padding: 12, borderRadius: 12, gap: 6 },
  summaryHeading: { color: '#f472b6', fontSize: 10, fontWeight: '800' },
  summaryLine: { color: '#e5e7eb', fontSize: 12, lineHeight: 18 },
  savedTag: { color: '#6ee7b7', fontSize: 11, fontWeight: '700' },
  exportBtn: { backgroundColor: '#10b981', padding: 12, borderRadius: 10, alignItems: 'center' },
  exportBtnText: { color: '#052e16', fontWeight: '800', fontSize: 13 },
});