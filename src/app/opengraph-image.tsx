import { ImageResponse } from 'next/og';

// Link preview (WhatsApp, Slack, jury submission form).
export const alt = 'SoundBridge — industria muzicală din România, conectată';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: 72, background: 'radial-gradient(circle at 80% 20%, #5c1420 0%, #0b0b10 55%)', color: '#ededf3',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: '#c0283a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 26, height: 26, borderRadius: 999, border: '6px solid #ededf3' }} />
          </div>
          <div style={{ fontSize: 44, fontWeight: 700 }}>SoundBridge</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 950 }}>Industria muzicală din România, conectată</div>
          <div style={{ fontSize: 32, color: '#f19aa3' }}>Artiști · Case de discuri · Organizatori · Agent AI</div>
        </div>
        <div style={{ fontSize: 24, color: '#9090a6' }}>HACKSTAGE 2026</div>
      </div>
    ),
    size,
  );
}
