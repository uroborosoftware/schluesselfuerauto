import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { BATTERIE_DE, LEGAL_UPDATED_DE } from '@/content/de/legal';

/**
 * Batterieentsorgung — § 18 BattG. German-only: on the Dutch build this route does not exist.
 */

export const metadata: Metadata = {
  title: 'Hinweise zur Batterieentsorgung',
  description: 'Pflichtinformationen nach § 18 BattG: unentgeltliche Rückgabe von Altbatterien, Bedeutung der durchgestrichenen Mülltonne und der Symbole Pb, Cd und Hg.',
  alternates: { canonical: `${SITE_CONFIG.domain}/batteriegesetz` },
};

const h2: React.CSSProperties = {
  fontSize: '1.2rem',
  fontWeight: 800,
  color: '#0f172a',
  margin: '2.25rem 0 0.6rem',
};

const p: React.CSSProperties = {
  color: '#334155',
  lineHeight: 1.7,
  margin: '0 0 1rem',
  whiteSpace: 'pre-line',
};

export default function BatteriegesetzPage() {
  if (MARKET.id !== 'de') notFound();

  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>Hinweise zur Batterieentsorgung</h1>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        {BATTERIE_DE.map((sec, i) => (
          <div key={sec.h}>
            <h2 style={i === 0 ? { ...h2, marginTop: 0 } : h2}>{sec.h}</h2>
            {sec.p.map((text, j) => (
              <p key={j} style={p}>{text}</p>
            ))}
          </div>
        ))}

        <p style={{ ...p, marginTop: '2.5rem', fontSize: '.9rem', color: '#64748b' }}>
          {LEGAL_UPDATED_DE}
        </p>
      </div>
    </main>
  );
}
