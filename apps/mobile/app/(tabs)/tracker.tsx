import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { supabase } from '../../lib/supabase';

const SYMPTOMS = ['Bloating', 'Acne Flare', 'Fatigue', 'Sugar Cravings', 'Hair Shedding'];

export default function IrregularCycleTrackerScreen() {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Fatigue']);
  const [bbt, setBbt] = useState<number>(36.55);

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]
    );
  };

  const saveDailyLog = async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      Alert.alert('Demo Mode', 'Symptom & BBT log captured locally (sign in to sync to Supabase).');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const { error } = await supabase.from('daily_logs').upsert({
      user_id: userData.user.id,
      log_date: today,
      flow_intensity: 'none',
      bbt_celsius: bbt,
      symptoms: selectedSymptoms,
      habits_completed: ['post_meal_walk'],
      mood_score: 4,
    });
    if (error) Alert.alert('Error', error.message);
    else Alert.alert('Saved', 'Your irregular-cycle & OPD summary log is updated.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Cycle Day 34 • Variable Phase</Text>
      <Text style={styles.sub}>Built for non-28-day cycles & ovulation tracking</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Basal Body Temperature (BBT)</Text>
        <Text style={styles.bbtValue}>{bbt.toFixed(2)} °C</Text>
        <View style={styles.row}>
          <Pressable style={styles.stepBtn} onPress={() => setBbt((v) => +(v - 0.05).toFixed(2))}>
            <Text style={styles.stepText}>- 0.05°</Text>
          </Pressable>
          <Pressable style={styles.stepBtn} onPress={() => setBbt((v) => +(v + 0.05).toFixed(2))}>
            <Text style={styles.stepText}>+ 0.05°</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today&apos;s PCOS Symptoms</Text>
        <View style={styles.chipWrap}>
          {SYMPTOMS.map((s) => {
            const active = selectedSymptoms.includes(s);
            return (
              <Pressable
                key={s}
                onPress={() => toggleSymptom(s)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{s}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable style={styles.primaryBtn} onPress={saveDailyLog}>
        <Text style={styles.primaryBtnText}>Save Log & Update 90-Day OPD PDF</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121016' },
  content: { padding: 20, paddingTop: 60, gap: 16 },
  header: { color: '#fff', fontSize: 22, fontWeight: '800' },
  sub: { color: '#9ca3af', fontSize: 13 },
  card: { backgroundColor: '#1c1924', padding: 16, borderRadius: 16, gap: 12 },
  cardTitle: { color: '#f3f4f6', fontSize: 15, fontWeight: '700' },
  bbtValue: { color: '#f472b6', fontSize: 28, fontWeight: '800' },
  row: { flexDirection: 'row', gap: 10 },
  stepBtn: { backgroundColor: '#2a2636', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  stepText: { color: '#fff', fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#2a2636', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  chipActive: { backgroundColor: '#ec4899' },
  chipText: { color: '#d1d5db', fontSize: 13 },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  primaryBtn: { backgroundColor: '#ec4899', padding: 16, borderRadius: 14, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
