import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { IMPRESSUM_DE, LEGAL_UPDATED_DE } from '@/content/de/legal';

/**
 * Impressum — § 5 DDG.
 *
 * German-only: there is no Dutch counterpart (the Netherlands has no
 * Impressumspflicht), so on the Dutch build this route does not exist at all.
 */

export const metadata: Metadata = {
  title: 'Impressum',
  description: `Anbieterkennzeichnung nach § 5 DDG für ${SITE_CONFIG.fullName}, ${MARKET.brandName}.`,
  alternates: { canonical: `${SITE_CONFIG.domain}/impressum` },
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

export default function ImpressumPage() {
  if (MARKET.id !== 'de') notFound();

  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>Impressum</h1>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        {IMPRESSUM_DE.map((sec, i) => (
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
