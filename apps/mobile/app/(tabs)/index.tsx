import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

interface ReelItem {
  id: string;
  category: string;
  duration: string;
  accent: string;
  emoji: string;
  title: string;
  creator: string;
  badge: string;
  caption: string;
  habit: string;
  likes: number;
  saves: number;
  verified: boolean;
  factCheckNote: string;
}

const REELS: ReelItem[] = [
  {
    id: 'vid-1',
    category: 'CYCLE BASICS',
    duration: '0:40',
    accent: '#281938',
    emoji: '🌺✨',
    title: 'What a Healthy Menstrual Cycle Actually Looks Like',
    creator: 'Dr. Kavita Nair, MD',
    badge: 'OB/GYN • NMC Reg #MH-48219',
    caption:
      'Normal cycles span 24–38 days, and slight shifts with travel or stress are common. Know the 4 signs your hormones are steady.',
    habit: 'Log daily energy & flow',
    likes: 21400,
    saves: 4800,
    verified: true,
    factCheckNote:
      'Verified (FIGO / ACOG Guidelines): Adult cycle lengths range 24–38 days with up to 7–9 days variation.',
  },
  {
    id: 'vid-2',
    category: 'MOVEMENT',
    duration: '0:42',
    accent: '#152c38',
    emoji: '🚶‍♀️🌿',
    title: '10-Min Post-Meal Walk for Steady Energy & Insulin',
    creator: '@ananya.wellness',
    badge: 'Patient Advocate (Pending Review)',
    caption:
      'A gentle 10-minute walk after lunch helps muscles clear glucose smoothly—great for afternoon fatigue and insulin resistance.',
    habit: '10-min post-meal walk',
    likes: 14200,
    saves: 3100,
    verified: false,
    factCheckNote:
      'Pending Advisor Review: Light postprandial walking supports glycemic control across women with and without PCOS.',
  },
  {
    id: 'vid-3',
    category: 'NUTRITION',
    duration: '0:38',
    accent: '#14332a',
    emoji: '🥗🍋',
    title: 'Iron, Magnesium & Seeds: Eating for Cramps & PMS',
    creator: 'Dt. Riya Kapoor, MSc RD',
    badge: 'PCOS Clinical Dietitian',
    caption:
      'Heavy periods deplete ferritin quickly. Pair dal, spinach, or pumpkin seeds with lemon/amla (Vitamin C) to boost absorption.',
    habit: 'Iron + Vitamin C pairing',
    likes: 18400,
    saves: 5200,
    verified: true,
    factCheckNote:
      'Verified: Non-heme iron absorption improves with ascorbic acid; magnesium supports prostaglandin balance.',
  },
  {
    id: 'vid-4',
    category: 'FERTILITY & BBT',
    duration: '0:45',
    accent: '#2c1829',
    emoji: '🌡️📈',
    title: 'How Morning BBT Confirms Ovulation Even in Long Cycles',
    creator: 'Dr. Sneha Kulkarni, DM',
    badge: 'Endocrinologist • NMC Reg #KA-31904',
    caption:
      'A sustained 0.2°C–0.5°C rise in waking basal body temperature after ovulation helps confirm progesterone response—even if your cycle isn’t 28 days.',
    habit: 'Take morning BBT before rising',
    likes: 16800,
    saves: 4100,
    verified: true,
    factCheckNote:
      'Verified: Biphasic BBT shift reflects luteal-phase progesterone thermogenic effect; combine with cervical mucus for accuracy.',
  },
];

