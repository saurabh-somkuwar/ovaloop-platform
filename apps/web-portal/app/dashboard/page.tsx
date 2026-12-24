'use client';

import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const isLive = Boolean(supabaseUrl && !supabaseUrl.includes('your-project'));
const supabase = isLive ? createClient(supabaseUrl, supabaseAnonKey) : null;

interface QueueItem {
  id: string;
  title: string;
  creator_label: string;
  caption: string;
  fact_check_note: string;
  status: 'pending' | 'approved';
}

interface PatientOpdBrief {
  patientLabel: string;
  track: string;
  statusLabel: string;
  cycleRange: string;
  importedSources: string[];
  sensitiveFlags: string[];
  followUpQuestions: string[];
  suggestedTests: string[];
  agenda: { window: string; step: string }[];
}

const SAMPLE_BRIEF: PatientOpdBrief = {
  patientLabel: 'Consented Patient #OPD-408',
  track: 'Irregular Cycles / PCOS + General Wellness',
  statusLabel: 'Watch & Track',
  cycleRange: '28-42d (Median 36d, 90d window)',
  importedSources: ['Flo CSV (14 logs)', 'OvaLoop Pulse (18 logs)'],
  sensitiveFlags: ['Heavy clots / flooding', 'Unwanted facial/body hair'],
  followUpQuestions: [
    'Confirm pregnancy exclusion and any recent weight, travel, or medication shifts.',
    'Clarify clot size, pad/tampon changes per hour, and pain response to NSAIDs.',
  ],
  suggestedTests: [
    'TSH, Prolactin, Fasting Glucose/Insulin (or OGTT)',
    'CBC, Serum Ferritin, Pelvic Ultrasound (if clinically indicated)',
  ],
  agenda: [
    { window: '0-5m', step: 'Scan 1-Page OPD Brief & acknowledge shy/sensitive flags without re-telling' },
    { window: '5-15m', step: 'Targeted follow-ups, differential check & red-flag exclusion' },
    { window: '15-23m', step: 'Confirm diagnostic lab panel & review imported timeline' },
    { window: '23-30m', step: 'Sign off care plan, e-prescription/guidance & push app habit tags' },
  ],
};

const FALLBACK_QUEUE: QueueItem[] = [
  {
    id: 'vid-101',
    title: 'What a Healthy Menstrual Cycle Actually Looks Like (24-38 Days)',
    creator_label: '@dr.kavitanair (OB/GYN)',
    caption: 'Cycle variation of a few days is normal; persistent >38-day gaps deserve an evaluation.',
    fact_check_note: 'Verified against FIGO & ACOG menstrual cycle regularity parameters.',
    status: 'pending',
  },
  {
    id: 'vid-102',
    title: '10-Min Post-Meal Walk for Steady Energy & Insulin',
    creator_label: '@ananya.wellness (Advocate)',
    caption: 'Light soleus/walking movement after meals helps clear glucose without cortisol spikes.',
    fact_check_note: 'Verified: Postprandial walking supports glycemic control across women with and without PCOS.',
    status: 'pending',
  },
];

