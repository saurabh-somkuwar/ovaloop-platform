import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import {
  buildImportDiffPreview,
  buildThirtyMinOpdBrief,
  parseCsvOrChatLogs,
  type ImportSourceApp,
} from '@ovaloop/shared-types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const SOURCES: ImportSourceApp[] = ['flo', 'clue', 'maya', 'csv', 'chat'];
const SENSITIVE_FLAGS = [
  'Painful intimacy',
  'Heavy clots / flooding',
  'Unwanted facial/body hair',
  'Embarrassed to mention discharge',
];

const SAMPLE_IMPORT = [
  '2026-09-12,medium,36.40,Cramps|Fatigue',
  '2026-10-24,heavy,36.45,Severe Cramps|Bloating',
  '2026-12-05,light,36.75,Acne Flare',
].join('\n');

export default function ImportBridgeScreen() {
  const { height } = useWindowDimensions();
  const [sourceApp, setSourceApp] = useState<ImportSourceApp>('flo');
  const [rawInput, setRawInput] = useState<string>(SAMPLE_IMPORT);
  const [sensitiveFlags, setSensitiveFlags] = useState<string[]>(['Heavy clots / flooding']);
  const [existingDates] = useState<Set<string>>(() => new Set(['2026-10-24']));
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const candidates = useMemo(
    () => parseCsvOrChatLogs(rawInput, sourceApp),
    [rawInput, sourceApp]
  );
  const diffItems = useMemo(
    () => buildImportDiffPreview(candidates, existingDates),
    [candidates, existingDates]
  );
  const opdBrief = useMemo(
    () =>
      buildThirtyMinOpdBrief({
        logs: candidates,
        sensitiveFlags,
        hasImportedHistory: candidates.length > 0,
      }),
    [candidates, sensitiveFlags]
  );

  const toggleFlag = (flag: string) => {
    setSensitiveFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const applyImport = async () => {
    if (candidates.length === 0) {
      setStatusMessage('Add at least one row with YYYY-MM-DD to preview.');
      return;
    }
    setSaving(true);
    try {
      if (isSupabaseConfigured) {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: job } = await supabase
            .from('import_jobs')
            .insert({
              user_id: auth.user.id,
              source_app: sourceApp,
              status: 'applied',
              raw_summary: rawInput.slice(0, 500),
              parsed_rows_count: candidates.length,
              diff_preview: diffItems,
            })
            .select('id')
            .single();

          await supabase.from('daily_logs').upsert(
            candidates.map((c) => ({
              user_id: auth.user!.id,
              log_date: c.log_date,
              flow_intensity: c.flow_intensity,
              bbt_celsius: c.bbt_celsius ?? null,
              symptoms: c.symptoms,
              habits_completed: [],
              mood_score: 3,
            })),
            { onConflict: 'user_id,log_date' }
          );

          await supabase.from('opd_summaries').insert({
            user_id: auth.user.id,
            import_job_ids: job ? [job.id] : [],
            status_label:
              opdBrief.cycleStats.irregularityFlag === 'variable_or_extended'
                ? 'Worth an OB/GYN Check'
                : 'Watch & Track',
            headline: `Imported ${candidates.length} days (${opdBrief.cycleStats.rangeDays})`,
            guidance: opdBrief.followUpQuestions[0] ?? 'Share with OB/GYN for review.',
            window_days: 90,
            sensitive_flags: sensitiveFlags,
            follow_up_questions: opdBrief.followUpQuestions,
            suggested_tests: opdBrief.suggestedTests,
            target_consult_minutes: 30,
            symptoms: Array.from(new Set(candidates.flatMap((c) => c.symptoms))),
            habits_snapshot: [],
            summary_text: JSON.stringify(opdBrief),
          });

          setStatusMessage('Saved import_jobs, merged daily_logs, and updated 1-Page OPD Brief.');
          return;
        }
      }
      setStatusMessage('Diff previewed locally. Connect Supabase Auth to persist.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.frame,
          { minHeight: Platform.OS === 'web' ? Math.min(height - 40, 800) : height - 20 },
        ]}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Import & History Bridge</Text>
          <Text style={styles.sub}>
            Bring past Flo/Clue/Maya exports or chat notes into OvaLoop without losing history.
          </Text>

          <View style={styles.row}>
            {SOURCES.map((s) => (
              <Pressable
                key={s}
                onPress={() => setSourceApp(s)}
                style={[styles.pill, sourceApp === s && styles.pillActive]}
              >
                <Text style={[styles.pillText, sourceApp === s && styles.pillTextActive]}>
                  {s.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            multiline
            value={rawInput}
            onChangeText={setRawInput}
            placeholder="YYYY-MM-DD,flow,bbt,Cramps|Bloating"
            placeholderTextColor="#6b7280"
            style={styles.input}
          />

          <Text style={styles.sectionTitle}>Private Flags for Doctor (No Awkward Explaining)</Text>
          <View style={styles.row}>
            {SENSITIVE_FLAGS.map((flag) => {
              const active = sensitiveFlags.includes(flag);
              return (
                <Pressable
                  key={flag}
                  onPress={() => toggleFlag(flag)}
                  style={[styles.flagChip, active && styles.flagChipActive]}
                >
                  <Text style={styles.flagText}>{active ? '✓ ' : '+ '}{flag}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Before vs. After Diff ({diffItems.length} rows)</Text>
          {diffItems.map((item) => (
            <View key={item.log_date} style={styles.diffCard}>
              <Text style={styles.diffDate}>{item.log_date} • {item.action}</Text>
              <Text style={styles.diffMeta}>{item.summary} ({Math.round(item.confidence * 100)}%)</Text>
            </View>
          ))}

          <View style={styles.briefCard}>
            <Text style={styles.briefTitle}>30-Min OPD Readiness Brief</Text>
            <Text style={styles.briefLine}>
              Cycle Span: {opdBrief.cycleStats.rangeDays} (Median: {opdBrief.cycleStats.medianCycleDays ?? '-'}d)
            </Text>
            <Text style={styles.briefLine}>
              Follow-ups: {opdBrief.followUpQuestions.join(' ')}
            </Text>
            <Text style={styles.briefLine}>
              Tests to discuss: {opdBrief.suggestedTests.join(' • ')}
            </Text>
          </View>

          <Pressable style={styles.cta} onPress={applyImport} disabled={saving}>
            <Text style={styles.ctaText}>
              {saving ? 'Applying...' : 'Approve Diff & Update 1-Page OPD Summary'}
            </Text>
          </Pressable>

          {statusMessage ? <Text style={styles.status}>{statusMessage}</Text> : null}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#09080c', alignItems: 'center' },
  frame: { width: '100%', maxWidth: 420, flex: 1, backgroundColor: '#121016' },
  content: { padding: 20, gap: 12, paddingBottom: 60 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sub: { color: '#9ca3af', fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { backgroundColor: '#1a1721', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  pillActive: { backgroundColor: '#ec4899' },
  pillText: { color: '#d1d5db', fontSize: 11, fontWeight: '700' },
  pillTextActive: { color: '#fff' },
  input: {
    minHeight: 96,
    backgroundColor: '#1a1721',
    color: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2d2838',
    padding: 12,
    fontSize: 12,
  },
  sectionTitle: { color: '#f3f4f6', fontSize: 13, fontWeight: '700', marginTop: 4 },
  flagChip: {
    backgroundColor: '#1a1721',
    borderWidth: 1,
    borderColor: '#2d2838',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  flagChipActive: { borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.16)' },
  flagText: { color: '#e5e7eb', fontSize: 11 },
  diffCard: { backgroundColor: '#1a1721', padding: 10, borderRadius: 10, borderWidth: 1, borderColor: '#2d2838' },
  diffDate: { color: '#f472b6', fontSize: 12, fontWeight: '700' },
  diffMeta: { color: '#d1d5db', fontSize: 11 },
  briefCard: {
    backgroundColor: '#181520',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#10b981',
    gap: 6,
  },
  briefTitle: { color: '#6ee7b7', fontSize: 13, fontWeight: '800' },
  briefLine: { color: '#e5e7eb', fontSize: 12, lineHeight: 17 },
  cta: { backgroundColor: '#ec4899', padding: 14, borderRadius: 12, alignItems: 'center' },
  ctaText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  status: { color: '#6ee7b7', fontSize: 12, fontWeight: '600' },
});