import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { SITE_CONFIG } from '@/config/site.config';
import {
  WIDERRUF_DE,
  WIDERRUF_FORMULAR_DE,
  WIDERRUF_NOTES_DE,
  LEGAL_UPDATED_DE,
} from '@/content/de/legal';

/**
 * Widerrufsbelehrung — German-only route.
 *
 * WIDERRUF_DE and WIDERRUF_FORMULAR_DE are the statutory template; the page
 * only lays them out. Our own additions (return address in the Netherlands,
 * the exclusion for cut or learned keys) come after the template as
 * WIDERRUF_NOTES_DE. The Widerrufsrecht section links to the online form.
 *
 * There is no Dutch counterpart: the Dutch shop carries the same information
 * under "verzending en retour". This route 404s on the Dutch build.
 */

export const metadata: Metadata = {
  title: 'Widerrufsbelehrung',
  description:
    'Ihr 14-tägiges Widerrufsrecht, das Muster-Widerrufsformular und die Rücksendeanschrift in den Niederlanden.',
  alternates: { canonical: `${SITE_CONFIG.domain}/widerrufsbelehrung` },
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

export default function WiderrufPage() {
  if (MARKET.id !== 'de') notFound();

  return (
    <main style={{ background: '#fff' }}>
      <section style={{ background: 'linear-gradient(135deg, #070e1a 0%, #0a1628 100%)', padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ color: '#fff', margin: 0, fontSize: 'clamp(1.6rem, 5vw, 2.4rem)' }}>
          Widerrufsbelehrung
        </h1>
      </section>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2.5rem 1.25rem 5rem' }}>
        <Link href={`/${slug('herroepen')}`} className="btn btn-primary" style={{ marginBottom: '1.5rem' }}>
          {t('withdraw.title')}
        </Link>
        {WIDERRUF_DE.map((sec, i) => (
          <div key={sec.h}>
            <h2 style={i === 0 ? { ...h2, marginTop: 0 } : h2}>{sec.h}</h2>
            {sec.p.map((text, j) => (
              <p key={j} style={p}>{text}</p>
            ))}
          </div>
        ))}

        <h2 style={h2}>{WIDERRUF_FORMULAR_DE.h}</h2>
        <div
          style={{
            border: '1px solid var(--color-border, #e4e9ed)',
            borderRadius: 8,
            padding: '1.25rem 1.25rem 0.5rem',
            background: '#f8fafc',
          }}
        >
          <p style={p}>{WIDERRUF_FORMULAR_DE.intro}</p>
          <ul style={{ ...p, paddingLeft: '1.25rem' }}>
            {WIDERRUF_FORMULAR_DE.lines.map((line) => (
              <li key={line} style={{ marginBottom: '0.5rem' }}>{line}</li>
            ))}
          </ul>
          <p style={{ ...p, fontSize: '.9rem', color: '#64748b' }}>
            {WIDERRUF_FORMULAR_DE.footnote}
          </p>
        </div>

        {WIDERRUF_NOTES_DE.map((sec) => (
          <div key={sec.h}>
            <h2 style={h2}>{sec.h}</h2>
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
