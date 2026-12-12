'use client';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ro">
      <body style={{ background: '#0b0b10', color: '#ededf3', fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100dvh', margin: 0 }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>Ceva n-a mers cum trebuia</h1>
          <p style={{ color: '#9090a6', fontSize: 14 }}>Reîncarcă pagina sau încearcă din nou.</p>
          <button onClick={reset} style={{ marginTop: 16, background: '#a11d2b', color: 'white', border: 0, borderRadius: 12, padding: '10px 16px', cursor: 'pointer' }}>
            Încearcă din nou
          </button>
        </div>
      </body>
    </html>
  );
}
