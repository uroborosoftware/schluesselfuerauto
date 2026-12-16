'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { unsubscribeAction } from './actions';

const box: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '1.5rem 1.25rem' };
const h1: React.CSSProperties = { fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 .6rem' };
const p: React.CSSProperties = { color: '#475569', margin: '0 0 .75rem', lineHeight: 1.6 };

/**
 * One click: the click on the link in the mail. The page posts the
 * unsubscribe by itself as soon as it opens; the button is only there for a
 * browser without JavaScript.
 */
export default function UnsubscribeNow({ refId, token }: { refId: string; token: string }) {
  const [state, formAction, pending] = useActionState(unsubscribeAction, null);
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const fd = new FormData();
    fd.set('ref', refId);
    fd.set('token', token);
    startTransition(() => formAction(fd));
  }, [formAction, refId, token]);

  if (state?.ok && state.stored) {
    return (
      <div style={box} role="status">
        <h1 style={h1}>{t('unsub.done')}</h1>
        <p style={p}>{t('unsub.done.1')} {state.email}.</p>
        <p style={{ ...p, margin: 0 }}>{t('unsub.done.2')}</p>
      </div>
    );
  }
  if (state) {
    return (
      <div style={box} role="alert">
        <h1 style={h1}>{t(state.ok ? 'unsub.notStored' : 'unsub.invalid')}</h1>
        <p style={{ ...p, margin: 0 }}>
          {t(state.ok ? 'unsub.notStored.p' : 'unsub.invalid.p')} <a href={`mailto:${SITE_CONFIG.email}?subject=${t('unsub.title')}`}>{SITE_CONFIG.email}</a>
        </p>
      </div>
    );
  }
  return (
    <form action={formAction} style={box}>
      <h1 style={h1}>{t('unsub.title')}</h1>
      <p style={p}>{pending ? t('unsub.busy') : t('unsub.intro')}</p>
      <input type="hidden" name="ref" value={refId} />
      <input type="hidden" name="token" value={token} />
      <noscript>
        <button type="submit" style={{ background: '#0f172a', color: '#fff', border: 0, borderRadius: 8, padding: '.75rem 1.1rem', fontWeight: 700, fontSize: '1rem' }}>
          {t('unsub.title')}
        </button>
      </noscript>
    </form>
  );
}
