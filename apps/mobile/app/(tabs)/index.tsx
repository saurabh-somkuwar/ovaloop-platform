import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import type { ShortVideo } from '@ovaloop/shared-types';
import { supabase } from '../../lib/supabase';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function ForYouFeedScreen() {
  const [videos, setVideos] = useState<ShortVideo[]>([]);
  const [selectedFactCheck, setSelectedFactCheck] = useState<ShortVideo | null>(null);

  useEffect(() => {
    supabase
      .from('videos')
      .select('*, creator:profiles(display_name, verification_badge, is_verified)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setVideos(data as ShortVideo[]);
      });
  }, []);

  return (
    <View style={styles.container}>
      <FlashList
        data={videos}
        pagingEnabled
        estimatedItemSize={SCREEN_HEIGHT}
        showsVerticalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.card, { height: SCREEN_HEIGHT }]}>
            <View style={styles.badgeRow}>
              <Text style={styles.categoryPill}>{item.category.toUpperCase()}</Text>
              {item.fact_checked_by && (
                <Pressable
                  style={styles.factCheckPill}
                  onPress={() => setSelectedFactCheck(item)}
                >
                  <Text style={styles.factCheckText}>✓ Clinically Fact-Checked</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.bottomStack}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.creator}>
                {item.creator?.display_name ?? 'Verified Creator'} •{' '}
                {item.creator?.verification_badge ?? 'PCOS Advocate'}
              </Text>
              {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
            </View>
          </View>
        )}
      />

      {selectedFactCheck && (
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>OB/GYN Advisor Clinical Note</Text>
          <Text style={styles.sheetBody}>
            {selectedFactCheck.fact_check_note ??
              'Reviewed against Rotterdam & international PCOS clinical guidelines.'}
          </Text>
          <Pressable style={styles.closeBtn} onPress={() => setSelectedFactCheck(null)}>
            <Text style={styles.closeBtnText}>Close</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121016' },
  card: { justifyContent: 'space-between', padding: 20, paddingTop: 60, paddingBottom: 100 },
  badgeRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  categoryPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    color: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '700',
  },
  factCheckPill: {
    backgroundColor: 'rgba(16,185,129,0.2)',
    borderColor: '#10b981',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  factCheckText: { color: '#6ee7b7', fontSize: 11, fontWeight: '700' },
  bottomStack: { gap: 8 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800' },
  creator: { color: '#f472b6', fontSize: 13, fontWeight: '600' },
  caption: { color: '#d1d5db', fontSize: 14, lineHeight: 20 },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1e1b26',
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 12,
  },
  sheetTitle: { color: '#6ee7b7', fontSize: 16, fontWeight: '800' },
  sheetBody: { color: '#e5e7eb', fontSize: 14, lineHeight: 20 },
  closeBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeBtnText: { color: '#fff', fontWeight: '700' },
});
