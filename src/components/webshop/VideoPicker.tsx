'use client';

import { useState, type CSSProperties } from 'react';
import { t } from '@/i18n';
import { MARKET } from '@/config/market';

/*
 * One compact player and a row of thumbnails to choose from. The visitor picks
 * the question they have; nothing downloads until they press play or pick one.
 */
export type PickerItem = { id: string; title: string; seconds: number; src: string; poster: string; vtt: string };

const length = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const wrap: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.25rem', alignItems: 'start' };
const player: CSSProperties = { display: 'block', width: '100%', height: 'auto', aspectRatio: '16 / 9', background: '#0f172a', borderRadius: 4 };
/* Equal rows, so a title that wraps does not make its card taller than its neighbours. */
const list: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gridAutoRows: '1fr', gap: '.75rem', margin: 0, padding: 0, listStyle: 'none' };
const thumb: CSSProperties = { display: 'block', width: '100%', height: '100%', padding: 0, border: '2px solid #e2e8f0', borderRadius: 4, background: '#fff', cursor: 'pointer', textAlign: 'left', font: 'inherit', overflow: 'hidden' };
const badge: CSSProperties = { position: 'absolute', right: 6, bottom: 6, background: 'rgba(15,23,42,.88)', color: '#fff', fontSize: '.72rem', fontWeight: 700, padding: '2px 6px', borderRadius: 4 };

export default function VideoPicker({ items }: { items: PickerItem[] }) {
  const [index, setIndex] = useState(0);
  // Only a video the visitor chose themselves starts on its own.
  const [picked, setPicked] = useState(false);
  const current = items[index];
  if (!current) return null;

  return (
    <div style={wrap}>
      <figure style={{ margin: 0 }}>
        <video key={current.id} controls playsInline autoPlay={picked} preload={picked ? 'auto' : 'none'} poster={current.poster} width={1280} height={720} style={player} aria-label={current.title}>
          <source src={current.src} type="video/mp4" />
          <track src={current.vtt} kind="captions" srcLang={MARKET.htmlLang} label={t('video.captions')} />
          {t('video.unsupported')}
        </video>
        <figcaption style={{ marginTop: '.5rem', fontSize: '.95rem', color: '#0f172a', fontWeight: 700 }}>{current.title}</figcaption>
      </figure>

      <ul style={list} aria-label={t('video.choose')}>
        {items.map((v, i) => (
          <li key={v.id} style={{ display: 'flex' }}>
            <button
              type="button"
              onClick={() => { setIndex(i); setPicked(true); }}
              aria-pressed={i === index}
              style={{ ...thumb, borderColor: i === index ? '#b93c20' : '#e2e8f0' }}
            >
              <span style={{ position: 'relative', display: 'block' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.poster} alt="" loading="lazy" width={320} height={180} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '16 / 9', objectFit: 'cover' }} />
                <span style={badge}>{length(v.seconds)}</span>
              </span>
              <span style={{ display: 'block', padding: '.45rem .55rem .55rem', fontSize: '.82rem', lineHeight: 1.25, fontWeight: 600, color: i === index ? '#b93c20' : '#0f172a' }}>{v.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
