import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Platform, useWindowDimensions } from 'react-native';

const DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Kavita Nair, MD (OB/GYN)',
    specialty: 'PCOS & Reproductive Endocrinology • 9 yrs exp',
    fee: '₹599',
    nextSlot: 'Today, 6:30 PM',
    tag: 'Rotterdam Protocol Specialist',
  },
  {
    id: 'doc-2',
    name: 'Dr. Sneha Kulkarni, DM',
    specialty: 'Clinical Endocrinologist • Insulin & Thyroid',
    fee: '₹799',
    nextSlot: 'Tomorrow, 11:00 AM',
    tag: 'Metabolic PCOS Expert',
  },
  {
    id: 'doc-3',
    name: 'Dt. Riya Kapoor, MSc RD',
    specialty: 'PCOS Clinical Nutritionist',
    fee: '₹399',
    nextSlot: 'Today, 8:00 PM',
    tag: 'Indian Low-GI Meal Plans',
  },
];

export default function ConsultTabScreen() {
  const { height } = useWindowDimensions();
  const [shareOpd, setShareOpd] = useState(true);
  const [bookedDoc, setBookedDoc] = useState<(typeof DOCTORS)[0] | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>({});

  const handleBook = (doc: (typeof DOCTORS)[0]) => {
    setConfirmedIds((prev) => ({ ...prev, [doc.id]: true }));
    setBookedDoc(doc);
  };

  return (
    <View style={styles.outerWebWrapper}>
      <View style={[styles.phoneFrame, { minHeight: Platform.OS === 'web' ? Math.min(height - 60, 780) : height - 60 }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.headerTitle}>Verified PCOS Care Team</Text>
          <Text style={styles.headerSub}>No 5-minute rushed OPDs. Doctors review your logs beforehand.</Text>

          <Pressable style={styles.consentBanner} onPress={() => setShareOpd(!shareOpd)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.consentTitle}>Attach 90-Day OPD Summary PDF</Text>
              <Text style={styles.consentSub}>Shares cycle lengths, BBT shift & symptom trends</Text>
            </View>
            <Text style={styles.consentToggle}>{shareOpd ? '✓ ON' : 'OFF'}</Text>
          </Pressable>

          {DOCTORS.map((doc) => {
            const isBooked = Boolean(confirmedIds[doc.id]);
            return (
              <View key={doc.id} style={styles.docCard}>
                <View style={styles.docTopRow}>
                  <Text style={styles.docTag}>{doc.tag}</Text>
                  <Text style={styles.docFee}>{doc.fee}</Text>
                </View>
                <Text style={styles.docName}>{doc.name}</Text>
                <Text style={styles.docSpec}>{doc.specialty}</Text>
                <Text style={styles.docSlot}>Next available: {doc.nextSlot}</Text>

                <Pressable
                  style={[styles.bookBtn, isBooked && styles.bookBtnDone]}
                  onPress={() => handleBook(doc)}
                >
                  <Text style={styles.bookBtnText}>
                    {isBooked ? '✓ Tele-Consult Reserved (View Details)' : 'Book 20-Min Video Consult'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>

        {bookedDoc && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalBadge}>✓ TELEHEALTH ROOM GENERATED</Text>
              <Text style={styles.modalTitle}>Consult Reserved with {bookedDoc.name}</Text>
              <Text style={styles.modalBody}>
                Slot: {bookedDoc.nextSlot} ({bookedDoc.fee})
              </Text>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLine}>
                  • 90-Day OPD Summary PDF: {shareOpd ? 'Attached & Encrypted ✓' : 'Not Shared'}
                </Text>
                <Text style={styles.summaryLine}>
                  • Daily.co Video Link: meet.ovaloop.health/opd-{bookedDoc.id}
                </Text>
              </View>
              <Pressable style={styles.closeBtn} onPress={() => setBookedDoc(null)}>
                <Text style={styles.closeBtnText}>Done</Text>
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
    backgroundColor: '#121016',
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: '#2d2838',
  },
  scrollContent: { padding: 20, paddingTop: 32, paddingBottom: 90, gap: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#9ca3af', fontSize: 12 },
  consentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderColor: '#10b981',
    borderWidth: 1,
    padding: 14,
    borderRadius: 14,
    gap: 10,
  },
  consentTitle: { color: '#6ee7b7', fontSize: 13, fontWeight: '800' },
  consentSub: { color: '#d1d5db', fontSize: 11 },
  consentToggle: { color: '#6ee7b7', fontSize: 12, fontWeight: '800' },
  docCard: {
    backgroundColor: '#1a1721',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2d2838',
    gap: 6,
  },
  docTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  docTag: {
    backgroundColor: 'rgba(236,72,153,0.18)',
    color: '#f472b6',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  docFee: { color: '#fff', fontSize: 15, fontWeight: '800' },
  docName: { color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 2 },
  docSpec: { color: '#9ca3af', fontSize: 12 },
  docSlot: { color: '#6ee7b7', fontSize: 12, fontWeight: '600', marginTop: 2 },
  bookBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  bookBtnDone: { backgroundColor: '#10b981' },
  bookBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  modalOverlay: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1c1824',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#10b981',
    gap: 10,
  },
  modalBadge: { color: '#6ee7b7', fontSize: 10, fontWeight: '800' },
  modalTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  modalBody: { color: '#f472b6', fontSize: 13, fontWeight: '700' },
  summaryBox: { backgroundColor: '#121016', padding: 12, borderRadius: 12, gap: 6 },
  summaryLine: { color: '#e5e7eb', fontSize: 12, lineHeight: 18 },
  closeBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  closeBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});