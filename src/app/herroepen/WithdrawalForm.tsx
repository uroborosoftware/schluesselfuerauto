'use client';

import { useActionState } from 'react';
import { slug } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import { t } from '@/i18n';
import { submitWithdrawal, type WithdrawalState } from './actions';
import { fields } from './fields';

const initialState: WithdrawalState = { status: 'initial' };

export default function WithdrawalForm({ orderNumber = '' }: { orderNumber?: string }) {
  const [state, action, pending] = useActionState(submitWithdrawal, initialState, `/${slug('herroepen')}`);
  const emailLink = <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>;

  if (state.status === 'received') {
    return (
      <section aria-labelledby="withdrawal-receipt">
        <h2 id="withdrawal-receipt">{t('withdraw.receiptSubject')}</h2>
        <p role="status">{state.receipt}</p>
        {!state.emailed && <p role="alert">{t('withdraw.receiptError')} {emailLink}.</p>}
        <dl>
          {fields.map(({ name, label }) => (
            <div key={name} style={{ marginBottom: '.75rem' }}>
              <dt><strong>{t(label)}</strong></dt>
              <dd style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {state.values[name] || (name === 'items' ? t('withdraw.allItems') : '—')}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  return (
    <form action={action} style={{ display: 'grid', gap: '1rem' }}>
      {state.status === 'invalid' && <p role="alert">{t('withdraw.invalid')}</p>}
      {state.status === 'limited' && <p role="alert">{t('withdraw.rateLimit')} {emailLink}.</p>}
      {state.status === 'failed' && <p role="alert">{t('withdraw.sendError')} {emailLink}.</p>}
      {fields.map(({ name, label, type, maxLength, required, ...options }) => {
        const props = {
          id: `withdraw-${name}`,
          name,
          maxLength,
          required,
          defaultValue: state.status === 'initial' ? (name === 'orderNumber' ? orderNumber : '') : state.values[name],
          style: { display: 'block', width: '100%' },
        };
        return (
          <div key={name}>
            <label htmlFor={props.id}>
              {t(label)}{!required && ` (${t('withdraw.optional')})`}
            </label>
            {type === 'textarea'
              ? <textarea {...props} rows={3} aria-describedby={name === 'items' ? 'withdraw-items-hint' : undefined} />
              : <input {...props} type={type} {...options} />}
            {name === 'items' && <small id="withdraw-items-hint">{t('withdraw.itemsHint')}</small>}
          </div>
        );
      })}
      <div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {t('withdraw.submit')}
        </button>
        {pending && <p role="status">{t('withdraw.pending')}</p>}
      </div>
    </form>
  );
}