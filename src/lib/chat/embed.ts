import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import { formatPrice } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import { CHAT_PAGES, CHAT_PHONE, CHAT_RETENTION_DAYS } from './shared';

/*
 * What the chat window (public/embed/as24-chat.js and as24-funnel.js) needs to
 * know about the shop. The window is plain JavaScript outside the build, so
 * ChatSlot.tsx hands it this as data-config: prices, phone number and page
 * addresses then have one source and cannot drift.
 */
export const CHAT_EMBED = {
  brand: SITE_CONFIG.name,
  phone: CHAT_PHONE,
  phoneTel: SITE_CONFIG.phoneTel,
  whatsapp: WHATSAPP_URL,
  retentionDays: CHAT_RETENTION_DAYS,
  privacyPage: CHAT_PAGES.privacy,
  repairPage: CHAT_PAGES.repair,
  /** The only addresses in an answer that become links. */
  pages: Object.values(CHAT_PAGES),
  /** The services of the request form that have a published price. */
  prices: {
    reparatur: formatPrice(SERVICE_SURCHARGE.repair),
    uebertragen: formatPrice(SERVICE_SURCHARGE.send_in),
    fraesen: formatPrice(SERVICE_SURCHARGE.cut_only),
  },
};

/** The window reports its events with this DOM event; ChatSlot.tsx passes them to track(). */
export const CHAT_TRACK_EVENT = 'as24:track';
