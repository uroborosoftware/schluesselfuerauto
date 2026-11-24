'use client';

import { slug, MARKET, categoryPath, categorySlug } from '@/config/market';
import { t } from '@/i18n';
import React, { useMemo, useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, usePathname } from 'next/navigation';
import styles from './CatalogFilters.module.css';
import type { FacetKey, FacetOption } from '@/lib/catalog';

/**
 * Faceted filter sidebar.
 *
 * Two rules drive the design:
 *
 *  1. Facets are contextual. Only ~240 of 2,093 products have a button count,
 *     because most of the catalogue is blades, batteries and lock parts. A
 *     "knoppen" filter on a battery listing is noise, so the server only sends
 *     facets that actually vary within the current result set.
 *
 *  2. Counts are computed excluding that facet's own selection, so picking
 *     "3 knoppen" still shows how many 2- and 4-button products exist. A
 *     facet that collapses to its own selection is a dead end.
 *
 * State lives in the URL, which makes filtered views shareable and lets the
 * server render them. Those URLs are noindex + canonical to the unfiltered
 * category — see the faceted-navigation note in the webshop blueprint.
 */

const DE = MARKET.id === 'de';

// The values stay the Dutch URL keys (saved links); only the labels follow the market.
const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'prijs-oplopend', label: DE ? 'Preis: aufsteigend' : 'Prijs: laag naar hoog' },
  { value: 'prijs-aflopend', label: DE ? 'Preis: absteigend' : 'Prijs: hoog naar laag' },
  { value: 'naam', label: 'Name A-Z' },
];

const GROUP_TITLES: Record<FacetKey, string> = DE ? {
  category: 'Kategorie',
  subcategory: 'Typ',
  make: t('shop.make'),
  manufacturer: 'Hersteller',
  condition: 'Ausführung',
  buttons: 'Anzahl Tasten',
  frequency: 'Frequenz',
  chip: 'Transponder',
  blade: 'Schlüsselbart',
  keyType: 'Schlüsselart',
  electronics: 'Elektronik enthalten',
} : {
  category: 'Categorie',
  subcategory: 'Type',
  make: t('shop.make'),
  manufacturer: 'Fabrikant',
  condition: 'Uitvoering',
  buttons: 'Aantal knoppen',
  frequency: 'Frequentie',
  chip: 'Transponder',
  blade: 'Sleutelbaard',
  keyType: 'Soort sleutel',
  electronics: 'Elektronica meegeleverd',
};

/** Long lists collapse; short ones never need to. */
const COLLAPSE_AFTER = 6;

interface Props {
  facets: Record<string, FacetOption[]>;
  /** Order the groups appear in. Vehicle first — it is the real question. */
  order?: FacetKey[];
  resultCount: number;
}

