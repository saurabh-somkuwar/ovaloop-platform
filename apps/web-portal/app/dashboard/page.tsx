'use client';

import React, { useState } from 'react';

interface QueueItem {
  id: string;
  title: string;
  creator: string;
  claim: string;
  status: 'pending' | 'approved';
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: 'vid-101',
    title: '10-Min Post-Meal Calf Raises for Insulin Spikes',
    creator: '@ananya.pcos (Peer Advocate)',
    claim: 'Soleus muscle contractions clear postprandial glucose without heavy cortisol spikes.',
    status: 'pending',
  },
  {
    id: 'vid-102',
    title: 'Spearmint Tea & Free Testosterone Reduction',
    creator: '@fitwithmeera (Creator)',
    claim: '2 cups daily of spearmint tea may mildly reduce free androgen levels over 30 days.',
    status: 'pending',
  },
];

export default function FactCheckDashboard() {
  const [queue, setQueue] = useState<QueueItem[]>(INITIAL_QUEUE);

  const approveReel = (id: string) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'approved' } : item))
    );
  };

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '40px 24px' }}>
      <h2 style={{ fontSize: 24, marginBottom: 6 }}>OB/GYN Advisor Fact-Check Queue</h2>
      <p style={{ color: '#9ca3af', marginBottom: 24 }}>
        Approve evidence-backed reels to attach the &ldquo;Clinically Fact-Checked&rdquo; badge in the mobile feed.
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
            <p style={{ color: '#f472b6', fontSize: 13, margin: '6px 0' }}>{item.creator}</p>
            <p style={{ color: '#d1d5db', fontSize: 14 }}>{item.claim}</p>
            {item.status === 'pending' && (
              <button
                onClick={() => approveReel(item.id)}
                style={{
                  marginTop: 10,
                  background: '#10b981',
                  color: '#052e16',
                  border: 'none',
                  padding: '10px 16px',
                  borderRadius: 8,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Approve & Stamp Clinical Badge
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
