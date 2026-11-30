import Link from 'next/link';

export default function PortalHome() {
  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '48px 24px' }}>
      <h1 style={{ fontSize: 32, marginBottom: 8 }}>OvaLoop Clinical & Creator Studio</h1>
      <p style={{ color: '#9ca3af', marginBottom: 32 }}>
        Review pending creator reels for clinical accuracy, upload educational content, or inspect consented 90-day patient OPD summaries.
      </p>
      <div style={{ display: 'flex', gap: 16 }}>
        <Link
          href="/dashboard"
          style={{
            background: '#ec4899',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: 10,
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Open OB/GYN Fact-Check Queue →
        </Link>
      </div>
    </main>
  );
}
