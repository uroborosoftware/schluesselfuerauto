import { SITE_CONFIG } from '@/config/site.config';
import { slug } from '@/config/market';

/*
 * What the chat window in the browser and the server both use. Kept free of
 * imports that would pull server code or the catalogue into the browser.
 */

/**
 * The shop pages the assistant may name in an answer. The prompt lists these
 * paths and the chat window turns exactly these into links; any other address
 * in an answer stays plain text.
 */
export const CHAT_PAGES = {
  track: `/${slug('bestelling-volgen')}`,
  repair: `/${slug('reparatie')}`,
  shipping: `/${slug('verzending-en-retour')}`,
  withdraw: `/${slug('herroepen')}`,
  payment: `/${slug('betaalmethoden')}`,
  contact: `/${slug('contact')}`,
  privacy: `/${slug('privacybeleid')}`,
} as const;

/**
 * The phone number in international form. MARKET.phone is written the Dutch way
 * ("06 11 …"), which a German phone would dial as a Wiesbaden number.
 */
export const CHAT_PHONE = SITE_CONFIG.phoneTel.replace(/^\+31(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '+31 $1 $2 $3 $4 $5');

/** How long a conversation is kept: delete_old_chats() in supabase/0087_chat.sql deletes after this; the chat window and the privacy page say it. */
export const CHAT_RETENTION_DAYS = 90;
