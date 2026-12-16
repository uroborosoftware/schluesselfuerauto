import { SITE_CONFIG, WHATSAPP_URL } from '@/config/site.config';
import { MARKET } from '@/config/market';
import { t } from '@/i18n';
import { SHIPPING_COST, FREE_SHIPPING_FROM, formatPrice } from '@/lib/money';
import { PAYMENT_METHODS } from '@/lib/payments';
import { SECOND_KEY_PERCENT, SERVICE_SURCHARGE, SERVICE_LABEL, SERVICE_NEEDS, servicesFor, type ServiceOption } from '@/lib/services';
import { CHAT_PAGES, CHAT_PHONE } from './shared';

/*
 * Facts the chat agent may state. Every value comes from a constant in this
 * repo (market.ts, money.ts, services.ts, payments.ts) or from text that is
 * already published on the German shop (verzending-en-retour, shopFaq, advies,
 * legal). Nothing here is "from memory". What the German pages do not say is
 * deliberately marked as unknown: the agent hands that over to a person.
 *
 * There is no on-site work in Germany: mobile_tech is in
 * MARKET.unavailableServices, so servicesFor() never offers it and no text
 * below promises it.
 */

export const NO_ONSITE = 'Einen Monteur oder Einsatz vor Ort bieten wir in Deutschland nicht an.';

export const LEARNING = 'Das Anlernen an die Wegfahrsperre muss am Fahrzeug erfolgen und ist nicht Teil einer Postsendung. Eine Werkstatt oder ein Schlüsseldienst mit Diagnosegerät kann das übernehmen.';

/**
 * What each category of article is, what it is not, and what still has to be
 * done to it. `note` is the very sentence the product page shows (same i18n
 * keys as CATEGORY_NOTE in ProductBuyBox.tsx). `mustCut` / `mustProgram` are
 * true only when that note says so, and null when the page does not say: the
 * agent then says "ask us".
 */
export interface CategoryInfo {
  note: string;
  includes: string[];
  notIncluded: string[];
  mustCut: boolean | null;
  mustProgram: boolean | null;
}

export const CATEGORY_INFO: Record<string, CategoryInfo> = {
  behuizingen: {
    note: t('buy.note.shell'),
    includes: ['Schlüsselgehäuse (die Hülle)'],
    notIncluded: ['Elektronik', 'Transponder', 'Batterie'],
    mustCut: null,
    mustProgram: null,
  },
  printplaten: {
    note: t('buy.note.pcb'),
    includes: ['Platine (PCB)'],
    notIncluded: ['Gehäuse', 'Schlüsselbart'],
    mustCut: null,
    mustProgram: true,
  },
  sleutelbaarden: {
    note: t('buy.note.blade'),
    includes: ['ungefräster Schlüsselbart'],
    notIncluded: ['Elektronik', 'Gehäuse'],
    mustCut: true,
    mustProgram: null,
  },
  transponders: {
    note: t('buy.note.transponder'),
    includes: ['einzelner Transponder-Chip'],
    notIncluded: ['Gehäuse', 'Fernbedienung'],
    mustCut: null,
    mustProgram: true,
  },
  noodsleutels: {
    note: t('buy.note.emergency'),
    includes: ['Notschlüssel'],
    notIncluded: ['Elektronik (startet das Auto nicht)'],
    mustCut: null,
    mustProgram: null,
  },
  afstandsbedieningen: {
    note: t('buy.note.remote'),
    includes: ['Gehäuse', 'Elektronik', 'Transponder'],
    notIncluded: ['gefräster Schlüsselbart', 'Anlernen an Ihr Fahrzeug'],
    mustCut: true,
    mustProgram: true,
  },
  'smart-keys': {
    note: t('buy.note.smart'),
    includes: ['Elektronik', 'Transponder'],
    notIncluded: ['Anlernen an Ihr Fahrzeug'],
    mustCut: null,
    mustProgram: true,
  },
  'universal-remotes': {
    note: t('buy.note.universal'),
    includes: ['Universalschlüssel'],
    notIncluded: ['Einstellung auf Ihr Fahrzeug (Programmiergerät nötig)'],
    mustCut: null,
    mustProgram: true,
  },
};

