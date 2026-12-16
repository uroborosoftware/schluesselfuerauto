'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { confirmAction } from './actions';

const box: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '1.5rem 1.25rem' };
const h1: React.CSSProperties = { fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 .6rem' };
const p: React.CSSProperties = { color: '#475569', margin: '0 0 .9rem', lineHeight: 1.6 };
const cta: React.CSSProperties = { display: 'inline-block', background: 'var(--shop-buy)', color: '#fff', border: 0, borderRadius: 8, padding: '.85rem 1.25rem', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', textDecoration: 'none' };

/** Nothing happens by itself here, unlike on the unsubscribe page: the press of the button is the proof. Works without JavaScript. */
export default function ConfirmConsent({ refId, token, wording }: { refId: string; token: string; wording: string }) {
  const [state, formAction, pending] = useActionState(confirmAction, null);

  if (state?.ok) {
    return (
      <div style={box} role="status">
        <h1 style={h1}>{t('mkt.confirm.done')}</h1>
        {state.code && (
          <>
            <p style={{ ...p, margin: 0 }}>{t('mkt.confirm.code')}</p>
            <p style={{ ...p, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', overflowWrap: 'anywhere' }}>{state.code}</p>
            <p style={p}>{t('coupon.mail.how')} ({state.email}){state.mailed && ` ${t('mkt.confirm.mailed')}`}</p>
            <p style={p}><Link href={`/${slug('catalogus')}`} style={cta}>{t('coupon.mail.cta')}</Link></p>
          </>
        )}
        <p style={{ ...p, margin: 0 }}>{t('mkt.confirm.withdraw')}</p>
      </div>
    );
  }
  if (state) {
    return (
      <div style={box} role="alert">
        <h1 style={h1}>{t(`mkt.confirm.${state.reason}`)}</h1>
        <p style={{ ...p, margin: 0 }}>{t(`mkt.confirm.${state.reason}.p`)} <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a></p>
      </div>
    );
  }
  return (
    <form action={formAction} style={box}>
      <h1 style={h1}>{t('mkt.confirm.title')}</h1>
      <p style={p}>{t('mkt.confirm.intro')}</p>
      <blockquote style={{ ...p, borderLeft: '3px solid #e5e7eb', paddingLeft: '.9rem', fontSize: '.92rem' }}>{wording}</blockquote>
      <input type="hidden" name="ref" value={refId} />
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={pending} style={cta}>{pending ? t('co.busy') : t('mkt.confirm.button')}</button>
      <p style={{ ...p, margin: '1rem 0 0', fontSize: '.88rem' }}>
        {t('mkt.confirm.not')} {t('mkt.more')} <Link href={`/${slug('privacybeleid')}`}>{t('co.terms.pp')}</Link>
      </p>
    </form>
  );
}
