import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { classifyPhenotype, type ReproductiveTrack } from '@ovaloop/shared-types';

const TRACK_OPTIONS: { id: ReproductiveTrack; title: string; desc: string }[] = [
  {
    id: 'general_wellness',
    title: 'Check & Maintain My Reproductive Health',
    desc: 'I have mostly regular cycles and want cycle literacy, PMS ease & baseline tracking.',
  },
  {
    id: 'irregular_pcos',
    title: 'Irregular Cycles or PCOS / PCOD Support',
    desc: 'Skipped/long cycles (>35 days), acne, hair shifts, or insulin/weight management.',
  },
  {
    id: 'pain_pms',
    title: 'Period Pain, Heavy Flow or Mood Shifts',
    desc: 'Understand cramps, fatigue, iron/thyroid clues, and phase-synced routines.',
  },
  {
    id: 'fertility_ovulation',
    title: 'Ovulation & Fertility Readiness',
    desc: 'Confirm fertile windows using BBT and body signals—even with variable cycles.',
  },
];

const SIGNAL_OPTIONS = [
  { id: 'sugar_cravings', label: 'Post-meal energy dips or sugar cravings' },
  { id: 'acne_flare', label: 'Hormonal acne or facial/body hair changes' },
  { id: 'cramps_pms', label: 'Painful cramps, bloating, or pre-period mood shifts' },
  { id: 'stress_sleep', label: 'High stress or restless sleep' },
];

export default function ReproductiveCheckInScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const [selectedTrack, setSelectedTrack] = useState<ReproductiveTrack>('general_wellness');
  const [signals, setSignals] = useState<string[]>([]);

  const toggleSignal = (id: string) => {
    setSignals((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleContinue = () => {
    const goal = selectedTrack === 'fertility_ovulation' ? 'fertility' : 'cycle_regularity';
    const phenotype = classifyPhenotype(signals, goal);
    router.replace({
      pathname: '/(tabs)',
      params: { track: selectedTrack, phenotype },
    });
  };

  return (
    <View style={styles.outerWebWrapper}>
      <View style={[styles.phoneFrame, { minHeight: Platform.OS === 'web' ? Math.min(height - 20, 820) : height }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.stepPill}>OVALOOP • REPRODUCTIVE WELLNESS FOR EVERY WOMAN</Text>
          <Text style={styles.title}>How can OvaLoop support you today?</Text>
          <Text style={styles.subtitle}>
            Whether your cycles are clockwork or unpredictable, OvaLoop adapts to your body—no diagnosis required.
          </Text>

          <Text style={styles.sectionLabel}>1. Choose your focus:</Text>
          <View style={styles.optionList}>
            {TRACK_OPTIONS.map((opt) => {
              const active = selectedTrack === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setSelectedTrack(opt.id)}
                  style={[styles.optionCard, active && styles.optionCardActive]}
                >
                  <Text style={[styles.optionTitle, active && styles.optionTitleActive]}>
                    {active ? '● ' : '○ '}{opt.title}
                  </Text>
                  <Text style={styles.optionDesc}>{opt.desc}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>2. Any signals you notice lately? (Optional)</Text>
          <View style={styles.chipWrap}>
            {SIGNAL_OPTIONS.map((sig) => {
              const active = signals.includes(sig.id);
              return (
                <Pressable
                  key={sig.id}
                  onPress={() => toggleSignal(sig.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {active ? '✓ ' : '+ '}{sig.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable style={styles.primaryBtn} onPress={handleContinue}>
            <Text style={styles.primaryBtnText}>Start My Personalized Experience →</Text>
          </Pressable>
        </ScrollView>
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
  scrollContent: { padding: 20, paddingTop: 28, paddingBottom: 40, gap: 12 },
  stepPill: { color: '#f472b6', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  title: { color: '#fff', fontSize: 21, fontWeight: '800', lineHeight: 27 },
  subtitle: { color: '#9ca3af', fontSize: 12, lineHeight: 18 },
  sectionLabel: { color: '#e5e7eb', fontSize: 13, fontWeight: '700', marginTop: 4 },
  optionList: { gap: 8 },
  optionCard: {
    backgroundColor: '#1a1721',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2d2838',
    gap: 3,
  },
  optionCardActive: { backgroundColor: 'rgba(236,72,153,0.16)', borderColor: '#ec4899' },
  optionTitle: { color: '#f3f4f6', fontSize: 13, fontWeight: '700' },
  optionTitleActive: { color: '#fff' },
  optionDesc: { color: '#9ca3af', fontSize: 11, lineHeight: 16 },
  chipWrap: { gap: 8 },
  chip: {
    backgroundColor: '#1a1721',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2d2838',
  },
  chipActive: { backgroundColor: 'rgba(16,185,129,0.18)', borderColor: '#10b981' },
  chipText: { color: '#d1d5db', fontSize: 12 },
  chipTextActive: { color: '#6ee7b7', fontWeight: '700' },
  primaryBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});