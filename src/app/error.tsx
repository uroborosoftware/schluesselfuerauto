'use client';

import { SITE_CONFIG } from '@/config/site.config';
import { MARKET } from '@/config/market';

const de = MARKET.id === 'de';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shop-status-page">
      <h1>{de ? 'Etwas ist schiefgelaufen' : 'Er ging iets mis'}</h1>
      <p>{de ? 'Bitte versuchen Sie es erneut. Klappt es nicht, rufen Sie uns an unter' : 'Probeer het opnieuw. Lukt het niet, bel ons op'} {SITE_CONFIG.phone}.</p>
      <button type="button" onClick={reset} className="shop-status-button">{de ? 'Erneut versuchen' : 'Opnieuw proberen'}</button>
    </div>
  );
}