export interface AddOn {
  option: ServiceOption;
  label: string;
  priceEur: number;
  price: string;
  per: 'Schlüssel';
  /** The checkout asks for the vehicle's FIN. */
  needsFin: boolean;
  /** The customer posts the old key to the Netherlands, at their own cost. */
  needsOldKey: boolean;
  /** We only cut to the key code; a plate or FIN is not one. */
  needsKeyCode: boolean;
}

/** The services a category can be bought with, with their prices. Product-only is not an add-on. */
export function addOnsFor(category: string | null | undefined): AddOn[] {
  return servicesFor(category)
    .filter((o) => o !== 'product_only')
    .map((o) => ({
      option: o,
      label: SERVICE_LABEL[o],
      priceEur: SERVICE_SURCHARGE[o],
      price: formatPrice(SERVICE_SURCHARGE[o]),
      per: 'Schlüssel' as const,
      needsFin: SERVICE_NEEDS[o].kenteken,
      needsOldKey: SERVICE_NEEDS[o].oldKey,
      needsKeyCode: SERVICE_NEEDS[o].cut,
    }));
}

export const SHOP_FACT_TOPICS = [
  'shipping', 'order_status', 'returns', 'payment', 'cutting', 'transfer_service', 'repair', 'programming', 'lost_keys', 'warranty', 'documents', 'company',
] as const;
export type ShopFactTopic = (typeof SHOP_FACT_TOPICS)[number];

/** Exactly what the checkout offers (MARKET.paymentMethods). */
export const PAYMENT_METHOD_NAMES = PAYMENT_METHODS.map((m) => m.label);

export const DELIVERY_DAYS_TEXT = '3 bis 5 Werktage';

const POSTAGE = 'Das Porto für die Einsendung des alten Schlüssels in die Niederlande trägt der Kunde selbst.';
const SEND_ADDRESS = 'Der Schlüssel geht an unsere Anschrift in den Niederlanden; die Versandadresse kommt nach der Bestellung per E-Mail. Erst bestellen, dann einsenden, mit Bestellnummer und einer Kopie des Fahrzeugscheins. Eine Anschrift in Deutschland gibt es nicht.';
const KEY_CODE = 'Wir fräsen nur nach Schlüsselcode. Er steht auf der Schlüsselkarte (Security Card) oder ist beim Vertragshändler zu erfragen. Aus Kennzeichen, FIN oder Foto können wir ihn nicht ableiten; ohne Code können wir nicht fräsen.';

