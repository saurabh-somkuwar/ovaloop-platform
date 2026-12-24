import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

const MODULES = [
  {
    id: 'mod-1',
    tag: 'DIAGNOSIS 101',
    title: 'Understanding the Rotterdam Criteria',
    summary: 'Why you do NOT need ovarian cysts on an ultrasound to have PCOS—and which 2 of 3 clinical signs matter.',
    readTime: '3 min read • OB/GYN Verified',
  },
  {
    id: 'mod-2',
    tag: 'LAB WORK GUIDE',
    title: 'Blood Tests to Ask Your Doctor For',
    summary: 'Fasting Insulin + Glucose (HOMA-IR), Free Testosterone, LH:FSH ratio, AMH, Vitamin D3, and Thyroid panel.',
    readTime: '4 min read • Clinical Checklist',
  },
  {
    id: 'mod-3',
    tag: 'MYTH BUSTER',
    title: 'Why Crash Dieting & HIIT Worsen PCOS',
    summary: 'Severe calorie deficits and daily high-intensity cardio elevate adrenal cortisol and stall ovulation.',
    readTime: '3 min read • Evidence Review',
  },
];

export default function LearnTabScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const [joinedChallenge, setJoinedChallenge] = useState(false);

  return (
    <View style={styles.outerWebWrapper}>
      <View style={[styles.phoneFrame, { minHeight: Platform.OS === 'web' ? Math.min(height - 60, 780) : height - 60 }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.headerTitle}>PCOS Evidence Library</Text>
          <Text style={styles.headerSub}>Structured clinical guides & community habit sprints</Text>

          <Pressable style={styles.quizBanner} onPress={() => router.push('/quiz')}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.quizBadge}>PERSONALIZATION</Text>
              <Text style={styles.quizTitle}>Take / Retake PCOS Phenotype Quiz</Text>
              <Text style={styles.quizSub}>Tune your feed & OPD summary to your dominant driver</Text>
            </View>
            <Text style={styles.quizArrow}>→</Text>
          </Pressable>

          <View style={styles.challengeCard}>
            <Text style={styles.challengeTag}>COMMUNITY SPRINT • 1,420 ACTIVE</Text>
            <Text style={styles.challengeTitle}>21-Day Post-Meal Walk & Protein Reset</Text>
            <Text style={styles.challengeDesc}>
              Build sustainable insulin sensitivity with 10-minute post-meal walks and savory high-protein breakfasts.
            </Text>
            <Pressable
              style={[styles.challengeBtn, joinedChallenge && styles.challengeBtnActive]}
              onPress={() => setJoinedChallenge(!joinedChallenge)}
            >
              <Text style={styles.challengeBtnText}>
                {joinedChallenge ? '✓ Enrolled (Day 1 Streak Active)' : 'Join 21-Day Challenge'}
              </Text>
            </Pressable>
          </View>

          {MODULES.map((m) => (
            <View key={m.id} style={styles.moduleCard}>
              <Text style={styles.moduleTag}>{m.tag}</Text>
              <Text style={styles.moduleTitle}>{m.title}</Text>
              <Text style={styles.moduleSummary}>{m.summary}</Text>
              <Text style={styles.moduleMeta}>{m.readTime}</Text>
            </View>
          ))}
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
  scrollContent: { padding: 20, paddingTop: 32, paddingBottom: 90, gap: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#9ca3af', fontSize: 12 },
  quizBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(236,72,153,0.16)',
    borderColor: '#ec4899',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  quizBadge: { color: '#f472b6', fontSize: 10, fontWeight: '800' },
  quizTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  quizSub: { color: '#d1d5db', fontSize: 11 },
  quizArrow: { color: '#f472b6', fontSize: 22, fontWeight: '800', paddingLeft: 8 },
  challengeCard: {
    backgroundColor: '#1e192b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#3b3252',
    gap: 8,
  },
  challengeTag: { color: '#6ee7b7', fontSize: 10, fontWeight: '800' },
  challengeTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  challengeDesc: { color: '#cbd5e1', fontSize: 12, lineHeight: 18 },
  challengeBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  challengeBtnActive: { backgroundColor: '#10b981' },
  challengeBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  moduleCard: {
    backgroundColor: '#1a1721',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2d2838',
    gap: 6,
  },
  moduleTag: { color: '#f472b6', fontSize: 10, fontWeight: '800' },
  moduleTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  moduleSummary: { color: '#d1d5db', fontSize: 12, lineHeight: 18 },
  moduleMeta: { color: '#6ee7b7', fontSize: 11, fontWeight: '600', marginTop: 2 },
});
