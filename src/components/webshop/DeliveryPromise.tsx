'use client';

import { useEffect, useState } from 'react';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';

/*
 * Day and month names come from the platform rather than a hand-written list:
 * the same code then reads "woensdag 12 november" in Dutch and
 * "Mittwoch, 12. November" in German without a second table to keep in step.
 */
const LONG = new Intl.DateTimeFormat(MARKET.inLanguage, { weekday: 'long', day: 'numeric', month: 'long' });
const SHORT = new Intl.DateTimeFormat(MARKET.inLanguage, { weekday: 'long', day: 'numeric' });

/** Add n working days, skipping weekends. Dutch public holidays are not modelled. */
function addWorkingDays(from: Date, n: number) {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return d;
}

const fmt = (d: Date) => LONG.format(d);

/**
 * The delivery promise, as a date.
 *
 * The shop already promised "levertijd 3-5 werkdagen" — this says the same
 * thing as two dates the customer can plan around. It invents no new
 * commitment: the range is exactly the one already stated, counted from today
 * because the order has not shipped yet.
 *
 * Why it earns a component: vague or slow delivery is the second-largest
 * documented reason carts are abandoned, and roughly half of e-commerce sites
 * show no date at all. "Woensdag 12 november" is something a customer can plan
 * around; "3 tot 5 werkdagen" is arithmetic they have to do themselves while
 * standing next to a car that will not start.
 *
 * Client-side on purpose: a server-rendered date would be cached and could show
 * yesterday's promise. Until it mounts it renders the original sentence, so
 * there is no layout shift and nothing blank.
 */
/** `oldKey`: the customer posts the old key first, so no date can be counted from today. */
export default function DeliveryPromise({ inStock, oldKey = false }: { inStock: boolean; oldKey?: boolean }) {
  const [range, setRange] = useState<string | null>(null);

  useEffect(() => {
    if (!inStock) return;
    const now = new Date();
    const from = addWorkingDays(now, 3);
    const to = addWorkingDays(now, 5);
    setRange(
      from.getMonth() === to.getMonth()
        ? `${SHORT.format(from)} ${t('title.and')} ${fmt(to)}`
        : `${fmt(from)} ${t('title.and')} ${fmt(to)}`
    );
  }, [inStock]);

  if (!inStock) return <>{t('shop.soldOut')}</>;
  if (oldKey) return <>{t('del.inStock')} · {t('del.oldKey')}</>;
  if (!range) return <>{t('del.inStock')} · {t('home.delivery')}</>;
  return <>{t('del.inStock')} · {t('del.between')} {range}</>;
}