export function shopFacts(topic?: ShopFactTopic) {
  const all = {
    shipping: {
      country: `Versand nur innerhalb Deutschlands (${MARKET.areaServed.name}), versendet wird aus den Niederlanden. Andere Länder, auch Österreich und die Schweiz: zurzeit nicht.`,
      costEur: SHIPPING_COST,
      cost: `${formatPrice(SHIPPING_COST)} pro Bestellung`,
      freeFromEur: FREE_SHIPPING_FROM,
      freeFrom: formatPrice(FREE_SHIPPING_FROM),
      delivery: DELIVERY_DAYS_TEXT,
      stockNote: 'Ist ein Artikel beim Lieferanten nicht vorrätig, melden wir uns noch am selben Werktag.',
      tracking: `Sobald das Paket unterwegs ist, kommt eine E-Mail mit der Sendungsverfolgung. Niemals selbst einen Link oder eine Sendungsnummer nennen. Bestellstand: ${CHAT_PAGES.track}.`,
      pickup: 'Es gibt kein Ladengeschäft und keine Abholstelle.',
    },
    order_status: {
      page: CHAT_PAGES.track,
      how: 'Auf der Seite „Bestellung verfolgen“ mit Bestellnummer und Postleitzahl, oder über den persönlichen Link in der Bestellbestätigung. Dort liegt nach Zahlungseingang auch die Rechnung als PDF.',
      chat: 'Der Chat kann keine Bestellungen einsehen. Bei einem Problem mit der Bestellung: Übergabe an einen Kollegen.',
    },
    returns: {
      days: 14,
      rule: '14 Tage Widerrufsrecht nach Erhalt, ohne Angabe von Gründen. Auspacken, Ansehen und mit dem alten Schlüssel Vergleichen ist erlaubt.',
      noRefund:
        'Ein angelernter (oder versuchsweise angelernter), gefräster, geöffneter oder mit Elektronik bestückter Schlüssel darf zurück, der Wertverlust entspricht aber dem vollen Preis: keine Erstattung. Was wir auf Wunsch des Kunden fräsen oder umsetzen, ist eine Anfertigung nach Kundenspezifikation: kein Widerrufsrecht.',
      how: `Über die Seite „Vertrag widerrufen“ (${CHAT_PAGES.withdraw}), per E-Mail an ${SITE_CONFIG.email} oder telefonisch, mit Bestellnummer.`,
      costs: 'Die Rücksendung geht in die Niederlande, die Kosten der Rücksendung trägt der Kunde. Wir erstatten innerhalb von 14 Tagen nach der Meldung, einschließlich der Standard-Versandkosten der Bestellung; wir dürfen warten, bis die Ware da ist oder der Versand nachgewiesen ist.',
      business: 'Unternehmen haben kein gesetzliches Widerrufsrecht.',
      complaint: 'Beschwerde oder Frage: Wir antworten innerhalb von zwei Werktagen.',
      saySoBeforeSelling: 'Das nennen, bevor der Kunde Fräsen, Übertragen oder Reparatur wählt.',
    },
    payment: {
      methods: PAYMENT_METHOD_NAMES,
      onlyThese: 'Nur diese Zahlungsarten. Alles andere (zum Beispiel Kauf auf Rechnung oder Ratenzahlung) nicht zusagen.',
      bankTransfer: 'Bei Überweisung versenden wir, sobald der Betrag eingegangen ist.',
      provider: 'Mollie',
      company: 'Bestellung als Unternehmen: an der Kasse „Ich bestelle als Unternehmen“ wählen, Firmenname angeben, USt-IdNr. und eigene Referenz sind möglich. Die Rechnung wird auf den Firmennamen ausgestellt.',
      vat: 'Alle Preise im Shop verstehen sich inklusive Mehrwertsteuer. Keinen Steuersatz nennen; er steht auf der Rechnung.',
      discount: `Zwei gleiche Autoschlüssel mit demselben Service: ${SECOND_KEY_PERCENT} % Rabatt auf den Artikelpreis des zweiten Schlüssels (Funkschlüssel, Smart Keys, Transponderschlüssel), im Warenkorb automatisch abgezogen. Keinen anderen Rabatt nennen.`,
      chat: 'Niemals Kartendaten, IBAN oder PIN im Chat. Bezahlt wird nur an der Kasse im Shop.',
    },
    cutting: {
      label: SERVICE_LABEL.cut_only,
      priceEur: SERVICE_SURCHARGE.cut_only,
      price: formatPrice(SERVICE_SURCHARGE.cut_only),
      per: 'Schlüssel',
      keyCode: KEY_CODE,
      checkout: 'An der Kasse fragen wir nach Schlüsselcode und FIN, nicht im Chat.',
      warning: `Ein gefräster Bart allein ergibt noch keinen fahrbereiten Schlüssel. ${LEARNING}`,
    },
    transfer_service: {
      label: SERVICE_LABEL.send_in,
      priceEur: SERVICE_SURCHARGE.send_in,
      price: formatPrice(SERVICE_SURCHARGE.send_in),
      per: 'Schlüssel',
      how: 'Der Kunde sendet seinen alten Schlüssel ein; wir setzen Platine und Transponder in das neue Gehäuse. Haben sie noch funktioniert, muss nichts neu angelernt werden.',
      address: SEND_ADDRESS,
      postage: POSTAGE,
      returnTime: 'Rückversand innerhalb von zwei Werktagen nach Eingang.',
      withCutting: `Zusammen mit Fräsen nach Schlüsselcode: ${formatPrice(SERVICE_SURCHARGE.cut_and_send)}.`,
      afterwards: 'Ein Schlüssel, in den wir Elektronik übertragen haben, ist vom Widerruf ausgenommen.',
    },
    repair: {
      label: SERVICE_LABEL.repair,
      page: CHAT_PAGES.repair,
      priceEur: SERVICE_SURCHARGE.repair,
      price: `${formatPrice(SERVICE_SURCHARGE.repair)} zusätzlich zum neuen Gehäuse, Übertragen der Elektronik inbegriffen`,
      withCutting: `Mit Fräsen nach Schlüsselcode: ${formatPrice(SERVICE_SURCHARGE.repair_and_cut)}.`,
      scope: 'Gerissenes oder gebrochenes Gehäuse, lose oder defekte Tasten, Klappschlüssel, der nicht mehr richtig ausklappt. Das Auto bleibt zu Hause.',
      photoFirst: 'Reagiert der Schlüssel auch mit neuer Batterie nicht, oder liegt ein Wasserschaden vor: zuerst ein Foto per WhatsApp.',
      address: SEND_ADDRESS,
      postage: POSTAGE,
      returnTime: 'Rückversand innerhalb von zwei Werktagen nach Eingang.',
    },
    programming: {
      how: LEARNING,
      onSite: NO_ONSITE,
    },
    lost_keys: {
      withSpare: 'Ist noch ein funktionierender Schlüssel da, ist es der einfache Fall: Ein zusätzlicher Schlüssel wird gefräst und am Fahrzeug angelernt.',
      allLost: `Auch ohne alten Schlüssel kann ein neuer gemacht werden. ${KEY_CODE} Danach muss der Schlüssel am Fahrzeug angelernt werden.`,
      shop: 'Im Shop gibt es den Schlüssel und das Fräsen nach Schlüsselcode per Post.',
      learning: LEARNING,
      onSite: NO_ONSITE,
      oldKey: 'Beim Anlernen können alte Schlüssel aus der Wegfahrsperre gelöscht werden. Wurde der Schlüssel gestohlen: Anzeige bei der Polizei und die Versicherung informieren.',
      price: 'Einen Gesamtpreis inklusive Anlernen können wir nicht nennen. Einzelpreise nur aus find_parts und product_details.',
    },
    warranty: {
      months: 12,
      scope: 'Garantie auf die Elektronik (Schlüssel, Platine, Transponder) bei einem Produktmangel: kostenloser Ersatz. Sie kommt zur gesetzlichen Gewährleistung von zwei Jahren ab Lieferung hinzu und schränkt sie nicht ein.',
      excluded: 'Nicht von der Garantie erfasst: Batterien, Schäden durch Sturz oder Feuchtigkeit, von Dritten falsch programmierte Schlüssel und gefräste Bärte, deren Maß der Kunde angegeben hat.',
      parts: 'Unsere Teile sind Aftermarket: qualitativ gleichwertig, aber keine Originalteile des Vertragshändlers und ohne Markenemblem.',
    },
    documents: {
      rule: 'Ohne Eigentumsnachweis (Zulassungsbescheinigung Teil I, Fahrzeugschein) fräsen oder programmieren wir nicht. An der Kasse fragen wir bei Fräsen, Übertragen und Reparatur nach der FIN.',
      notAKeyCode: 'Der Fahrzeugschein ist kein Schlüsselcode.',
      note: 'Ob der Kunde der Halter ist, kann der Chat nicht prüfen: Bei Zweifeln oder einem fremden Auto an einen Kollegen übergeben.',
    },
    company: {
      name: SITE_CONFIG.name,
      operator: `${SITE_CONFIG.fullName}, Niederlande, KvK ${SITE_CONFIG.kvk}`,
      phone: CHAT_PHONE,
      email: SITE_CONFIG.email,
      whatsapp: WHATSAPP_URL,
      hours: t('nav.reachable'),
      address: `${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}, Niederlande`,
      addressNote: 'Postanschrift und Rücksendeadresse, kein Ladengeschäft und keine Abholstelle. Keine Niederlassung in Deutschland.',
      onSite: NO_ONSITE,
      vatNumber: 'Nicht nennen; steht im Impressum.',
    },
  };
  return topic ? { topic, data: all[topic] } : { topic: 'all', data: all };
}

export const HANDOVER_REASONS = ['onsite_job', 'lost_keys', 'order_problem', 'complaint', 'unknown_topic', 'human_requested', 'emergency'] as const;
export type HandoverReason = (typeof HANDOVER_REASONS)[number];

export function handover(reason: HandoverReason) {
  return {
    reason,
    whatsapp: WHATSAPP_URL,
    phone: CHAT_PHONE,
    phoneTel: SITE_CONFIG.phoneTel,
    hours: t('nav.reachable'),
    say: reason === 'emergency'
      ? `Bei Gefahr sofort die 112 anrufen. ${NO_ONSITE}`
      : `Ein Kollege hilft Ihnen gern weiter, per WhatsApp oder Telefon ${CHAT_PHONE}.`,
    rule: 'Zu diesem Thema keinen Preis, keine Zeit und keine Zusage nennen.',
  };
}
