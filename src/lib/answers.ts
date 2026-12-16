import type { ShopProduct } from '@/lib/shopCatalog';
import { formatPrice, FREE_SHIPPING_FROM, SHIPPING_COST } from '@/lib/money';
import { SERVICE_SURCHARGE, servicesFor } from '@/lib/services';
import { MARKET } from '@/config/market';

/*
 * A complete, plain answer for every product, built from its own data.
 *
 * Search engines and AI assistants quote the page that answers the question
 * in its first sentences. The supplier gave us "Sleutelbehuizing voor 2
 * Mazda-modellen." — true, and useless to someone asking whether it fits their
 * Mazda 6. Everything here comes from the product's fitment, specs and
 * category; nothing is promised that the data does not say.
 */

export interface ProductAnswer {
  /** Two or three sentences: what it is, what it fits, what happens next. */
  summary: string;
  faq: { q: string; a: string }[];
}

const realYear = (y: number) => y > 1950 && y < 2100;

/** "Mazda 2 (2007–2011), Mazda 6 (2007–2010) en 4 andere modellen". */
export function fitsList(fitment: ShopProduct['fitment'], max = 6): string {
  const byModel = new Map<string, { from: number; to: number }>();
  for (const f of fitment) {
    const key = `${f.make} ${f.model}`.trim();
    const cur = byModel.get(key);
    byModel.set(key, cur ? { from: Math.min(cur.from, f.from), to: Math.max(cur.to, f.to) } : { from: f.from, to: f.to });
  }
  const items = [...byModel.entries()].map(([name, y]) =>
    realYear(y.from) ? `${name} (${y.from}–${realYear(y.to) ? y.to : 'heden'})` : name
  );
  const de = MARKET.id === 'de';
  const and = de ? 'und' : 'en';
  const shown = de ? items.map((i) => i.replace('–heden)', '–heute)')) : items;
  if (shown.length <= max) return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} ${and} ${shown.at(-1)}` : shown[0] ?? '';
  return `${shown.slice(0, max).join(', ')} ${and} ${shown.length - max} ${de ? 'weitere Modelle' : 'andere modellen'}`;
}

/*
 * The German answers. Same facts as the Dutch ones, two things different:
 * no technician (MARKET.unavailableServices) and no licence-plate check —
 * the German customer compares with their own key, or sends a photo.
 */
function productAnswerDe(p: ShopProduct, batteryTitle?: string | null): ProductAnswer {
  const buttons = spec(p, 'Aantal knoppen');
  const blade = p.blade ?? spec(p, 'Sleutelbaard') ?? spec(p, 'Sleutelrohling');
  const freq = p.frequency;
  const chip = p.chip;
  const fits = p.fitment.length ? fitsList(p.fitment) : p.makes.join(', ');
  const tasten = buttons ? ` mit ${buttons} ${buttons === '1' ? 'Taste' : 'Tasten'}` : '';
  const forCar = fits ? ` für ${fits}` : '';
  const services = servicesFor(p.category);

  let what: string;
  let programming: string | null;
  switch (p.category) {
    case 'behuizingen':
      what = `Leeres Schlüsselgehäuse${tasten}${forCar}${blade ? `, mit ungefrästem Bart (${blade})` : ''}.`;
      programming = 'Sie setzen Platine, Batterie und Transponder aus Ihrem alten Schlüssel um. Weil Sie Ihre eigene Elektronik behalten, muss das Fahrzeug den Schlüssel nicht neu anlernen.';
      break;
    case 'afstandsbedieningen':
      if (spec(p, 'Transponder') === 'niet meegeleverd') {
        what = `Funkschlüssel${tasten}${forCar}${freq ? `, ${freq}` : ''}, ohne Transponderchip.`;
        programming = 'In diesem Schlüssel steckt kein Transponderchip. Ohne Chip startet das Fahrzeug nicht: Setzen Sie den Chip aus Ihrem alten Schlüssel um oder lassen Sie einen neuen anlernen. Der Funkschlüssel selbst muss ebenfalls gefräst und angelernt werden.';
        break;
      }
      what = `Kompletter Funkschlüssel${tasten}${forCar}${freq ? `, ${freq}` : ''}${chip ? `, Transponder ${chip}` : ''}.`;
      programming = 'Ein neuer Funkschlüssel muss gefräst und mit einem Diagnosegerät am Fahrzeug angelernt werden. Ohne Anlernen öffnet und startet er das Fahrzeug nicht.';
      break;
    case 'smart-keys':
      what = `Smart Key (Keyless)${tasten}${forCar}${freq ? `, ${freq}` : ''}${chip ? `, Transponder ${chip}` : ''}.`;
      programming = 'Ein Smart Key muss mit einem Diagnosegerät am Fahrzeug angelernt werden. Der Notschlüssel darin wird nach Ihrem Schlüsselcode gefräst.';
      break;
    case 'transpondersleutels':
      what = `Schlüssel mit Transponder${chip ? ` (${chip})` : ''}${forCar}${blade ? `, Bart ${blade}` : ''}.`;
      programming = 'Der Schlüssel wird gefräst und der Transponder an die Wegfahrsperre des Fahrzeugs angelernt. Erst danach startet das Fahrzeug.';
      break;
    case 'sleutels-zonder-chip':
    case 'motorsleutels':
      what = `Schlüssel ohne Chip${forCar}${blade ? `, Bart ${blade}` : ''}.`;
      programming = 'Dieser Schlüssel muss nicht programmiert werden: Nach dem Fräsen nach Ihrem Schlüsselcode funktioniert er sofort. Nur für Fahrzeuge ohne Wegfahrsperre.';
      break;
    case 'noodsleutels':
      what = `Notschlüssel (Einsteckschlüssel)${forCar}${blade ? `, Bart ${blade}` : ''}.`;
      programming = 'Ein Notschlüssel öffnet die Tür, wenn die Batterie Ihres Smart Keys leer ist. Er startet das Fahrzeug nicht und muss nicht angelernt, aber gefräst werden.';
      break;
    case 'printplaten':
      what = `Einzelne Platine (Elektronik)${tasten}${forCar}${freq ? `, ${freq}` : ''}.`;
      programming = 'Eine neue Platine muss am Fahrzeug angelernt werden. Sie passt in das zugehörige Gehäuse.';
      break;
    case 'sleutelbaarden':
      what = `Ungefräster Schlüsselbart${blade ? ` ${blade}` : ''}${forCar}, für einen Klappschlüssel.`;
      programming = 'Der Bart wird nach Ihrem Schlüsselcode gefräst und in Ihren Klappschlüssel eingesetzt. Programmieren ist nicht nötig.';
      break;
    case 'batterijen':
      what = `${p.titleNl}.`;
      programming = 'Nehmen Sie immer denselben Typ wie die alte Batterie; er ist darauf aufgedruckt. Nach dem Wechsel muss der Schlüssel bei den meisten Fahrzeugen nicht neu angelernt werden.';
      break;
    default:
      what = `${p.titleNl}.`;
      programming = null;
  }

  const summary = [what, programming].filter(Boolean).join(' ');
  const price = p.price != null ? formatPrice(p.price) : null;
  const shipping = p.price != null && p.price >= FREE_SHIPPING_FROM ? 'versandkostenfrei' : `zzgl. ${formatPrice(SHIPPING_COST)} Versand (versandkostenfrei ab ${formatPrice(FREE_SHIPPING_FROM)})`;

  const faq: ProductAnswer['faq'] = [];
  const firstCar = p.fitment[0] ? `${p.fitment[0].make} ${p.fitment[0].model}`.trim() : p.makes[0];
  if (fits) {
    faq.push({
      q: `Passt das zu meinem ${firstCar ?? 'Auto'}?`,
      a: `Laut Herstellerangaben passt dieser Artikel zu: ${fitsList(p.fitment, 30) || fits}.${buttons ? ` Prüfen Sie auch die Anzahl der Tasten (${buttons})` : ''}${blade ? `${buttons ? ' und' : ' Prüfen Sie auch'} den Schlüsselbart (${blade})` : ''}${buttons || blade ? '.' : ''} Unsicher? Senden Sie uns ein Foto Ihres Schlüssels per WhatsApp.`,
    });
  }
  if (programming) faq.push({ q: 'Muss der Schlüssel programmiert oder angelernt werden?', a: programming });
  if (services.includes('cut_only')) {
    faq.push({
      q: 'Können Sie den Schlüssel fräsen?',
      a: `Ja. Wählen Sie bei der Bestellung „Fräsen nach Schlüsselcode" (${formatPrice(SERVICE_SURCHARGE.cut_only)}). Sie nennen uns Ihren Schlüsselcode (Schlüsselkarte oder Vertragshändler) und die FIN Ihres Fahrzeugs; wir fräsen den Bart nach diesem Code. Aus dem Kennzeichen oder der FIN allein können wir den Code nicht ableiten.`,
    });
  }
  if (services.includes('send_in')) {
    faq.push({
      q: 'Können Sie die Elektronik aus meinem alten Schlüssel übertragen?',
      a: `Ja. Wählen Sie „Elektronik übertragen" (${formatPrice(SERVICE_SURCHARGE.send_in)}). Sie senden uns Ihren alten Schlüssel, wir setzen Platine und Transponder um und schicken ihn zurück.`,
    });
  }
  if (services.includes('repair')) {
    faq.push({
      q: 'Können Sie meinen defekten Schlüssel reparieren?',
      a: `Ja. Wählen Sie „Reparieren und übertragen" (${formatPrice(SERVICE_SURCHARGE.repair)}). Sie senden uns Ihren alten Schlüssel, wir setzen Platine und Transponder in das neue Gehäuse um und reparieren lose oder defekte Tasten. Reagiert der Schlüssel gar nicht oder liegt ein Wasserschaden vor? Dann senden Sie uns bitte zuerst ein Foto per WhatsApp.`,
    });
  }
  if (batteryTitle) faq.push({ q: 'Welche Batterie ist eingebaut?', a: `${batteryTitle.replace(/, 10 Stück$/, '')}. Sie können sie zu diesem Schlüssel mitbestellen${/, 10 Stück$/.test(batteryTitle) ? ', einzeln oder als 10er-Packung' : ''}.` });
  if (freq) faq.push({ q: 'Auf welcher Frequenz funkt dieser Schlüssel?', a: `${freq}. Die Frequenz muss zu Ihrem Fahrzeug passen; die Ihres jetzigen Schlüssels steht oft auf der Platine.` });
  if (price) {
    faq.push({
      q: 'Was kostet es und wann ist es da?',
      a: `${price} inkl. MwSt., ${shipping}. ${p.inStock ? 'Auf Lager, Lieferzeit 3–5 Werktage' : 'Derzeit nicht auf Lager'}. Sie haben 14 Tage Widerrufsrecht; ausgenommen sind Schlüssel, die nach Ihren Vorgaben gefräst oder angelernt wurden (§ 312g Abs. 2 Nr. 1 BGB).`,
    });
  }
  return { summary, faq };
}

