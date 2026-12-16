import type { CSSProperties } from 'react';
import { withBase } from '@/lib/base';
import { t } from '@/i18n';
import { MARKET } from '@/config/market';
import { SITE_CONFIG } from '@/config/site.config';
import VideoPicker, { type PickerItem } from './VideoPicker';

/*
 * The explainer videos (built in docs/videos, web copies in public/videos).
 * Each answers one question that stops an order. They are shown as a shelf:
 * one compact player and thumbnails to choose from, with the video that fits
 * the page in front. Nothing loads until the visitor presses play.
 *
 * The files are <id>.mp4, <id>.jpg (poster) and <id>.vtt (German captions).
 */
export type VideoId = 'reparatie' | 'sleutelcode' | 'welke-sleutel' | 'inleren' | 'behuizing' | 'levertijd';

type Video = { title: string; description: string; seconds: number };

export const VIDEOS: Record<VideoId, Video> = {
  reparatie: { title: 'Autoschlüssel defekt? Wir reparieren ihn', description: 'Eine Taste, die nicht reagiert, oder ein gebrochenes Gehäuse: was wir reparieren, wie das Einsenden funktioniert und was es kostet.', seconds: 77 },
  sleutelcode: { title: 'Was ist ein Schlüsselcode und wo steht er?', description: 'Warum ein Foto oder das Kennzeichen nicht genügt und wo Sie den Schlüsselcode finden.', seconds: 93 },
  'welke-sleutel': { title: 'Welchen Autoschlüssel habe ich?', description: 'Tasten zählen, Schlüsselbart, Chip und Frequenz: So erkennen Sie, welchen Schlüssel Sie haben.', seconds: 90 },
  inleren: { title: 'Was ist Anlernen, und wann ist es nötig?', description: 'Warum ein neuer Schlüssel zunächst nichts tut, wann kein Anlernen nötig ist und wie es geht.', seconds: 80 },
  behuizing: { title: 'Schlüsselgehäuse wechseln: Kann ich das selbst?', description: 'Platine und Chip in ein neues Gehäuse umsetzen, und die zwei Stellen, an denen es schiefgeht.', seconds: 85 },
  levertijd: { title: 'Lieferzeit und Versandkosten', description: 'Wann Ihre Bestellung ankommt, was der Versand kostet und was beim Widerruf für gefräste Schlüssel gilt.', seconds: 66 },
};

/* The order on the shelf when no video is put in front. */
const ORDER: VideoId[] = ['reparatie', 'sleutelcode', 'welke-sleutel', 'inleren', 'behuizing', 'levertijd'];

/* Which video belongs in front on which advice article. */
const BY_ADVICE: Record<string, VideoId> = {
  'welcher-autoschluessel-habe-ich': 'welke-sleutel',
  'funkschluessel-frequenz-433-oder-315-mhz': 'welke-sleutel',
  'keyless-smart-key-erklaert': 'welke-sleutel',
  'autoschluessel-anlernen-programmieren': 'inleren',
  'transponder-wegfahrsperre-erklaert': 'inleren',
  'autoschluessel-gehaeuse-wechseln': 'behuizing',
  'autoschluessel-nachmachen-kosten': 'sleutelcode',
  'autoschluessel-verloren-was-tun': 'sleutelcode',
  'ersatzschluessel-auto-nachmachen-lassen': 'sleutelcode',
  'klappschluessel-reparieren': 'reparatie',
  'funkschluessel-funktioniert-nicht': 'reparatie',
};
export const videoForAdvice = (slug: string): VideoId | undefined => BY_ADVICE[slug];

/*
 * Which question a buyer of this kind of article most often has. Categories not
 * listed (house keys, tools, machines) get no videos: these are about car keys.
 */
const BY_CATEGORY: Record<string, VideoId> = {
  behuizingen: 'behuizing',
  afstandsbedieningen: 'inleren',
  'universal-remotes': 'inleren',
  'smart-keys': 'inleren',
  transpondersleutels: 'inleren',
  transponders: 'inleren',
  printplaten: 'inleren',
  sleutelbaarden: 'sleutelcode',
  noodsleutels: 'sleutelcode',
  'sleutels-zonder-chip': 'sleutelcode',
};
export const videoForCategory = (category?: string | null): VideoId | undefined => (category ? BY_CATEGORY[category] : undefined);

const iso = (s: number) => `PT${Math.floor(s / 60)}M${s % 60}S`;

/* The shelf: every video, with `first` in front and already selected. */
export default function VideoShelf({ first, style }: { first?: VideoId; style?: CSSProperties }) {
  const ids = first ? [first, ...ORDER.filter((id) => id !== first)] : ORDER;
  const file = (id: VideoId, ext: string) => withBase(`/videos/${id}.${ext}`);
  const items: PickerItem[] = ids.map((id) => ({ id, title: VIDEOS[id].title, seconds: VIDEOS[id].seconds, src: file(id, 'mp4'), poster: file(id, 'jpg'), vtt: file(id, 'vtt') }));
  // Structured data for the video in front: that is the one this page is about.
  const lead = ids[0];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: VIDEOS[lead].title,
    description: VIDEOS[lead].description,
    thumbnailUrl: `${SITE_CONFIG.origin}${file(lead, 'jpg')}`,
    contentUrl: `${SITE_CONFIG.origin}${file(lead, 'mp4')}`,
    uploadDate: '2026-12-16',
    duration: iso(VIDEOS[lead].seconds),
    inLanguage: MARKET.htmlLang,
  };
  return (
    <div style={style}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <VideoPicker items={items} />
    </div>
  );
}

/* A titled block for pages that need a heading above the shelf. */
export function VideoSection({ first, background = '#fff' }: { first?: VideoId; background?: string }) {
  return (
    <section className="section" style={{ background, paddingTop: 'clamp(1.5rem, 4vw, 2.5rem)', paddingBottom: 'clamp(1.5rem, 4vw, 2.5rem)' }}>
      <div className="container">
        <h2 className="section-title">{t('video.h2.a')} <span>{t('video.h2.b')}</span></h2>
        <p style={{ margin: '0 0 1.25rem', color: '#475569', maxWidth: 640 }}>
          {t('video.intro')}
        </p>
        <VideoShelf first={first} />
      </div>
    </section>
  );
}