export default function FactCheckDashboard() {
  const [queue, setQueue] = useState<QueueItem[]>(FALLBACK_QUEUE);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [brief, setBrief] = useState<PatientOpdBrief>(SAMPLE_BRIEF);
  const [signedOff, setSignedOff] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase
      .from('videos')
      .select('id, title, caption, fact_checked_by, fact_check_note, creator:profiles(display_name)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setQueue(
            data.map((row: any) => ({
              id: row.id,
              title: row.title,
              creator_label: row.creator?.display_name ?? 'Creator',
              caption: row.caption ?? '',
              fact_check_note: row.fact_check_note ?? 'Clinically reviewed for accuracy.',
              status: row.fact_checked_by ? 'approved' : 'pending',
            }))
          );
        }
      });

    supabase
      .from('opd_summaries')
      .select('status_label, sensitive_flags, follow_up_questions, suggested_tests, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        const row = data?.[0];
        if (!row) return;
        setBrief((prev) => ({
          ...prev,
          statusLabel: row.status_label ?? prev.statusLabel,
          sensitiveFlags: row.sensitive_flags?.length ? row.sensitive_flags : prev.sensitiveFlags,
          followUpQuestions: row.follow_up_questions?.length
            ? row.follow_up_questions
            : prev.followUpQuestions,
          suggestedTests: row.suggested_tests?.length ? row.suggested_tests : prev.suggestedTests,
        }));
      });
  }, []);

  const approveReel = async (item: QueueItem) => {
    const clinicalNote = notes[item.id]?.trim() || item.fact_check_note;
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        await supabase
          .from('videos')
          .update({ fact_checked_by: userData.user.id, fact_check_note: clinicalNote })
          .eq('id', item.id);
      }
    }
    setQueue((prev) =>
      prev.map((q) =>
        q.id === item.id ? { ...q, fact_check_note: clinicalNote, status: 'approved' } : q
      )
    );
  };

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: '40px 24px', display: 'grid', gap: 28 }}>
      <section
        style={{
          background: '#1a1721',
          border: '1px solid #2d2838',
          borderRadius: 16,
          padding: 24,
          display: 'grid',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#6ee7b7' }}>
              PRE-CONSULT 1-PAGE OPD BRIEF • TARGET 30-MIN VISIT
            </div>
            <h2 style={{ margin: '4px 0 0', fontSize: 22 }}>
              {brief.patientLabel} — {brief.statusLabel}
            </h2>
          </div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: '5px 12px',
              borderRadius: 999,
              background: isLive ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
              color: isLive ? '#6ee7b7' : '#fcd34d',
            }}
          >
            {isLive ? '● Consented Supabase Sync' : '● Sample Brief Preview'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div style={{ background: '#121016', padding: 14, borderRadius: 12 }}>
            <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 700 }}>CYCLE & PROVENANCE</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{brief.cycleRange}</div>
            <div style={{ fontSize: 12, color: '#d1d5db', marginTop: 4 }}>
              Sources: {brief.importedSources.join(' • ')}
            </div>
          </div>

          <div style={{ background: '#121016', padding: 14, borderRadius: 12 }}>
            <div style={{ fontSize: 11, color: '#f472b6', fontWeight: 700 }}>PRIVATE / SHY-PATIENT FLAGS</div>
            <div style={{ fontSize: 13, color: '#e5e7eb', marginTop: 4 }}>
              {brief.sensitiveFlags.join(', ')}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          <div style={{ background: '#121016', padding: 14, borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#fff', marginBottom: 6 }}>
              High-Yield Follow-Ups
            </div>
            {brief.followUpQuestions.map((q) => (
              <p key={q} style={{ margin: '0 0 6px', fontSize: 13, color: '#d1d5db' }}>
                • {q}
              </p>
            ))}
          </div>

          <div style={{ background: '#121016', padding: 14, borderRadius: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#6ee7b7', marginBottom: 6 }}>
              Suggested Diagnostic Tests (Clinician Approval)
            </div>
            {brief.suggestedTests.map((t) => (
              <p key={t} style={{ margin: '0 0 6px', fontSize: 13, color: '#d1d5db' }}>
                • {t}
              </p>
            ))}
          </div>
        </div>

        <div style={{ background: '#121016', padding: 14, borderRadius: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#f472b6', marginBottom: 8 }}>
            30-Minute Structured Consult Agenda
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {brief.agenda.map((a) => (
              <div key={a.window} style={{ fontSize: 13, color: '#e5e7eb' }}>
                <strong>{a.window}:</strong> {a.step}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => setSignedOff(true)}
          style={{
            background: signedOff ? '#10b981' : '#ec4899',
            color: signedOff ? '#052e16' : '#fff',
            border: 'none',
            padding: '11px 18px',
            borderRadius: 10,
            fontWeight: 800,
            cursor: 'pointer',
            justifySelf: 'start',
          }}
        >
          {signedOff ? '✓ Pre-Consult Brief Reviewed & Locked for Call' : 'Mark Brief Reviewed for 30-Min Consult'}
        </button>
      </section>

      <section>
        <h2 style={{ fontSize: 22, margin: '0 0 6px' }}>OB/GYN Advisor Fact-Check Queue</h2>
        <p style={{ color: '#9ca3af', margin: '0 0 18px' }}>
          Review creator videos across women&apos;s reproductive wellness and PCOS, attach a clinical note, and stamp the verified badge.
        </p>

        <div style={{ display: 'grid', gap: 16 }}>
          {queue.map((item) => (
            <div
              key={item.id}
              style={{
                background: '#1a1721',
                border: '1px solid #2d2838',
                borderRadius: 14,
                padding: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 18 }}>{item.title}</h3>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 700,
                    background: item.status === 'approved' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                    color: item.status === 'approved' ? '#6ee7b7' : '#fcd34d',
                  }}
                >
                  {item.status === 'approved' ? '✓ Clinically Reviewed' : 'Pending Review'}
                </span>
              </div>
              <p style={{ color: '#f472b6', fontSize: 13, margin: '6px 0' }}>{item.creator_label}</p>
              <p style={{ color: '#d1d5db', fontSize: 14 }}>{item.caption}</p>

              {item.status === 'pending' ? (
                <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                  <input
                    type="text"
                    placeholder={item.fact_check_note}
                    value={notes[item.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    style={{
                      background: '#121016',
                      color: '#fff',
                      border: '1px solid #2d2838',
                      borderRadius: 8,
                      padding: '10px 12px',
                      fontSize: 13,
                    }}
                  />
                  <button
                    onClick={() => approveReel(item)}
                    style={{
                      background: '#10b981',
                      color: '#052e16',
                      border: 'none',
                      padding: '10px 16px',
                      borderRadius: 8,
                      fontWeight: 700,
                      cursor: 'pointer',
                      justifySelf: 'start',
                    }}
                  >
                    Approve & Stamp OB/GYN Badge
                  </button>
                </div>
              ) : (
                <p style={{ color: '#6ee7b7', fontSize: 13, marginTop: 8 }}>
                  Clinical Note: {item.fact_check_note}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}