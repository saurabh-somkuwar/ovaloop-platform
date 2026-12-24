import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, Platform, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { ShortVideo } from '@ovaloop/shared-types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

const SAMPLE_VIDEOS: (ShortVideo & { accent: string; emoji: string; duration: string })[] = [
  {
    id: 'sample-1',
    creator_id: 'doc-1',
    stream_playback_id: 'demo-1',
    title: 'What a Healthy Menstrual Cycle Actually Looks Like',
    caption: 'A healthy cycle can range anywhere from 24 to 35 days—and shifts by 2–3 days with travel or stress are normal. Here are 4 signs your hormones are humming.',
    category: 'cycle_basics',
    evidence_type: 'clinical_guidance',
    target_tracks: ['general_wellness', 'irregular_pcos'],
    target_phenotypes: [],
    fact_checked_by: 'advisor-1',
    fact_check_note: 'Verified (FIGO / ACOG Guidelines): Normal adult cycle length spans 24–38 days with up to 7–9 days cycle-to-cycle variation.',
    routine_habit_tag: 'Log daily energy & flow',
    views_count: 21500,
    saves_count: 4800,
    created_at: new Date().toISOString(),
    accent: '#281938',
    emoji: '🌺✨',
    duration: '0:40',
    creator: {
      display_name: 'Dr. Kavita Nair, MD',
      verification_badge: 'Board-Certified OB/GYN',
      is_verified: true,
    },
  },
  {
    id: 'sample-2',
    creator_id: 'doc-1',
    stream_playback_id: 'demo-2',
    title: '10-Min Post-Meal Walk for Steady Energy & Insulin',
    caption: 'Whether you have PCOS or simply want to avoid afternoon brain fog, a 10-minute walk after lunch helps muscles absorb glucose smoothly.',
    category: 'movement',
    evidence_type: 'clinical_guidance',
    target_tracks: ['general_wellness', 'irregular_pcos'],
    target_phenotypes: ['insulin_resistant'],
    fact_checked_by: 'advisor-1',
    fact_check_note: 'Verified: Light postprandial walking blunts post-meal glucose spikes and supports metabolic and ovulatory health.',
    routine_habit_tag: '10-min post-meal walk',
    views_count: 14200,
    saves_count: 3100,
    created_at: new Date().toISOString(),
    accent: '#152c38',
    emoji: '🚶‍♀️🌿',
    duration: '0:42',
    creator: {
      display_name: 'Dr. Kavita Nair, MD',
      verification_badge: 'Board-Certified OB/GYN',
      is_verified: true,
    },
  },
  {
    id: 'sample-3',
    creator_id: 'doc-2',
    stream_playback_id: 'demo-3',
    title: 'Iron, Magnesium & Seeds: Eating for Cramps & PMS',
    caption: 'Heavy periods deplete ferritin fast. Pair dal, spinach, or pumpkin seeds with vitamin C (lemon/amla) to boost absorption naturally.',
    category: 'nutrition',
    evidence_type: 'clinical_guidance',
    target_tracks: ['general_wellness', 'pain_pms'],
    target_phenotypes: ['inflammatory_androgenic'],
    fact_checked_by: 'advisor-1',
    fact_check_note: 'Verified: Non-heme iron absorption improves significantly with ascorbic acid; magnesium supports prostaglandin balance.',
    routine_habit_tag: 'Iron + Vitamin C pairing',
    views_count: 18400,
    saves_count: 5200,
    created_at: new Date().toISOString(),
    accent: '#14332a',
    emoji: '🥗🍋',
    duration: '0:38',
    creator: {
      display_name: 'Dt. Riya Kapoor, RD',
      verification_badge: 'Women’s Health Dietitian',
      is_verified: true,
    },
  },
];

