'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MARKET, slug } from '@/config/market';
import { t } from '@/i18n';
import { addToCart } from '@/lib/cart';
import { formatPrice } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import s from './page.module.css';

export interface Housing { slug: string; href: string; name: string; image: string; buttons: number; price: number }

const href = (make: string) => `/${slug('reparatie')}?${slug('merk')}=${make}#${MARKET.id === 'de' ? 'gehaeuse' : 'behuizing'}`;
const buttonCount = (n: number) => `${n} ${t(n === 1 ? 'repair.button' : 'repair.buttons')}`;

/** Shown as buttons; every other make is in the list next to them. */
const POPULAR = ['volkswagen', 'opel', 'peugeot', 'renault', 'ford', 'bmw', 'audi', 'citroen'];

export default function RepairFunnel({ makes, make, items, whatsapp }: {
  makes: { name: string; slug: string }[];
  make: string;
  items: Housing[];
  whatsapp: string;
}) {
  const router = useRouter();
  const seen = useRef(make);
  // A make chosen on this page goes on to its housings; an ad link (?marke=) starts at the top.
  // Instant: the page's smooth scrolling is cut off by the navigation itself.
  useEffect(() => {
    if (seen.current === make) return;
    seen.current = make;
    document.getElementById('stap-2')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [make]);

  return (
    <>
      <h2><span className={s.num}>1</span> {t('repair.whichMake')}</h2>
      <div className={s.makes}>
        {makes.filter((m) => POPULAR.includes(m.slug)).map((m) => (
          <Link key={m.slug} href={href(m.slug)} scroll={false} className={m.slug === make ? s.on : undefined} aria-current={m.slug === make ? 'true' : undefined}>{m.name}</Link>
        ))}
        <select aria-label={t('repair.allMakes')} value={make} onChange={(e) => e.target.value && router.push(href(e.target.value), { scroll: false })}>
          <option value="">{t('repair.allMakes')}…</option>
          {makes.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </select>
      </div>
      {make && <Choose key={make} items={items} whatsapp={whatsapp} />}
    </>
  );
}

/** Housing, cutting, total. Mounted per make, so another make starts empty. */
function Choose({ items, whatsapp }: { items: Housing[]; whatsapp: string }) {
  const router = useRouter();
  const [buttons, setButtons] = useState(0);
  const [picked, setPicked] = useState<Housing | null>(null);
  // Starts at "no": a paid extra may not be chosen for the customer (BW 6:230j, § 312a Abs. 3 BGB).
  const [cut, setCut] = useState(false);

  const step2 = useRef<HTMLHeadingElement>(null);
  const toStep2 = () => step2.current?.scrollIntoView({ block: 'start', behavior: 'instant' });

  const pick = (h: Housing | null) => { setPicked(h); window.requestAnimationFrame(toStep2); };

  const counts = [...new Set(items.map((i) => i.buttons))].sort((a, b) => a - b);
  // Once chosen only that one stays, so the question about cutting cannot be scrolled past.
  const shown = picked ? [picked] : buttons ? items.filter((i) => i.buttons === buttons) : items;
  const service = cut ? 'repair_and_cut' : 'repair';
  const total = picked ? picked.price + SERVICE_SURCHARGE[service] : 0;

  const order = () => {
    if (!picked) return;
    addToCart(picked.slug, service, { name: picked.name, price: picked.price });
    router.push(`/${slug('winkelmand')}`);
  };

  return (
    <>
      <h2 id="stap-2" ref={step2} className={s.step2}><span className={s.num}>2</span> {t('repair.which')}</h2>
      {!picked && counts.length > 1 && (
        <div className={s.makes} role="group" aria-label={t('repair.buttonCount')}>
          {[0, ...counts].map((n) => (
            <button key={n} type="button" className={n === buttons ? s.on : undefined} aria-pressed={n === buttons} onClick={() => setButtons(n)}>
              {n ? buttonCount(n) : t('repair.all')}
            </button>
          ))}
        </div>
      )}
      {!picked && <p className={s.note}>{t('repair.compare')} <a href={whatsapp} target="_blank" rel="noopener noreferrer">{t('repair.compareLink')}</a>{t('repair.comparePost')}</p>}
      <div className={`${s.grid} ${picked ? s.one : ''}`}>
        {shown.map((i) => (
          <div key={i.slug} className={`${s.card} ${picked?.slug === i.slug ? s.picked : ''}`}>
            <button type="button" aria-pressed={picked?.slug === i.slug} onClick={() => pick(picked ? null : i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.image} alt="" width={160} height={160} loading="lazy" />
              <span className={s.name}>{i.name}</span>
              <b>{formatPrice(i.price)}</b>
              <span className={s.pick}>{t(picked ? 'repair.pickOther' : 'repair.pick')}</span>
            </button>
            <Link href={i.href} aria-label={`${t('repair.detailsOf')} ${i.name}`}>{t('repair.details')}</Link>
          </div>
        ))}
      </div>

      {picked && (
        <>
          <h2><span className={s.num}>3</span> {t('repair.cutQ')}</h2>
          <div className={s.choice} role="radiogroup" aria-label={t('repair.cutQ')}>
            <label className={cut ? undefined : s.picked}><input type="radio" name="frezen" checked={!cut} onChange={() => setCut(false)} /><b>{t('repair.cutNo')}</b><span>{t('repair.cutNoSub')}</span></label>
            <label className={cut ? s.picked : undefined}><input type="radio" name="frezen" checked={cut} onChange={() => setCut(true)} /><b>{t('repair.cutYes')}</b><span>+ {formatPrice(SERVICE_SURCHARGE.cut_only)}</span></label>
          </div>
          {cut && <p className={s.note}>{t('repair.sum.cutNote')}</p>}

          <dl className={s.sum}>
            <div><dt>{t('repair.sum.housing')}, {buttonCount(picked.buttons)}</dt><dd>{formatPrice(picked.price)}</dd></div>
            <div><dt>{t('repair.sum.repair')}</dt><dd>{formatPrice(SERVICE_SURCHARGE.repair)}</dd></div>
            {cut && <div><dt>{t('repair.sum.cut')}</dt><dd>{formatPrice(SERVICE_SURCHARGE.cut_only)}</dd></div>}
          </dl>
          <div className={s.bar}>
            <span><small>{t('repair.sum.total')}</small><b aria-live="polite">{formatPrice(total)}</b></span>
            <button type="button" onClick={order}>{t(cut ? 'repair.btnCut' : 'repair.btn')}</button>
          </div>
        </>
      )}
    </>
  );
}
