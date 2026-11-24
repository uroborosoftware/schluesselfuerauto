import { MARKET, slug } from '@/config/market';
import { withBase } from '@/lib/base';
import Link from 'next/link';
import { WHATSAPP_URL } from '@/config/site.config';

const de = MARKET.id === 'de';

export default function NotFound() {
  return (
    <div className="shop-status-page">
      <h1>{de ? 'Diese Seite gibt es nicht (mehr)' : 'Deze pagina bestaat niet (meer)'}</h1>
      <p>{de ? 'Der Artikel ist vielleicht aus dem Sortiment genommen. Suchen Sie nach Artikelnummer oder Automarke, oder fragen Sie uns.' : 'Het artikel is misschien uit het assortiment. Zoek op artikelcode of automerk, of vraag het ons.'}</p>
      <form action={withBase(`/${slug('zoeken')}`)} className="shop-status-search">
        <input name="q" type="search" placeholder={de ? 'Artikelnummer, Marke oder Beschreibung' : 'Artikelcode, merk of omschrijving'} aria-label={de ? 'Suchen' : 'Zoeken'} />
        <button type="submit">{de ? 'Suchen' : 'Zoeken'}</button>
      </form>
      <p>
        <Link href={`/${slug('catalogus')}`}>{de ? 'Alle Produkte' : 'Alle producten'}</Link> · <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{de ? 'Schreiben Sie uns per WhatsApp' : 'WhatsApp ons'}</a>
      </p>
    </div>
  );
}