export default function CatalogFilters({
  facets,
  order = ['make', 'keyType', 'electronics', 'category', 'subcategory', 'buttons', 'frequency', 'chip', 'blade', 'condition', 'manufacturer'],
  resultCount,
}: Props) {
  const pathname = usePathname();
  const params = useSearchParams();

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  /*
   * On a phone the filter rail came first and ran for two full screens —
   * "Automerk" alone is 43 makes — so the catalogue opened on a wall of
   * checkboxes and the first product was somewhere below the fold. Every large
   * shop puts filters behind one button on mobile; below 900px this panel is
   * that drawer, and above it nothing changes.
   */
  const [drawerOpen, setDrawerOpen] = useState(false);

  const active = useMemo(() => {
    const a: Record<string, string> = {};
    for (const k of Object.keys(GROUP_TITLES)) {
      const v = params.get(k);
      if (v) a[k] = v;
    }
    return a;
  }, [params]);

  const activeCount = Object.keys(active).length;
  const currentSort = params.get('sort');
  const onlyInStock = params.get('inStock') === '1';

  /**
   * The URL this option leads to — the current query with one facet added,
   * changed or removed.
   *
   * Filters are links now, not checkboxes with an onChange. A checkbox needs
   * JavaScript to have loaded and hydrated before it does anything; a link is
   * a link the moment the HTML arrives, so the catalogue can be filtered on a
   * slow phone, on a flaky connection, and by a crawler. It also makes a
   * filtered view something you can send to someone.
   */
  const hrefFor = useCallback(
    (key: string, value: string | null) => {
      /*
       * A category choice is a different page, not a query on this one. On
       * /categorie/afstandsbedieningen a "?category=behuizingen" link used to
       * keep the path, so the slug won, the visitor still saw remotes, and the
       * crawler found a pile of URLs canonicalised to the wrong page
       * (Screaming Frog, 23 Oct 2026). It now goes to /categorie/{value}, or to
       * /catalogus when the category is cleared.
       */
      if (key === 'category' && (pathname === `/${slug('catalogus')}` || pathname.startsWith(`/${slug('categorie')}/`))) {
        const current = params.get('category') ? categorySlug(params.get('category')!) : pathname.match(/^\/[^/]+\/([^/?]+)$/)?.[1] ?? null;
        const next = new URLSearchParams(params.toString());
        next.delete('category');
        next.delete('page');
        const target = value === null || categorySlug(value) === current ? `/${slug('catalogus')}` : categoryPath(value);
        const qs = next.toString();
        return qs ? `${target}?${qs}` : target;
      }
      const next = new URLSearchParams(params.toString());
      if (value === null || next.get(key) === value) next.delete(key);
      else next.set(key, value);
      next.delete('page'); // any filter change invalidates the page cursor
      const qs = next.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [params, pathname]
  );

  // The page behind a full-screen drawer must not scroll with it.
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen]);

  // Escape closes it, as a dialog should.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const groups = order.filter((k) => facets[k]?.length);

  if (!groups.length) return null;

  return (
    <>
      {/*
        The drawer is opened by a checkbox, not by React state: a <button> does
        nothing until the page has hydrated, and on a phone that leaves the only
        way to filter 923 products dead while every link around it works. The
        state below only mirrors it, for Escape and the scroll lock.
      */}
      <input
        type="checkbox"
        id="shop-filter-toggle"
        className="shop-filter-toggle"
        checked={drawerOpen}
        onChange={(e) => setDrawerOpen(e.target.checked)}
        aria-label={DE ? 'Filter öffnen' : 'Filters openen'}
      />

      <label className="shop-filter-open" htmlFor="shop-filter-toggle">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="7" y1="12" x2="17" y2="12" />
          <line x1="10" y1="18" x2="14" y2="18" />
        </svg>
        Filters
        {activeCount > 0 && <span className="shop-filter-badge">{activeCount}</span>}
        <span className="shop-filter-open-count">{resultCount} {t('shop.products')}</span>
      </label>

      <div className="shop-toolbar-row">
        <details className="shop-sort">
          <summary>
            {t('shop.sortBy')}
            <span aria-hidden="true" className="shop-sort-caret">⌄</span>
          </summary>
          <div className="shop-sort-menu">
            {SORT_OPTIONS.map((o) => (
              <Link
                key={o.value}
                href={hrefFor('sort', o.value)}
                scroll={false}
                className={currentSort === o.value ? 'shop-sort-optOn' : 'shop-sort-opt'}
              >
                {currentSort === o.value ? '✓ ' : ''}
                {o.label}
              </Link>
            ))}
          </div>
        </details>

        <Link
          href={hrefFor('inStock', onlyInStock ? null : '1')}
          scroll={false}
          className="shop-stock-toggle"
          aria-pressed={onlyInStock}
        >
          <span className={`shop-stock-switch ${onlyInStock ? 'shop-stock-switchOn' : ''}`} aria-hidden="true" />
          {t('shop.onlyInStock')}
        </Link>
      </div>

      <label className="shop-filter-scrim" htmlFor="shop-filter-toggle" aria-hidden="true" />

    <aside className={`${styles.root} shop-filter-panel`} aria-label="Filters">
      <div className="shop-filter-bar">
        <strong>Filters</strong>
        <label className="shop-filter-close" htmlFor="shop-filter-toggle" aria-label={DE ? 'Filter schließen' : 'Filters sluiten'}>✕</label>
      </div>

      <div className={styles.head}>
        <span className={styles.count}>
          <strong>{resultCount}</strong> {resultCount === 1 ? t('shop.product') : t('shop.products')}
        </span>
        {activeCount > 0 && (
          <Link href={pathname} scroll={false} className={styles.clear}>
            Wis alles ({activeCount})
          </Link>
        )}
      </div>

      <div className={styles.sortRow}>
        <details className="shop-sort shop-sort--sidebar">
          <summary>
            {t('shop.sortBy')}
            <span aria-hidden="true" className="shop-sort-caret">⌄</span>
          </summary>
          <div className="shop-sort-menu">
            {SORT_OPTIONS.map((o) => (
              <Link
                key={o.value}
                href={hrefFor('sort', o.value)}
                scroll={false}
                className={currentSort === o.value ? 'shop-sort-optOn' : 'shop-sort-opt'}
              >
                {currentSort === o.value ? '✓ ' : ''}
                {o.label}
              </Link>
            ))}
          </div>
        </details>

        <Link
          href={hrefFor('inStock', onlyInStock ? null : '1')}
          scroll={false}
          className="shop-stock-toggle"
          aria-pressed={onlyInStock}
        >
          <span className={`shop-stock-switch ${onlyInStock ? 'shop-stock-switchOn' : ''}`} aria-hidden="true" />
          {t('shop.onlyInStock')}
        </Link>
      </div>

      {activeCount > 0 && (
        <div className={styles.chips}>
          {Object.entries(active).map(([k, v]) => {
            const opt = facets[k]?.find((o) => o.value.toLowerCase() === v.toLowerCase());
            return (
              <Link
                key={k}
                href={hrefFor(k, null)}
                scroll={false}
                className={styles.chip}
                aria-label={`${GROUP_TITLES[k as FacetKey]} filter verwijderen`}
              >
                {opt?.label ?? v}
                <span aria-hidden="true">×</span>
              </Link>
            );
          })}
        </div>
      )}

      {groups.map((key) => {
        const options = facets[key]!;
        const isOpen = !closed[key];
        const showAll = expanded[key];
        const visible = showAll ? options : options.slice(0, COLLAPSE_AFTER);

        return (
          <section key={key} className={styles.group}>
            <button
              type="button"
              className={styles.groupHead}
              aria-expanded={isOpen}
              onClick={() => setClosed((c) => ({ ...c, [key]: isOpen }))}
            >
              <span className={styles.groupTitle}>{GROUP_TITLES[key]}</span>
              <span className={`${styles.caret} ${isOpen ? styles.caretOpen : ''}`} aria-hidden="true">
                ⌃
              </span>
            </button>

            {isOpen && (
              <>
                <ul className={styles.list}>
                  {visible.map((o) => {
                    const checked = active[key]?.toLowerCase() === o.value.toLowerCase();
                    return (
                      <li key={o.value}>
                        <Link
                          href={hrefFor(key, o.value)}
                          scroll={false}
                          className={`${styles.opt} ${checked ? styles.optOn : ''}`}
                          aria-pressed={checked}
                        >
                          {/* Looks like a checkbox, behaves like a link. */}
                          <span className={styles.optBox} aria-hidden="true">
                            {checked ? '✓' : ''}
                          </span>
                          <span className={styles.optLabel}>{o.label}</span>
                          <span className={styles.optCount}>{o.count}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {options.length > COLLAPSE_AFTER && (
                  <button
                    type="button"
                    className={styles.more}
                    onClick={() => setExpanded((e) => ({ ...e, [key]: !showAll }))}
                  >
                    {showAll ? (DE ? 'Weniger anzeigen' : 'Toon minder') : DE ? `Alle ${options.length} anzeigen` : `Toon alle ${options.length}`}
                  </button>
                )}
              </>
            )}
          </section>
        );
      })}

      {/*
        No "Klantbeoordeling" group. The previous sidebar offered "5 stars (64)"
        and "4 stars & up (120)" — counts that were not backed by any review
        data. It comes back when real verified-purchase reviews exist.
      */}

      {/* The way out of the drawer, with the number it will show. */}
      <div className="shop-filter-apply">
        <label htmlFor="shop-filter-toggle">
          {t('shop.show')} {resultCount} {resultCount === 1 ? t('shop.product') : t('shop.products')}
        </label>
      </div>
    </aside>
    </>
  );
}