export default function ForYouFeedScreen() {
  const { track } = useLocalSearchParams<{ track?: string }>();
  const { height } = useWindowDimensions();
  const [videos, setVideos] = useState(SAMPLE_VIDEOS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedHabits, setSavedHabits] = useState<Record<string, boolean>>({});
  const [selectedFactCheck, setSelectedFactCheck] = useState<(typeof SAMPLE_VIDEOS)[0] | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase
      .from('videos')
      .select('*, creator:profiles(display_name, verification_badge, is_verified)')
      .not('fact_checked_by', 'is', null)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setVideos(
            data.map((v, i) => ({
              ...v,
              accent: SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length].accent,
              emoji: '🩺✨',
              duration: '0:45',
            }))
          );
        }
      });
  }, []);

  const current = videos[currentIndex] || videos[0];
  const nextReel = () => setCurrentIndex((prev) => (prev + 1) % videos.length);
  const prevReel = () => setCurrentIndex((prev) => (prev - 1 + videos.length) % videos.length);

  const submitFeedback = async () => {
    if (!feedbackText.trim()) return;
    if (isSupabaseConfigured) {
      await supabase.from('beta_feedback').insert({
        screen_context: `feed:${track ?? 'general'}`,
        rating,
        comment: feedbackText.trim(),
      });
    }
    setFeedbackSent(true);
    setTimeout(() => {
      setShowFeedback(false);
      setFeedbackSent(false);
      setFeedbackText('');
    }, 1200);
  };

  return (
    <View style={styles.outerWebWrapper}>
      <View style={[styles.phoneFrame, { backgroundColor: current.accent, minHeight: Platform.OS === 'web' ? Math.min(height - 60, 780) : height - 60 }]}>
        <View style={styles.topRow}>
          <View style={styles.badgeRow}>
            <Text style={styles.categoryPill}>{current.category.replace('_', ' ').toUpperCase()} • {current.duration}</Text>
            {current.fact_checked_by && (
              <Pressable style={styles.factCheckPill} onPress={() => setSelectedFactCheck(current)}>
                <Text style={styles.factCheckText}>✓ OB/GYN Fact-Checked</Text>
              </Pressable>
            )}
          </View>
          <Pressable style={styles.feedbackPill} onPress={() => setShowFeedback(true)}>
            <Text style={styles.feedbackPillText}>💬 Feedback</Text>
          </Pressable>
        </View>

        <View style={styles.centerStage}>
          <View style={styles.playCircle}>
            <Text style={styles.stageEmoji}>{current.emoji}</Text>
          </View>
          <Text style={styles.stageHint}>
            Reel {currentIndex + 1} of {videos.length} • {isSupabaseConfigured ? 'Live Feed' : 'Beta Preview'}
          </Text>
          <View style={styles.navControls}>
            <Pressable style={styles.navBtn} onPress={prevReel}>
              <Text style={styles.navBtnText}>↑ Prev</Text>
            </Pressable>
            <Pressable style={styles.navBtn} onPress={nextReel}>
              <Text style={styles.navBtnText}>↓ Next</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.bottomStack}>
            <Text style={styles.title}>{current.title}</Text>
            <Text style={styles.creator}>
              {current.creator?.display_name ?? 'Verified Clinician'} •{' '}
              {current.creator?.verification_badge ?? 'Women’s Health'}
            </Text>
            {current.caption ? <Text style={styles.caption}>{current.caption}</Text> : null}

            {current.routine_habit_tag && (
              <Pressable
                style={[styles.habitBtn, savedHabits[current.id] && styles.habitBtnActive]}
                onPress={() => setSavedHabits((p) => ({ ...p, [current.id]: !p[current.id] }))}
              >
                <Text style={styles.habitBtnText}>
                  {savedHabits[current.id]
                    ? '✓ Added to Today’s Check-In'
                    : '+ Try Today: ' + current.routine_habit_tag}
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.actionRail}>
            <Pressable
              style={styles.railBtn}
              onPress={() => setLikedIds((p) => ({ ...p, [current.id]: !p[current.id] }))}
            >
              <Text style={styles.railIcon}>{likedIds[current.id] ? '❤️' : '🤍'}</Text>
              <Text style={styles.railLabel}>{(current.views_count / 1000).toFixed(1)}k</Text>
            </Pressable>
            <Pressable style={styles.railBtn} onPress={() => setSelectedFactCheck(current)}>
              <Text style={styles.railIcon}>🩺</Text>
              <Text style={styles.railLabel}>Notes</Text>
            </Pressable>
          </View>
        </View>

        {selectedFactCheck && (
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>✓ OB/GYN Clinical Verification Note</Text>
            <Text style={styles.sheetBody}>
              {selectedFactCheck.fact_check_note ??
                'Reviewed by OvaLoop medical advisors against evidence-based gynecology guidelines.'}
            </Text>
            <Pressable style={styles.closeBtn} onPress={() => setSelectedFactCheck(null)}>
              <Text style={styles.closeBtnText}>Got It</Text>
            </Pressable>
          </View>
        )}

        {showFeedback && (
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Help Shape OvaLoop Beta</Text>
            <Text style={styles.sheetBody}>How helpful is this experience for your reproductive health?</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((num) => (
                <Pressable
                  key={num}
                  onPress={() => setRating(num)}
                  style={[styles.rateChip, rating === num && styles.rateChipActive]}
                >
                  <Text style={{ color: '#fff', fontWeight: '700' }}>{num} ★</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={feedbackText}
              onChangeText={setFeedbackText}
              placeholder="What feature or topic should we add next?"
              placeholderTextColor="#9ca3af"
              style={styles.feedbackInput}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable style={[styles.closeBtn, { flex: 1, backgroundColor: '#2a2636' }]} onPress={() => setShowFeedback(false)}>
                <Text style={styles.closeBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.closeBtn, { flex: 2 }]} onPress={submitFeedback}>
                <Text style={styles.closeBtnText}>{feedbackSent ? '✓ Thank You!' : 'Send Feedback'}</Text>
              </Pressable>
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
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 24,
    paddingBottom: 20,
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: '#2d2838',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  badgeRow: { flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap', flex: 1 },
  categoryPill: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    color: '#fff',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 9,
    fontWeight: '700',
  },
  factCheckPill: {
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderColor: '#10b981',
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  factCheckText: { color: '#6ee7b7', fontSize: 9, fontWeight: '700' },
  feedbackPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  feedbackPillText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  centerStage: { alignItems: 'center', gap: 10, marginVertical: 10 },
  playCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageEmoji: { fontSize: 32 },
  stageHint: { color: '#cbd5e1', fontSize: 11, fontWeight: '600' },
  navControls: { flexDirection: 'row', gap: 8, marginTop: 2 },
  navBtn: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  navBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  bottomStack: { flex: 1, gap: 7 },
  title: { color: '#fff', fontSize: 18, fontWeight: '800', lineHeight: 24 },
  creator: { color: '#f472b6', fontSize: 12, fontWeight: '700' },
  caption: { color: '#e5e7eb', fontSize: 12, lineHeight: 18 },
  habitBtn: {
    marginTop: 2,
    backgroundColor: 'rgba(236,72,153,0.2)',
    borderColor: '#ec4899',
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  habitBtnActive: { backgroundColor: '#10b981', borderColor: '#10b981' },
  habitBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  actionRail: { gap: 14, alignItems: 'center', paddingBottom: 4 },
  railBtn: { alignItems: 'center', gap: 2 },
  railIcon: { fontSize: 22 },
  railLabel: { color: '#fff', fontSize: 10, fontWeight: '700' },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#181520',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: '#10b981',
    gap: 10,
  },
  sheetTitle: { color: '#6ee7b7', fontSize: 14, fontWeight: '800' },
  sheetBody: { color: '#e5e7eb', fontSize: 12, lineHeight: 18 },
  rateChip: { backgroundColor: '#2a2636', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  rateChipActive: { backgroundColor: '#ec4899' },
  feedbackInput: {
    backgroundColor: '#121016',
    color: '#fff',
    borderWidth: 1,
    borderColor: '#2d2838',
    borderRadius: 10,
    padding: 10,
    fontSize: 12,
  },
  closeBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
});