const spec = (p: ShopProduct, label: string) => p.specs.find(([l]) => l === label)?.[1];

export function productAnswer(p: ShopProduct, batteryTitle?: string | null): ProductAnswer {
  if (MARKET.id === 'de') return productAnswerDe(p, batteryTitle);
  const buttons = spec(p, 'Aantal knoppen');
  const blade = p.blade ?? spec(p, 'Sleutelbaard') ?? spec(p, 'Sleutelrohling');
  const freq = p.frequency;
  const chip = p.chip;
  const fits = p.fitment.length ? fitsList(p.fitment) : p.makes.join(', ');
  const knoppen = buttons ? ` met ${buttons} ${buttons === '1' ? 'knop' : 'knoppen'}` : '';
  const forCar = fits ? ` voor ${fits}` : '';
  const services = servicesFor(p.category);

  let what: string;
  let programming: string | null;
  switch (p.category) {
    case 'behuizingen':
      what = `Lege sleutelbehuizing${knoppen}${forCar}${blade ? `, met ongefreesde baard (${blade})` : ''}.`;
      programming = 'U zet de printplaat, de batterij en de transponder van uw oude sleutel over. Omdat u uw eigen elektronica houdt, hoeft de auto de sleutel niet opnieuw te leren.';
      break;
    case 'afstandsbedieningen':
      if (spec(p, 'Transponder') === 'niet meegeleverd') {
        what = `Afstandsbediening${knoppen}${forCar}${freq ? `, ${freq}` : ''}, zonder transponderchip.`;
        programming = 'Er zit geen transponderchip in deze sleutel. Zonder chip start de auto niet: zet de chip uit uw oude sleutel over of laat een nieuwe aanleren. De afstandsbediening zelf moet ook worden gefreesd en ingeleerd.';
        break;
      }
      what = `Complete afstandsbediening${knoppen}${forCar}${freq ? `, ${freq}` : ''}${chip ? `, transponder ${chip}` : ''}.`;
      programming = 'Een nieuwe afstandsbediening moet worden gefreesd en met diagnoseapparatuur aan de auto worden ingeleerd. Zonder inleren opent en start hij de auto niet.';
      break;
    case 'smart-keys':
      what = `Smart key (keyless)${knoppen}${forCar}${freq ? `, ${freq}` : ''}${chip ? `, transponder ${chip}` : ''}.`;
      programming = 'Een smart key moet met diagnoseapparatuur aan de auto worden ingeleerd. De noodsleutel erin wordt op uw sleutelcode gefreesd.';
      break;
    case 'transpondersleutels':
      what = `Sleutel met transponder${chip ? ` (${chip})` : ''}${forCar}${blade ? `, baard ${blade}` : ''}.`;
      programming = 'De sleutel wordt gefreesd en de transponder wordt aan de startonderbreker van de auto geleerd. Pas daarna start de auto.';
      break;
    case 'sleutels-zonder-chip':
    case 'motorsleutels':
      what = `Sleutel zonder chip${forCar}${blade ? `, baard ${blade}` : ''}.`;
      programming = 'Deze sleutel hoeft niet geprogrammeerd te worden: na het frezen op uw sleutelcode werkt hij direct. Alleen geschikt voor voertuigen zonder startonderbreker.';
      break;
    case 'noodsleutels':
      what = `Noodsleutel (insteeksleutel)${forCar}${blade ? `, baard ${blade}` : ''}.`;
      programming = 'Een noodsleutel opent het portier als de batterij van uw smart key leeg is. Hij start de auto niet en hoeft niet ingeleerd te worden; wel gefreesd.';
      break;
    case 'printplaten':
      what = `Losse printplaat (elektronica)${knoppen}${forCar}${freq ? `, ${freq}` : ''}.`;
      programming = 'Een nieuwe printplaat moet aan de auto worden ingeleerd. Past in de bijbehorende behuizing.';
      break;
    case 'sleutelbaarden':
      what = `Ongefreesde sleutelbaard${blade ? ` ${blade}` : ''}${forCar}, voor een klapsleutel.`;
      programming = 'De baard wordt op uw sleutelcode gefreesd en in uw klapsleutel gezet. Programmeren is niet nodig.';
      break;
    case 'batterijen':
      what = `${p.titleNl}.`;
      programming = 'Neem altijd hetzelfde type als de oude batterij; het staat erop gedrukt. Na het vervangen hoeft de sleutel bij de meeste auto\'s niet opnieuw ingeleerd te worden.';
      break;
    default:
      what = `${p.titleNl}.`;
      programming = null;
  }

  const summary = [what, programming].filter(Boolean).join(' ');
  const price = p.price != null ? formatPrice(p.price) : null;
  const shipping = p.price != null && p.price >= FREE_SHIPPING_FROM ? 'gratis verzending' : `verzending ${formatPrice(SHIPPING_COST)} (gratis vanaf ${formatPrice(FREE_SHIPPING_FROM)})`;

  const faq: ProductAnswer['faq'] = [];
  const firstCar = p.fitment[0] ? `${p.fitment[0].make} ${p.fitment[0].model}`.trim() : p.makes[0];
  if (fits) {
    faq.push({
      q: `Past dit op mijn ${firstCar ?? 'auto'}?`,
      a: `Volgens de gegevens van de fabrikant past dit artikel op: ${fitsList(p.fitment, 30) || fits}.${buttons ? ` Controleer ook het aantal knoppen (${buttons})` : ''}${blade ? `${buttons ? ' en' : ' Controleer ook'} de sleutelbaard (${blade})` : ''}${buttons || blade ? '.' : ''} Twijfelt u? Zoek op kenteken of stuur een foto van uw sleutel via WhatsApp.`,
    });
  }
  if (programming) faq.push({ q: 'Moet ik de sleutel laten programmeren of inleren?', a: programming });
  if (services.includes('cut_only')) {
    faq.push({
      q: 'Kunnen jullie de sleutel frezen?',
      a: `Ja. Kies bij het bestellen "Frezen op sleutelcode" (${formatPrice(SERVICE_SURCHARGE.cut_only)}). U geeft uw sleutelcode op (security card of dealer) en uw kenteken; wij frezen de baard op die code. Uit een kenteken alleen is de code niet te halen.`,
    });
  }
  if (services.includes('send_in')) {
    faq.push({
      q: 'Kunnen jullie de elektronica van mijn oude sleutel overzetten?',
      a: `Ja. Kies "Elektronica overzetten" (${formatPrice(SERVICE_SURCHARGE.send_in)}). U stuurt uw oude sleutel op, wij zetten printplaat en transponder over en sturen hem terug.`,
    });
  }
  if (services.includes('repair')) {
    faq.push({
      q: 'Kunnen jullie mijn kapotte sleutel repareren?',
      a: `Ja. Kies "Repareren en overzetten" (${formatPrice(SERVICE_SURCHARGE.repair)}). U stuurt uw oude sleutel op, wij zetten printplaat en transponder over in de nieuwe behuizing en repareren losse of kapotte knoppen. Reageert de sleutel helemaal niet of is er waterschade? Stuur ons dan eerst een foto via WhatsApp.`,
    });
  }
  if (services.includes('mobile_tech')) {
    faq.push({
      q: 'Kan een monteur het bij mij thuis doen?',
      a: `Ja. Met "Monteur aan huis" (${formatPrice(SERVICE_SURCHARGE.mobile_tech)}) komt een monteur langs om de sleutel te frezen en in te leren.`,
    });
  }
  if (batteryTitle) faq.push({ q: 'Welke batterij zit erin?', a: `${batteryTitle.replace(/, 10 stuks$/, '')}. U kunt er 1 of 10 bij deze sleutel meebestellen.` });
  if (freq) faq.push({ q: 'Op welke frequentie werkt deze sleutel?', a: `${freq}. De frequentie moet overeenkomen met die van uw auto; die van uw huidige sleutel staat vaak op de printplaat.` });
  if (price) {
    faq.push({
      q: 'Wat kost het en wanneer heb ik het?',
      a: `${price} inclusief btw, ${shipping}. ${p.inStock ? 'Op voorraad, levertijd 3–5 werkdagen' : 'Op dit moment niet op voorraad'}. U heeft 14 dagen bedenktijd, zolang het artikel ongebruikt is (niet ingeleerd, gefreesd of geopend).`,
    });
  }
  return { summary, faq };
}
