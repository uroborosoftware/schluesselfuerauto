import { t } from '@/i18n';

/** The four reasons to buy from a small shop, each one in the terms. Shown in the buy box and repeated at checkout, where doubt peaks. */
export const ASSURANCES: [string, string][] = [
  [t('buy.usp.returns'), 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'],
  [t('buy.usp.warranty'), 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  [t('buy.usp.whatsapp'), 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  [t('home.delivery'), 'M1 3h15v13H1zM16 8h4l3 3v5h-7V8z'],
];
