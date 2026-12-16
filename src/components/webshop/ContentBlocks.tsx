import type { ReactNode } from 'react';
import Link from 'next/link';
import { t } from '@/i18n';
import type { Block } from '@/content/advies';
import s from '@/app/advies/Advies.module.css';

export type PriceRow = { label: string; from: string };

/** **bold** and [text](href) in our own content files; everything else is plain text. */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    // Link adds the /webshop base to shop paths; pages of the main site are absolute.
    if (link) return link[2].startsWith('/') ? <Link key={i} href={link[2]}>{link[1]}</Link> : <a key={i} href={link[2]}>{link[1]}</a>;
    return part;
  });
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** The written blocks of an advice article or a model page. */
export default function ContentBlocks({ blocks, prices = [] }: { blocks: Block[]; prices?: PriceRow[] }) {
  return blocks.map((b, i) => {
    if (b.type === 'p') return <p key={i}>{rich(b.text)}</p>;
    if (b.type === 'list') return <ul key={i}>{b.items.map((t) => <li key={t}>{rich(t)}</li>)}</ul>;
    if (b.type === 'tip') return <p key={i} className={s.tip}><strong>{t('adv.tip')} </strong>{rich(b.text)}</p>;
    if (b.type === 'table') return <Table key={i} head={b.head} rows={b.rows} />;
    if (b.type === 'prices') {
      return (
        <Table key={i} head={[t('adv.priceKind'), t('adv.priceIncl')]}
               rows={prices.map((r) => [r.label, r.from])} />
      );
    }
    return (
      <ol key={i} className={s.steps}>
        {b.items.map((st, j) => <li key={j}>{st.title && <b>{st.title}</b>}{rich(st.text)}</li>)}
      </ol>
    );
  });
}
