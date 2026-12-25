'use client';

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, background: '#f2f8f4', color: '#16302a' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <p style={{ fontSize: 72, fontWeight: 800, color: '#0f8a5f', margin: 0 }}>500</p>
          <h1>Something went wrong</h1>
          <p>The application failed to load. Please try again.</p>
          <button onClick={() => reset()} style={{ marginTop: 16, padding: '10px 22px', borderRadius: 10, border: 0, background: '#0f8a5f', color: '#fff', cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
