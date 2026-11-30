import React from 'react';

export const metadata = {
  title: 'OvaLoop Clinical & Creator Studio',
  description: 'OB/GYN Fact-Check Queue, Creator Uploader, and Patient OPD Summary Viewer',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, backgroundColor: '#0f0d13', color: '#f9fafb', fontFamily: 'system-ui, sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