export default function ForYouFeedScreen() {
  const { height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedReelIds, setSavedReelIds] = useState<Record<string, boolean>>({ 'vid-1': true });
  const [savedHabits, setSavedHabits] = useState<string[]>(['10-min post-meal walk']);

  // Modals / Drawers
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState('');

  const current = REELS[index];
  const isLiked = !!likedIds[current.id];
  const isSaved = !!savedReelIds[current.id];
  const habitAdded = savedHabits.includes(current.habit);
  const savedReelsList = REELS.filter((r) => savedReelIds[r.id]);

  const stepReel = (dir: number) => {
    setIndex((prev) => (prev + dir + REELS.length) % REELS.length);
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSaveReel = (id: string) => {
    setSavedReelIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleHabit = (habit: string) => {
    setSavedHabits((prev) =>
      prev.includes(habit) ? prev.filter((h) => h !== habit) : [...prev, habit]
    );
  };

  const jumpToReel = (id: string) => {
    const idx = REELS.findIndex((r) => r.id === id);
    if (idx !== -1) setIndex(idx);
    setShowSavedDrawer(false);
  };

  const submitFeedback = async () => {
    if (isSupabaseConfigured) {
      await supabase.from('beta_feedback').insert({
        screen_context: 'for_you_feed',
        rating,
        comment: comment.trim() || 'Beta feedback from For You feed',
      });
    }
    setFeedbackStatus('Thanks! Feedback recorded.');
    setComment('');
    setTimeout(() => {
      setFeedbackStatus('');
      setShowFeedbackModal(false);
    }, 900);
  };

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.frame,
          { minHeight: Platform.OS === 'web' ? Math.min(height - 60, 780) : height - 60 },
        ]}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={[styles.reelStage, { backgroundColor: current.accent }]}>
            {/* Top Bar: Badges + Saved Drawer + Feedback */}
            <View style={styles.topRow}>
              <View style={styles.badgeWrap}>
                <View style={styles.darkPill}>
                  <Text style={styles.darkPillText}>
                    {current.category} • {current.duration}
                  </Text>
                </View>
                {current.verified ? (
                  <Pressable style={styles.verifiedPill} onPress={() => setShowNoteModal(true)}>
                    <Text style={styles.verifiedPillText}>✓ OB/GYN Fact-Checked</Text>
                  </Pressable>
                ) : (
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingPillText}>⏳ Pending Review</Text>
                  </View>
                )}
              </View>

              <View style={styles.headerActions}>
                <Pressable style={styles.headerBtn} onPress={() => setShowSavedDrawer(true)}>
                  <Text style={styles.headerBtnText}>🔖 Saved ({savedReelsList.length})</Text>
                </Pressable>
                <Pressable style={styles.headerBtn} onPress={() => setShowFeedbackModal(true)}>
                  <Text style={styles.headerBtnText}>💬</Text>
                </Pressable>
              </View>
            </View>

            {/* Center Stage */}
            <View style={styles.centerStage}>
              <View style={styles.emojiRing}>
                <Text style={styles.emojiText}>{current.emoji}</Text>
              </View>
              <Text style={styles.reelCounter}>
                Reel {index + 1} of {REELS.length}
              </Text>
              <View style={styles.navBtns}>
                <Pressable style={styles.navBtn} onPress={() => stepReel(-1)}>
                  <Text style={styles.navBtnText}>↑ Prev</Text>
                </Pressable>
                <Pressable style={styles.navBtn} onPress={() => stepReel(1)}>
                  <Text style={styles.navBtnText}>↓ Next</Text>
                </Pressable>
              </View>
            </View>

            {/* Bottom Caption + Right Action Rail */}
            <View style={styles.bottomRow}>
              <View style={styles.captionCol}>
                <Text style={styles.title}>{current.title}</Text>
                <Text style={styles.creator}>
                  {current.creator} • {current.badge}
                </Text>
                <Text style={styles.caption}>{current.caption}</Text>
                <Pressable
                  style={[styles.habitBtn, habitAdded && styles.habitBtnActive]}
                  onPress={() => toggleHabit(current.habit)}
                >
                  <Text style={[styles.habitBtnText, habitAdded && styles.habitBtnTextActive]}>
                    {habitAdded ? '✓ Added to Today’s Tracker' : `+ Try Today: ${current.habit}`}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.rail}>
                <Pressable style={styles.railBtn} onPress={() => toggleLike(current.id)}>
                  <Text style={styles.railIcon}>{isLiked ? '❤️' : '🤍'}</Text>
                  <Text style={styles.railLabel}>
                    {((current.likes + (isLiked ? 1 : 0)) / 1000).toFixed(1)}k
                  </Text>
                </Pressable>

                <Pressable style={styles.railBtn} onPress={() => toggleSaveReel(current.id)}>
                  <Text style={styles.railIcon}>{isSaved ? '🔖' : '📑'}</Text>
                  <Text style={styles.railLabel}>
                    {((current.saves + (isSaved ? 1 : 0)) / 1000).toFixed(1)}k
                  </Text>
                </Pressable>

                <Pressable style={styles.railBtn} onPress={() => setShowNoteModal(true)}>
                  <Text style={styles.railIcon}>🩺</Text>
                  <Text style={styles.railLabel}>Notes</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Fact-Check Note Modal */}
        {showNoteModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalEyebrow}>✓ OB/GYN CLINICAL VERIFICATION</Text>
                <Pressable onPress={() => setShowNoteModal(false)}>
                  <Text style={styles.modalClose}>✕</Text>
                </Pressable>
              </View>
              <Text style={styles.modalTitle}>{current.title}</Text>
              <Text style={styles.modalBody}>{current.factCheckNote}</Text>
              <Pressable style={styles.primaryBtn} onPress={() => setShowNoteModal(false)}>
                <Text style={styles.primaryBtnText}>Got It</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Saved Reels Drawer */}
        {showSavedDrawer && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalEyebrow}>🔖 SAVED REELS ({savedReelsList.length})</Text>
                <Pressable onPress={() => setShowSavedDrawer(false)}>
                  <Text style={styles.modalClose}>✕</Text>
                </Pressable>
              </View>

              <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 10 }}>
                {savedReelsList.length > 0 ? (
                  savedReelsList.map((item) => (
                    <View key={item.id} style={styles.savedItemCard}>
                      <View style={styles.savedItemTop}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.savedItemTitle}>
                            {item.emoji} {item.title}
                          </Text>
                          <Text style={styles.savedItemMeta}>
                            {item.creator} • {item.category}
                          </Text>
                        </View>
                        <Pressable
                          style={styles.removeBtn}
                          onPress={() => toggleSaveReel(item.id)}
                        >
                          <Text style={styles.removeBtnText}>Remove</Text>
                        </Pressable>
                      </View>
                      <Pressable
                        style={styles.openReelBtn}
                        onPress={() => jumpToReel(item.id)}
                      >
                        <Text style={styles.openReelBtnText}>▶ Open in For You Feed</Text>
                      </Pressable>
                    </View>
                  ))
                ) : (
                  <Text style={styles.modalBody}>
                    No reels bookmarked yet. Tap 📑 on any reel to save it here.
                  </Text>
                )}
              </ScrollView>

              <Pressable
                style={styles.secondaryBtn}
                onPress={() => setShowSavedDrawer(false)}
              >
                <Text style={styles.secondaryBtnText}>Close</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Beta Feedback Modal */}
        {showFeedbackModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalEyebrow, { color: '#f472b6' }]}>
                  HELP SHAPE OVALOOP BETA
                </Text>
                <Pressable onPress={() => setShowFeedbackModal(false)}>
                  <Text style={styles.modalClose}>✕</Text>
                </Pressable>
              </View>
              <View style={styles.starRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => setRating(n)}
                    style={[styles.starChip, rating === n && styles.starChipActive]}
                  >
                    <Text style={styles.starChipText}>{n} ★</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="What feature or topic should we add next?"
                placeholderTextColor="#6b7280"
                style={styles.input}
              />
              {feedbackStatus ? <Text style={styles.feedbackOk}>{feedbackStatus}</Text> : null}
              <Pressable style={styles.primaryBtn} onPress={submitFeedback}>
                <Text style={styles.primaryBtnText}>Send Feedback</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#09080c', alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: '100%',
    maxWidth: 420,
    flex: 1,
    backgroundColor: '#121016',
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: '#2d2838',
  },
  scrollContent: { padding: 14, paddingTop: 20, paddingBottom: 84, flexGrow: 1 },
  reelStage: {
    flex: 1,
    minHeight: 540,
    borderRadius: 22,
    padding: 16,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  badgeWrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  darkPill: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  darkPillText: { color: '#e2e8f0', fontSize: 10, fontWeight: '700' },
  verifiedPill: {
    backgroundColor: 'rgba(16,185,129,0.2)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  verifiedPillText: { color: '#6ee7b7', fontSize: 10, fontWeight: '700' },
  pendingPill: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  pendingPillText: { color: '#fcd34d', fontSize: 10, fontWeight: '700' },
  headerActions: { flexDirection: 'row', gap: 6 },
  headerBtn: {
    backgroundColor: 'rgba(0,0,0,0.48)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  headerBtnText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  centerStage: { alignItems: 'center', gap: 10, marginVertical: 18 },
  emojiRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: { fontSize: 34 },
  reelCounter: { color: '#cbd5e1', fontSize: 11, fontWeight: '600' },
  navBtns: { flexDirection: 'row', gap: 8 },
  navBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  navBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  bottomRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  captionCol: { flex: 1, gap: 6 },
  title: { color: '#fff', fontSize: 17, fontWeight: '800', lineHeight: 22 },
  creator: { color: '#f472b6', fontSize: 11, fontWeight: '700' },
  caption: { color: '#cbd5e1', fontSize: 12, lineHeight: 17 },
  habitBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#ec4899',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  habitBtnActive: { backgroundColor: '#10b981' },
  habitBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  habitBtnTextActive: { color: '#052e16', fontWeight: '800' },
  rail: { alignItems: 'center', gap: 14 },
  railBtn: { alignItems: 'center', gap: 2 },
  railIcon: { fontSize: 22 },
  railLabel: { color: '#fff', fontSize: 10, fontWeight: '700' },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#1c1824',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#10b981',
    gap: 10,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalEyebrow: { color: '#6ee7b7', fontSize: 10, fontWeight: '800' },
  modalClose: { color: '#9ca3af', fontSize: 17, fontWeight: '700' },
  modalTitle: { color: '#fff', fontSize: 14, fontWeight: '800' },
  modalBody: { color: '#cbd5e1', fontSize: 12, lineHeight: 18 },
  savedItemCard: {
    backgroundColor: '#121016',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2d2838',
    gap: 8,
  },
  savedItemTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  savedItemTitle: { color: '#fff', fontSize: 12, fontWeight: '700' },
  savedItemMeta: { color: '#9ca3af', fontSize: 10 },
  removeBtn: {
    backgroundColor: '#221e2b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2d2838',
  },
  removeBtnText: { color: '#cbd5e1', fontSize: 10, fontWeight: '600' },
  openReelBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  openReelBtnText: { color: '#052e16', fontSize: 11, fontWeight: '800' },
  starRow: { flexDirection: 'row', gap: 6 },
  starChip: {
    backgroundColor: '#2a2636',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  starChipActive: { backgroundColor: '#ec4899' },
  starChipText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  input: {
    backgroundColor: '#121016',
    color: '#fff',
    borderWidth: 1,
    borderColor: '#2d2838',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12,
  },
  feedbackOk: { color: '#6ee7b7', fontSize: 11, fontWeight: '700' },
  primaryBtn: { backgroundColor: '#ec4899', padding: 12, borderRadius: 11, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#221e2b',
    padding: 11,
    borderRadius: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2d2838',
  },
  secondaryBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});