import Link from 'next/link';
import { getShopProducts } from '@/lib/shopCatalog';
import { t } from '@/i18n';
import { makeCategoryPath, makePages, type MakeCategory } from '@/lib/makeCategory';
import s from './MakeTiles.module.css';

/** "Kies uw merk" above a range: one tile per make, with that make's own key on it. */
export default async function MakeTiles({ category }: { category: MakeCategory }) {
  const makes = makePages(await getShopProducts(), category);
  return (
    <section className={s.box} aria-label={t('make.choose')}>
      <h2>{t('make.choose')}</h2>
      <ul>
        {makes.map((m) => (
          <li key={m.makeSlug}>
            <Link href={makeCategoryPath(m.makeSlug, category)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.photo && <img src={m.photo} alt="" width={52} height={52} loading="lazy" />}
              <b>{m.make}</b> <span>{m.products.length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
