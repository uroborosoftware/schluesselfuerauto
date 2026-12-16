'use client';

import { useSyncExternalStore } from 'react';
import { readCart, CART_EVENT, type CartLine } from './cart';

/*
 * The basket as React state. One copy for the basket page, the checkout and
 * the side panel: each had its own, refreshed only while it was on screen, so
 * something added in between could be missing when it came back.
 *
 * The server snapshot has to be the same array every call. A fresh `[]` makes
 * React think the store changed on every render, which on a phone shows up as
 * a page that never settles.
 */
const EMPTY: CartLine[] = [];
let cache: CartLine[] = EMPTY;

function subscribe(cb: () => void) {
  const update = () => { cache = readCart(); cb(); };
  update();
  window.addEventListener(CART_EVENT, update);
  return () => window.removeEventListener(CART_EVENT, update);
}

export const useCart = (): CartLine[] => useSyncExternalStore(subscribe, () => cache, () => EMPTY);
