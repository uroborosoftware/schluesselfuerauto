/**
 * German statutory page text: Impressum, Widerrufsbelehrung, AGB,
 * Datenschutzerklärung and the cookie table.
 *
 * NOT translations of the Dutch pages — different law. The Dutch pages stay
 * exactly as they are; these are the German build's own text.
 *
 * Three things here are load-bearing and must not be "tidied":
 *
 * 1. WIDERRUF_* is the statutory template (Anlage 1 zu Art. 246a § 1 Abs. 2
 *    Satz 2 EGBGB) in its official wording. Paraphrasing it loses the
 *    Gesetzlichkeitsfiktion: a deviating Belehrung does not start the 14-day
 *    clock properly and § 356 Abs. 3 BGB stretches the window to twelve months
 *    and fourteen days. Edit only to re-sync with the Gesetz, never for style.
 *    The parts that are ours — the exclusion for cut/learned keys, and the
 *    plain statement that returns travel to the Netherlands — sit OUTSIDE the
 *    template, in WIDERRUF_NOTES.
 *
 * 2. No VAT rate is named anywhere. Prices are gross (PAngV is satisfied by a
 *    gross price), but the rate actually charged is the Dutch one while
 *    CarKey24 is under the EU €10,000 distance-selling threshold — see
 *    DE_VAT_RATE in src/config/market.ts. Printing "19 % MwSt." would state a
 *    rate the invoice does not carry.
 *
 * 3. Payment methods come from MARKET.paymentMethods, never a hardcoded list,
 *    so the AGB cannot drift from what Mollie actually offers a German buyer.
 *
 * No text here mentions a Monteur vor Ort: that service is not sold in
 * Germany (MARKET.unavailableServices).
 */

import { MARKET } from '@/config/market';
import { SITE_CONFIG, isBtwConfigured } from '@/config/site.config';
import { SHIPPING_COST, FREE_SHIPPING_FROM, formatPrice } from '@/lib/money';
import { SERVICE_SURCHARGE } from '@/lib/services';
import { CHAT_RETENTION_DAYS } from '@/lib/chat/shared';

/** One heading plus its paragraphs. Every German legal page renders this shape. */
export type LegalSection = { h: string; p: string[] };

/** Shown at the foot of each page. Bump when the text below changes. */
export const LEGAL_UPDATED_DE = 'Stand: Dezember 2026';

const ADDRESS_DE = `${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}, Niederlande`;

/**
 * The seller block, repeated verbatim wherever the law wants the trader
 * identified: Impressum, Widerrufsbelehrung, Muster-Widerrufsformular and the
 * Datenschutzerklärung all have to name the same entity at the same address.
 */
export const SELLER_DE = [
  SITE_CONFIG.fullName,
  ADDRESS_DE,
  `Telefon: ${SITE_CONFIG.phoneTel}`,
  `E-Mail: ${SITE_CONFIG.email}`,
].join('\n');

/** Inline form of the same block, for running text inside the statutory template. */
const SELLER_INLINE_DE = `${SITE_CONFIG.fullName}, ${ADDRESS_DE}, Telefon: ${SITE_CONFIG.phoneTel}, E-Mail: ${SITE_CONFIG.email}`;

const NO_GERMAN_BRANCH_DE =
  `${SITE_CONFIG.fullName} ist ein niederländisches Unternehmen und unterhält keine Niederlassung in Deutschland. ` +
  'Wir versenden aus den Niederlanden, und Rücksendungen gehen ebenfalls an die oben genannte Anschrift in den Niederlanden.';

// ---------------------------------------------------------------------------
// Impressum (§ 5 DDG)
// ---------------------------------------------------------------------------

/*
 * The USt-IdNr. is the Dutch btw number the owner gave (SITE_CONFIG.btw). It is
 * printed only through isBtwConfigured(): a placeholder on an Impressum would
 * be someone else's number.
 */
/** The natural person who represents CarKey24, as confirmed by the owner (Nov 2026). */
const REPRESENTATIVE_DE = 'Berkan Acarol';

export const IMPRESSUM_DE: LegalSection[] = [
  {
    h: 'Angaben gemäß § 5 DDG',
    // A Dutch eenmanszaak is a sole proprietorship: the owner, not a representative, is named.
    p: [SELLER_DE, `Inhaber: ${REPRESENTATIVE_DE} (Einzelunternehmen nach niederländischem Recht, eenmanszaak)`],
  },
  {
    h: 'Registereintrag',
    p: [
      'Eingetragen im Handelsregister der Niederlande (Kamer van Koophandel).',
      `KvK-Nummer: ${SITE_CONFIG.kvk}`,
      ...(isBtwConfigured() ? [`Umsatzsteuer-Identifikationsnummer (USt-IdNr.): ${SITE_CONFIG.btw}`] : []),
    ],
  },
  {
    h: 'Kein Sitz in Deutschland',
    p: [NO_GERMAN_BRANCH_DE],
  },
  {
    h: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
    p: [`${REPRESENTATIVE_DE}, ${ADDRESS_DE}`],
  },
  {
    h: 'Verbraucherstreitbeilegung',
    p: [
      'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen (§ 36 VSBG).',
      `Beschwerden richten Sie bitte direkt an ${SITE_CONFIG.email}; wir antworten innerhalb von zwei Werktagen.`,
    ],
  },
  {
    h: 'Haftung für Inhalte und Links',
    p: [
      'Die Inhalte dieser Seiten wurden mit Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte können wir jedoch keine Gewähr übernehmen.',
      'Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter verantwortlich.',
    ],
  },
];

// ---------------------------------------------------------------------------
// Widerrufsbelehrung — statutory template, official wording
// ---------------------------------------------------------------------------

/**
 * Anlage 1 zu Artikel 246a § 1 Absatz 2 Satz 2 EGBGB, verbatim.
 *
 * Gestaltungshinweise applied: the single-delivery variant of the Fristbeginn
 * (one parcel per order), and the clause making the consumer bear the direct
 * cost of return. Nothing else is changed. Do not rewrite these strings.
 */
export const WIDERRUF_DE: LegalSection[] = [
  {
    h: 'Widerrufsrecht',
    p: [
      'Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.',
      'Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw. hat.',
      `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${SELLER_INLINE_DE}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.`,
      'Sie können Ihren Widerruf auch über die Schaltfläche „Vertrag widerrufen“ auf unserer Website erklären (https://schluesselfuerauto.de/vertrag-widerrufen); wir bestätigen Ihnen den Eingang unverzüglich per E-Mail.',
      'Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.',
    ],
  },
  {
    h: 'Folgen des Widerrufs',
    p: [
      'Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.',
      'Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem, welches der frühere Zeitpunkt ist.',
      'Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von vierzehn Tagen absenden.',
      'Sie tragen die unmittelbaren Kosten der Rücksendung der Waren.',
      'Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht notwendigen Umgang mit ihnen zurückzuführen ist.',
    ],
  },
];

/** Muster-Widerrufsformular, Anlage 2 zu Artikel 246a § 1 Absatz 2 Satz 1 Nummer 1 EGBGB. */
export const WIDERRUF_FORMULAR_DE = {
  h: 'Muster-Widerrufsformular',
  intro:
    '(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)',
  lines: [
    `An ${SITE_CONFIG.fullName}, ${ADDRESS_DE}, E-Mail: ${SITE_CONFIG.email}:`,
    'Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)',
    'Bestellt am (*)/erhalten am (*)',
    'Name des/der Verbraucher(s)',
    'Anschrift des/der Verbraucher(s)',
    'Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)',
    'Datum',
  ],
  footnote: '(*) Unzutreffendes streichen.',
};

/**
 * Our own notes around the template — never inside it.
 *
 * The return address is called out on its own because a German buyer who only
 * discovers at the returns step that the parcel goes abroad has been misled by
 * omission, and because the direct return costs above are their costs.
 */
export const WIDERRUF_NOTES_DE: LegalSection[] = [
  {
    h: 'Rücksendung geht in die Niederlande',
    p: [
      NO_GERMAN_BRANCH_DE,
      `Rücksendeanschrift: ${SITE_CONFIG.fullName}, ${ADDRESS_DE}. Das Porto für eine Rücksendung aus Deutschland in die Niederlande liegt über dem Inlandsporto und trägt nach der Belehrung oben der Käufer. Melden Sie den Widerruf bitte vorher kurz per E-Mail an ${SITE_CONFIG.email}, damit wir die Sendung zuordnen können.`,
    ],
  },
  {
    h: 'Ausnahme: angefertigte Schlüssel',
    p: [
      'Das Widerrufsrecht besteht nicht bei Verträgen zur Lieferung von Waren, die nicht vorgefertigt sind und für deren Herstellung eine individuelle Auswahl oder Bestimmung durch den Verbraucher maßgeblich ist oder die eindeutig auf die persönlichen Bedürfnisse des Verbrauchers zugeschnitten sind (§ 312g Abs. 2 Nr. 1 BGB).',
      'Darunter fällt jeder Schlüssel, den wir auf Ihren Schlüsselcode fräsen oder auf Ihren Auftrag hin an Ihr Fahrzeug anlernen, sowie ein Gehäuse, in das wir Ihre Elektronik umgesetzt haben.',
      'Ein unbearbeiteter, originalverpackter Schlüssel ist davon nicht betroffen: dafür gilt die Widerrufsbelehrung oben uneingeschränkt. Bei einem Schlüssel, der angelernt (oder dies versucht), gefräst oder geöffnet wurde, entspricht der Wertverlust dem vollen Kaufpreis, weil er nicht mehr verkäuflich ist.',
    ],
  },
  {
    h: 'Geschäftskunden',
    p: [
      'Das Widerrufsrecht ist ein Verbraucherrecht. Bestellen Sie als Unternehmer im Rahmen Ihrer gewerblichen oder selbständigen beruflichen Tätigkeit, besteht kein Widerrufsrecht.',
    ],
  },
];

// ---------------------------------------------------------------------------
// AGB
// ---------------------------------------------------------------------------

const PAYMENT_LABELS_DE = MARKET.paymentMethods.map((m) => m.label).join(', ');

export const AGB_DE: LegalSection[] = [
  {
    h: '1. Wer wir sind',
    p: [
      SELLER_DE,
      `KvK-Nummer: ${SITE_CONFIG.kvk}`,
      ...(isBtwConfigured() ? [`USt-IdNr.: ${SITE_CONFIG.btw}`] : []),
      NO_GERMAN_BRANCH_DE,
    ],
  },
  {
    h: '2. Geltungsbereich',
    p: [
      'Diese Bedingungen gelten für jede Bestellung in diesem Webshop. Abweichende Bedingungen des Käufers werden nicht Vertragsbestandteil, es sei denn, wir stimmen ihnen schriftlich zu.',
    ],
  },
  {
    h: '3. Vertragsschluss',
    p: [
      'Die Darstellung der Artikel im Shop ist kein bindendes Angebot, sondern eine Aufforderung zur Bestellung. Mit dem Absenden der Bestellung geben Sie ein verbindliches Angebot ab. Der Vertrag kommt zustande, sobald wir Ihre Bestellung per E-Mail bestätigen.',
      'Bestellen Sie als Unternehmen, geben Sie an der Kasse Ihren Firmennamen und, falls vorhanden, Ihre USt-IdNr. und eine eigene Referenz an. Die Rechnung stellen wir dann auf den Firmennamen aus.',
      'Wir dürfen eine Bestellung ablehnen oder stornieren, wenn ein Artikel nicht mehr lieferbar ist oder ein Preis durch einen offensichtlichen Fehler falsch auf der Website stand. Bereits gezahlte Beträge erstatten wir in diesem Fall innerhalb von 14 Tagen vollständig.',
    ],
  },
  {
    h: '4. Preise und Versandkosten',
    p: [
      'Alle Preise sind Endpreise in Euro und verstehen sich inklusive Mehrwertsteuer. Der jeweils berechnete Steuersatz richtet sich nach den europäischen Fernverkaufsregeln und ist auf Ihrer Rechnung ausgewiesen.',
      `Der Versand kostet ${formatPrice(SHIPPING_COST)}. Ab einem Bestellwert von ${formatPrice(FREE_SHIPPING_FROM)} liefern wir versandkostenfrei.`,
      `Zusatzleistungen wie das Fräsen nach Schlüsselcode (${formatPrice(SERVICE_SURCHARGE.cut_only)}), das Übertragen der Elektronik (${formatPrice(SERVICE_SURCHARGE.send_in)}) oder die Reparatur eines Schlüssels mit neuem Gehäuse (${formatPrice(SERVICE_SURCHARGE.repair)}, Übertragen inbegriffen) wählen Sie beim Artikel selbst aus; der Preis gilt je Schlüssel. Das Porto für die Einsendung Ihres Schlüssels an unsere Anschrift in den Niederlanden tragen Sie.`,
      'Der Betrag, den Sie im letzten Schritt der Bestellung sehen, ist der Gesamtbetrag, der abgebucht wird. Weitere Kosten kommen nicht hinzu.',
    ],
  },
  {
    h: '5. Zahlung',
    p: [
      `Sie können wie folgt bezahlen: ${PAYMENT_LABELS_DE}. Die Zahlung wird über unseren Zahlungsdienstleister Mollie B.V. (Niederlande) abgewickelt.`,
      'Bei Zahlung per Überweisung versenden wir, sobald der Betrag bei uns eingegangen ist.',
    ],
  },
  {
    h: '6. Lieferung',
    p: [
      'Wir versenden aus den Niederlanden und liefern innerhalb von 3 bis 5 Werktagen, in jedem Fall innerhalb von 30 Tagen. Gelingt uns das nicht, können Sie vom Vertrag kostenfrei zurücktreten.',
      'Den Stand Ihrer Bestellung und, nach Zahlungseingang, Ihre Rechnung als PDF können Sie über den persönlichen Link in Ihrer Bestellbestätigung oder mit Bestellnummer und Postleitzahl auf der Seite „Bestellung verfolgen“ abrufen.',
      'Bis zur Übergabe an Sie oder an eine von Ihnen benannte Person tragen wir das Risiko für Beschädigung und Verlust der Ware.',
    ],
  },
  {
    h: '7. Widerrufsrecht',
    p: [
      'Verbraucher haben ein vierzehntägiges Widerrufsrecht. Die vollständige Widerrufsbelehrung einschließlich des Muster-Widerrufsformulars, der Rücksendeanschrift in den Niederlanden und der Ausnahme für angefertigte Schlüssel finden Sie auf der Seite „Widerrufsbelehrung".',
    ],
  },
  {
    h: '8. Mängelhaftung und Garantie',
    p: [
      'Es gilt die gesetzliche Mängelhaftung. Zusätzlich geben wir auf die Elektronik eine Garantie von 12 Monaten. Diese Garantie steht neben Ihren gesetzlichen Rechten und schränkt sie nicht ein.',
      'Ein neuer Schlüssel muss gefräst und am Fahrzeug angelernt werden. Ein Schlüssel, der nicht angelernt wurde, ist deshalb kein Mangel.',
    ],
  },
  {
    h: '9. Eigentumsvorbehalt',
    p: ['Die Ware bleibt bis zur vollständigen Bezahlung unser Eigentum.'],
  },
  {
    h: '10. Haftung',
    p: [
      'Für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit sowie bei Vorsatz und grober Fahrlässigkeit haften wir unbeschränkt. Im Übrigen ist unsere Haftung auf den Wert der betreffenden Bestellung begrenzt, soweit das Gesetz nichts anderes zwingend vorschreibt.',
      'Beim Anlernen eines Schlüssels wird mit der Bordelektronik des Fahrzeugs gearbeitet. Für Mängel, die dort bereits vorhanden waren, und für Folgeschäden aus einer Störung ohne Zusammenhang mit unserer Leistung haften wir nicht.',
    ],
  },
  {
    h: '11. Anwendbares Recht und Beschwerden',
    p: [
      `Beschwerden richten Sie bitte an ${SITE_CONFIG.email}. Wir antworten innerhalb von zwei Werktagen.`,
      'Es gilt niederländisches Recht unter Ausschluss des UN-Kaufrechts. Zwingende Verbraucherschutzvorschriften des Staates, in dem Sie als Verbraucher Ihren gewöhnlichen Aufenthalt haben, bleiben davon unberührt.',
      'Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
    ],
  },
];

// ---------------------------------------------------------------------------
// Datenschutzerklärung (DSGVO)
// ---------------------------------------------------------------------------

export const DATENSCHUTZ_DE: LegalSection[] = [
  {
    h: '1. Verantwortlicher',
    p: [
      'Verantwortlich für die Verarbeitung personenbezogener Daten auf dieser Website im Sinne von Art. 4 Nr. 7 DSGVO ist:',
      SELLER_DE,
      `KvK-Nummer: ${SITE_CONFIG.kvk}`,
      `Für Fragen zum Datenschutz erreichen Sie uns unter ${SITE_CONFIG.email}. Einen Datenschutzbeauftragten haben wir nicht bestellt; dazu sind wir nach Art. 37 DSGVO nicht verpflichtet.`,
    ],
  },
  {
    h: '2. Welche Daten wir verarbeiten',
    p: [
      'Bestellung und Lieferung: Name, Liefer- und Rechnungsanschrift, E-Mail-Adresse, Telefonnummer, Bestell- und Zahlungsdaten.',
      'Fahrzeugdaten: Marke, Modell, Baujahr und — sofern Sie sie angeben — Schlüsselcode oder Fahrgestellnummer, damit wir den passenden Schlüssel bestimmen können.',
      'Bestellung als Unternehmen: zusätzlich Firmenname sowie, sofern Sie sie angeben, USt-IdNr. und Ihre eigene Referenz. Diese Angaben erscheinen auf der Rechnung.',
      'Kontaktaufnahme: Inhalt Ihrer Nachricht samt der Fotos, die Sie uns schicken, und Ihrer Kontaktdaten.',
      'Website-Nutzung: IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser- und Gerätetyp. Besondere Kategorien personenbezogener Daten nach Art. 9 DSGVO verarbeiten wir nicht.',
    ],
  },
  {
    h: '3. Rechtsgrundlagen',
    p: [
      'Art. 6 Abs. 1 lit. b DSGVO für alles, was zur Abwicklung Ihrer Bestellung oder zur Beantwortung Ihrer Anfrage nötig ist.',
      'Art. 6 Abs. 1 lit. c DSGVO für gesetzliche Aufbewahrungspflichten, insbesondere steuer- und handelsrechtliche.',
      'Art. 6 Abs. 1 lit. f DSGVO für den sicheren und stabilen Betrieb der Website sowie für die Abwehr von Missbrauch und Betrug.',
      'Art. 6 Abs. 1 lit. a DSGVO für alles, wofür Sie im Cookie-Banner eingewilligt haben — Statistik und Marketing. Ihre Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen.',
    ],
  },
  {
    h: '4. Empfänger und Auftragsverarbeiter',
    p: [
      'Wir geben Daten nur an die Stellen weiter, die zur Ausführung Ihrer Bestellung nötig sind, jeweils auf Grundlage eines Auftragsverarbeitungsvertrags nach Art. 28 DSGVO:',
      'Mollie B.V. (Niederlande) wickelt die Zahlung ab. Ihre Zahlungsdaten geben Sie direkt bei Mollie beziehungsweise bei Ihrem Zahlungsdienst ein; vollständige Karten- oder Kontodaten erreichen uns nicht.',
      'Supabase (Datenbank und Datei-Speicher) speichert Bestellungen, Rechnungen, Kundendaten und hochgeladene Fotos.',
      'Cloudflare, Inc. hostet die Website und verarbeitet dabei Server-Logdaten (IP-Adresse, Zeitpunkt, aufgerufene Seite).',
      'Resend versendet unsere E-Mails (Bestell- und Service-E-Mails sowie, mit Ihrer Einwilligung, Werbung) und meldet uns, ob sie zugestellt werden konnten.',
      'Upstash, Inc. verarbeitet kurzzeitig Ihre IP-Adresse, um missbräuchlich viele Bestellversuche und Abfragen des Bestellstatus zu begrenzen. Damit an eine E-Mail-Adresse nicht beliebig viele Bestätigungs-E-Mails gehen, zählen wir dort außerdem bis zu 24 Stunden unter einem Hashwert der Adresse mit.',
      'Slack Technologies benachrichtigt unser Team intern über neue Bestellungen (Bestellnummer, Name, E-Mail-Adresse, Telefonnummer und Artikel).',
      'Das beauftragte Transportunternehmen erhält Name und Lieferanschrift, um das Paket zuzustellen.',
      'Einzelne dieser Dienstleister können Daten außerhalb der EU verarbeiten. Das geschieht dann auf Grundlage eines Angemessenheitsbeschlusses der Europäischen Kommission oder der EU-Standardvertragsklauseln. Wir verkaufen Ihre Daten nicht.',
    ],
  },
  {
    h: '5. Cookies, Statistik und Werbung',
    p: [
      'Ohne Ihre Einwilligung setzen wir nur technisch notwendige Cookies, einschließlich des Cookies, das Ihre Cookie-Entscheidung speichert.',
      'Erst nach Ihrer Einwilligung laden wir den Google Tag Manager. Er lädt je nach Ihrer Auswahl Google Analytics 4 (Statistik) sowie Google Ads und Google DoubleClick (Messung und Ausspielung von Werbung). Anbieter ist die Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Dabei können Daten an die Google LLC in den USA übermittelt werden; Google ist nach dem EU-US Data Privacy Framework zertifiziert (Angemessenheitsbeschluss der Europäischen Kommission vom 10. Juli 2023).',
      'Schriftarten werden von unserem eigenen Server geladen; dabei werden keine Daten an Google Fonts übermittelt.',
      'Welche Cookies das im Einzelnen sind und wie lange sie gespeichert bleiben, steht in der Cookie-Richtlinie. Dort und über „Cookie-Einstellungen" am Seitenende können Sie Ihre Einwilligung jederzeit ändern oder widerrufen; der Widerruf ist so einfach wie die Erteilung.',
    ],
  },
  {
    h: '6. Produktbewertungen',
    p: [
      'Wenn Sie eine Bewertung abgeben, verarbeiten wir den Bewertungstext, die Sternezahl, gegebenenfalls Ihren Titel und Ihre Fotos sowie den Namen, den Sie im Formular eingeben. Dieser Name wird zusammen mit Ihrer Bewertung auf der Produktseite veröffentlicht; Sie können ein Pseudonym oder Ihren Vornamen verwenden. Ihre E-Mail-Adresse und gegebenenfalls Ihre Bestellnummer veröffentlichen wir nicht.',
      'Zweck der Veröffentlichung ist, anderen Kunden Erfahrungen mit dem Produkt zu zeigen; Rechtsgrundlage ist Ihre Einwilligung, die Sie durch das Absenden des Formulars erteilen (Art. 6 Abs. 1 lit. a DSGVO). E-Mail-Adresse und Bestellnummer verwenden wir nur, um die Bewertung einem tatsächlichen Kauf zuzuordnen („Verifizierter Kauf") und Missbrauch zu verhindern (Art. 6 Abs. 1 lit. f DSGVO).',
      `Sie können Ihre Bewertung jederzeit mit einer E-Mail an ${SITE_CONFIG.email} wieder löschen lassen.`,
    ],
  },
  {
    h: '7. Kontakt über WhatsApp',
    p: [
      'Auf unserer Website gibt es Links zu WhatsApp. Erst wenn Sie darauf klicken, öffnet sich WhatsApp; vorher werden keine Daten an WhatsApp übertragen. WhatsApp wird von der Meta Platforms Ireland Limited, Merrion Road, Dublin 4, Irland, betrieben und kann Daten, auch Ihre Telefonnummer und Ihre Nachricht, nach eigenen Datenschutzbestimmungen verarbeiten, unter Umständen auch in den USA. Wir haben darauf keinen Einfluss.',
      'Wir nutzen Ihre Nachricht, Ihre Telefonnummer und die Fotos, die Sie uns schicken, nur, um Ihre Anfrage zu beantworten und Ihnen den passenden Schlüssel zu nennen (Art. 6 Abs. 1 lit. b DSGVO bzw. lit. f DSGVO, wenn noch kein Vertrag besteht). Wenn Sie WhatsApp nicht nutzen möchten, erreichen Sie uns per Telefon oder E-Mail.',
    ],
  },
  {
    h: '8. Bestellstatus und Rechnung',
    p: [
      'In der Bestellbestätigung erhalten Sie einen persönlichen Link zu Ihrer Bestellung. Die Seite zeigt Ihren Namen, Ihre Lieferanschrift, die bestellten Artikel, den Bearbeitungsstand und, nach Zahlungseingang, Ihre Rechnung als PDF. Ein Kundenkonto ist dafür nicht nötig: Wer den Link kennt, kann die Seite öffnen. Geben Sie ihn deshalb nicht an Unbefugte weiter.',
      'Auf der Seite „Bestellung verfolgen“ finden Sie Ihre Bestellung auch mit Bestellnummer und Postleitzahl. Diese Eingaben verwenden wir nur, um die Bestellung zu finden. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.',
    ],
  },
  // What src/lib/marketing does. Change one, check the other. "8a" keeps the numbers other sections refer to.
  {
    h: '8a. Werbung per E-Mail und Rabattcode',
    p: [
      'Werbung per E-Mail senden wir nur mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 7 Abs. 2 UWG). Sie können sie an zwei Stellen geben: wenn Sie einen Rabattcode anfordern und, freiwillig, über ein Kästchen an der Kasse, das nicht vorausgewählt ist. Eine Bestellung hängt nicht davon ab. Den Rabattcode erhalten Sie als Gegenleistung für Ihre Einwilligung.',
      'Double-Opt-in: Nach Ihrer Anforderung senden wir Ihnen eine Bestätigungs-E-Mail. Erst wenn Sie auf der darin verlinkten Seite die Schaltfläche drücken, ist Ihre Einwilligung wirksam. Ohne Bestätigung senden wir keine Werbung. Nicht bestätigte Anforderungen eines Rabattcodes und nicht bestätigte Angaben von der Kasse löschen wir nach 14 Tagen mit dem nächsten Löschlauf; die Bestellung selbst bleibt davon unberührt.',
      'Wir senden Ihnen den Rabattcode, eine Erinnerung an einen nicht eingelösten Code, eine Erinnerung an eine nicht abgeschlossene Bestellung, Tipps zum Anlernen und zum Gehäusewechsel, zu Ersatzschlüssel und Schlüsselbatterie sowie eine Bitte um Bewertung. Abgesehen von der E-Mail mit dem angeforderten Code ist das höchstens eine Werbe-E-Mail in 14 Tagen. Dafür verwenden wir Ihre E-Mail-Adresse und, bei einer Bestellung, Ihren Namen, die Artikel und den Stand der Bestellung und der Zahlung.',
      'Um Ihre Einwilligung nachweisen zu können (Art. 7 Abs. 1 DSGVO), speichern wir die Fassung des Einwilligungstextes sowie Zeitpunkt und IP-Adresse der Anforderung und der Bestätigung. Außerdem speichern wir, welche Werbe-E-Mail wir wann an welche Adresse gesendet haben und ob sie zugestellt, verzögert, unzustellbar oder als Spam gemeldet wurde. Ob Sie eine E-Mail öffnen oder auf einen Link darin klicken, speichern wir dabei nicht. Die Links zu unserem Shop enthalten nur einen Hinweis auf die Art der E-Mail (Kampagnenkennung); Google Analytics wertet ihn auf unserer Website nur aus, wenn Sie dort im Cookie-Banner eingewilligt haben.',
      `Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen: über den Abmeldelink in jeder Werbe-E-Mail oder formlos per E-Mail an ${SITE_CONFIG.email}. Ihr Rabattcode bleibt gültig.`,
      'Nach einem Widerruf, einer dauerhaften Unzustellbarkeit oder einer Spam-Meldung nehmen wir Ihre Adresse in eine Sperrliste auf, damit Sie keine Werbung mehr erhalten (Art. 6 Abs. 1 lit. f DSGVO). Dort bleibt sie gespeichert, solange wir Werbung per E-Mail versenden. Den Nachweis der Einwilligung und die Versanddaten löschen oder anonymisieren wir spätestens zwei Jahre nach Ihrer Bestellung, Ihrer letzten Einwilligung beziehungsweise dem Versand (Art. 6 Abs. 1 lit. f DSGVO).',
      'Wenn Sie einen Rabattcode anfordern, merkt sich Ihr Browser die eingegebene E-Mail-Adresse im lokalen Speicher, damit sie an der Kasse bereits eingetragen ist. Sie bleibt dort, bis Sie die Websitedaten in Ihrem Browser löschen.',
    ],
  },
  {
    h: '9. Speicherdauer',
    p: [
      'Rechnungs- und Buchhaltungsdaten bewahren wir sieben Jahre auf, solange die gesetzliche Aufbewahrungspflicht läuft.',
      'Übrige Kundendaten löschen oder anonymisieren wir spätestens zwei Jahre nach dem letzten Kontakt.',
      'Verlangen Sie die Löschung Ihrer Daten, anonymisieren wir Ihre Angaben in unseren Bestellungen und Anfragen; nur die Rechnungsdaten bewahren wir noch bis zum Ablauf der gesetzlichen Frist von sieben Jahren auf.',
      'Server-Logdaten werden kurzfristig gelöscht. Daten, die auf Ihrer Einwilligung beruhen, löschen wir, sobald Sie diese widerrufen. Für Werbung per E-Mail gelten die in Abschnitt 8a genannten Ausnahmen.',
    ],
  },
  {
    h: '10. Ihre Rechte',
    p: [
      'Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen, die auf unserem berechtigten Interesse beruhen (Art. 21).',
      `Eine formlose E-Mail an ${SITE_CONFIG.email} genügt.`,
      'Außerdem können Sie sich bei einer Aufsichtsbehörde beschweren. Weil wir in den Niederlanden niedergelassen sind, ist das die Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl); Sie können sich aber auch an die Aufsichtsbehörde Ihres Wohnorts in Deutschland wenden.',
    ],
  },
  {
    h: '11. Sicherheit',
    p: [
      'Die Website wird ausschließlich über eine verschlüsselte Verbindung (TLS) ausgeliefert. Der Zugriff auf Bestell- und Kundendaten ist auf die Personen beschränkt, die ihn für ihre Arbeit brauchen.',
    ],
  },
  // Only when the chat button is switched on at build time (ChatButton.tsx renders nothing without the id).
  ...(process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID
    ? [
        {
          h: '12. Chat-Assistent',
          p: [
            'Auf unserer Website können Sie über die Schaltfläche „Chat" einen textbasierten Chat-Assistenten nutzen. Erst wenn Sie darauf klicken, laden wir das Chat-Widget von unpkg.com und stellen die Verbindung zu ElevenLabs, Inc., USA, her; vorher werden keine Daten übertragen. Dabei werden Ihre IP-Adresse, technische Verbindungsdaten und alles, was Sie in den Chat schreiben, an diese Anbieter übermittelt und dort verarbeitet, auch in den USA.',
            'Der Assistent ist ein KI-System; Antworten können Fehler enthalten. Bitte geben Sie im Chat keine sensiblen Daten ein. Rechtsgrundlage ist Ihre Einwilligung durch das Öffnen des Chats (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Sie können den Chat jederzeit schließen; alternativ erreichen Sie uns per Telefon, WhatsApp oder E-Mail.',
          ],
        },
      ]
    : []),
];

/**
 * The shop's own chat assistant (src/lib/chat). Describes what that code does:
 * the number and name from the call-back form never go to the model
 * (api/chat/contact), card numbers and IBANs are removed before a conversation
 * is stored (lib/chat/store.ts), and delete_old_chats() keeps the term.
 */
const CHAT_DE: LegalSection = {
  h: '12. Chat-Assistent (KI)',
  p: [
    'Auf unserer Website können Sie mit einem Chat-Assistenten schreiben. Er ist ein KI-System, kein Mensch; Antworten können Fehler enthalten. Daten verarbeiten wir erst, wenn Sie eine Nachricht absenden.',
    'Ihre Nachrichten und der bisherige Gesprächsverlauf werden zusammen mit Produkt- und Shopinformationen an unseren Auftragsverarbeiter Anthropic, PBC, USA, übermittelt, dessen Sprachmodell die Antwort erzeugt. Dabei werden Daten in den USA verarbeitet. Ihre IP-Adresse geben wir nicht an Anthropic weiter.',
    'Zweck ist, Ihre Frage zu beantworten und das passende Teil für Ihr Fahrzeug zu finden. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, soweit es um eine Bestellung oder deren Anbahnung geht, im Übrigen Art. 6 Abs. 1 lit. f DSGVO (unser Interesse, Kundenfragen schnell zu beantworten und die Antworten zu prüfen).',
    `Das Gespräch speichern wir mit der Seite, auf der Sie geschrieben haben, dem genannten Fahrzeug und den gezeigten Produkten bei Supabase und löschen es nach ${CHAT_RETENTION_DAYS} Tagen. Damit das Gespräch beim Seitenwechsel erhalten bleibt, liegt es, ebenso wie das im Anfrageformular gewählte Fahrzeug und Anliegen, außerdem im Sitzungsspeicher Ihres Browsers, bis Sie den Tab schließen. Ihre IP-Adresse speichern wir nicht zum Gespräch; Upstash verarbeitet sie kurzzeitig, um die Zahl der Nachrichten zu begrenzen.`,
    'Bitte geben Sie im Chat keine Zahlungsdaten ein; bezahlt wird nur an der Kasse. Erkannte Kartennummern und IBAN entfernen wir vor dem Speichern.',
    'Fordern Sie im Chat einen Rückruf an, geht Ihre Angabe aus dem Formular (Telefonnummer und, sofern angegeben, Name und Postleitzahl) mit Fahrzeug und Anliegen an unser Team, nicht an Anthropic. Wir behandeln sie wie jede andere Anfrage (Abschnitt 9); die Telefonnummer steht bis zur Löschung auch beim gespeicherten Gespräch.',
    'Sie müssen den Chat nicht nutzen: Sie erreichen uns auch per Telefon, WhatsApp oder E-Mail.',
  ],
};

/** The privacy policy as shown: with the shop's own chat on, its section replaces the one about the ElevenLabs button. */
export const datenschutzDe = (chatOn: boolean): LegalSection[] =>
  chatOn ? [...DATENSCHUTZ_DE.filter((s) => !s.h.startsWith('12. ')), CHAT_DE] : DATENSCHUTZ_DE;

// ---------------------------------------------------------------------------
// Hinweise zur Batterieentsorgung (BattDG, VO (EU) 2023/1542)
// ---------------------------------------------------------------------------

/**
 * Required of every seller who ships batteries or devices containing them
 * (§ 24 BattDG, Art. 74 VO (EU) 2023/1542). Shown on /batteriegesetz and linked from the footer and
 * from every battery product page.
 */
export const BATTERIE_DE: LegalSection[] = [
  {
    h: 'Rückgabe von Altbatterien',
    p: [
      'Altbatterien können unentgeltlich zurückgegeben werden. Als Endnutzer sind Sie gesetzlich zur Rückgabe von Altbatterien verpflichtet (Verordnung (EU) 2023/1542 und Batterierecht-Durchführungsgesetz, BattDG). Altbatterien gehören nicht in den Hausmüll.',
      'Sie können Altbatterien unentgeltlich bei einer Sammelstelle in Ihrer Nähe abgeben, zum Beispiel beim kommunalen Wertstoffhof oder überall dort, wo Gerätebatterien verkauft werden.',
      `Sie können uns Altbatterien der Art, wie wir sie als Neubatterien führen (zum Beispiel Knopfzellen für Autoschlüssel), auch unentgeltlich zurücksenden: ${SITE_CONFIG.fullName}, ${ADDRESS_DE}. Schreiben Sie uns vorab kurz an ${SITE_CONFIG.email}; wir senden Ihnen dann ein kostenloses Versandetikett.`,
    ],
  },
  {
    h: 'Bedeutung der Symbole auf Batterien',
    p: [
      'Die durchgestrichene Mülltonne bedeutet: Die Batterie darf nicht in den Hausmüll, sondern muss getrennt gesammelt werden.',
      'Unter der durchgestrichenen Mülltonne steht das chemische Symbol des Schadstoffs, wenn die Batterie mehr als die gesetzlich festgelegte Menge davon enthält: Pb steht für Blei, Cd für Cadmium und Hg für Quecksilber. „Li“ kennzeichnet Lithium-Batterien.',
    ],
  },
  {
    h: 'Abfallvermeidung und Bewirtschaftung von Altbatterien',
    p: [
      'Abfall vermeiden: Nutzen Sie Batterien bis zum Ende ihrer Lebensdauer und kaufen Sie nur, was Sie benötigen. Die Knopfzelle Ihres Autoschlüssels lässt sich meist einzeln wechseln; das ganze Gehäuse oder den Schlüssel müssen Sie dafür nicht ersetzen.',
      'Getrennte Sammlung: Durch die getrennte Rückgabe tragen Sie dazu bei, dass Altbatterien gesammelt, behandelt und recycelt werden. Die Sammelstellen und Händler geben die Batterien an Rücknahmesysteme weiter, die sie fachgerecht verwerten.',
      'Sicherheit: Lithium-Batterien können bei Beschädigung, Kurzschluss oder Hitze in Brand geraten. Kleben Sie die Pole von Lithium-Knopfzellen vor der Rückgabe mit Klebeband ab. Beschädigte oder aufgeblähte Batterien senden Sie bitte nicht mit der Post, sondern geben sie bei einer Sammelstelle ab. Bewahren Sie Knopfzellen außerhalb der Reichweite von Kindern auf: Verschluckte Knopfzellen können innerhalb kurzer Zeit schwere innere Verletzungen verursachen. Suchen Sie in diesem Fall sofort einen Arzt auf.',
      'Umwelt und Gesundheit: Batterien können Stoffe enthalten, die bei unsachgemäßer Entsorgung Boden und Wasser belasten und der Gesundheit schaden. Zugleich enthalten sie wertvolle Rohstoffe wie Zink, Mangan oder Lithium, die beim Recycling zurückgewonnen werden.',
    ],
  },
];

// ---------------------------------------------------------------------------
// Cookie-Richtlinie
// ---------------------------------------------------------------------------

export const COOKIE_INTRO_DE =
  'Ein Cookie ist eine kleine Textdatei, die bei Ihrem Besuch auf Ihrem Gerät gespeichert wird. Ohne Ihre Einwilligung setzen wir nur technisch notwendige Cookies. Cookies für Statistik und Marketing werden erst gesetzt, nachdem Sie zugestimmt haben.';

/** Same table as the Dutch page, in German: it describes the same code. */
export const COOKIE_CATEGORIES_DE = [
  {
    name: 'Notwendig',
    consent: 'Immer aktiv — keine Einwilligung erforderlich',
    intro:
      'Nötig, damit die Website funktioniert und Ihre Cookie-Entscheidung gespeichert bleibt. Diese Cookies verfolgen Sie nicht.',
    rows: [['as24_consent', MARKET.brandName, 'Speichert Ihre Cookie-Entscheidung', '6 Monate']],
  },
  {
    name: 'Statistik',
    consent: 'Nur mit Ihrer Einwilligung',
    intro:
      'Hilft uns zu verstehen, welche Seiten funktionieren. Geladen über den Google Tag Manager, der selbst erst nach Ihrer Einwilligung geladen wird.',
    rows: [
      ['_ga, _ga_*', 'Google Analytics 4', 'Unterscheidet Besucher und Sitzungen', '2 Jahre'],
    ],
  },
  {
    name: 'Marketing',
    consent: 'Nur mit Ihrer Einwilligung',
    intro:
      'Misst, welche Anzeige zu einer Bestellung geführt hat, und ermöglicht relevantere Werbung.',
    rows: [
      ['_gcl_au', 'Google Ads', 'Misst Conversions aus Anzeigen', '90 Tage'],
      ['IDE, test_cookie', 'Google DoubleClick', 'Messung und Ausspielung von Werbung', 'max. 1 Jahr'],
    ],
  },
];

export const COOKIE_WITHDRAW_DE = {
  h: 'Einwilligung ändern oder widerrufen',
  p: 'Sie können Ihre Entscheidung jederzeit anpassen. Der Widerruf ist so einfach wie die Erteilung und hat keine Folgen für die Nutzung dieser Website. Klicken Sie dafür auf',
  tail: '— zu finden auch am Ende jeder Seite.',
};

export const COOKIE_TRANSFER_DE = {
  h: 'Übermittlung und Fragen',
  lead: 'Google und Microsoft können Daten außerhalb des Europäischen Wirtschaftsraums verarbeiten. Wie wir mit personenbezogenen Daten umgehen, lesen Sie in unserer',
  tail: `Fragen? Schreiben Sie an ${SITE_CONFIG.email}. Sie können sich auch bei einer Datenschutz-Aufsichtsbehörde beschweren — bei der niederländischen Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl) oder bei der Aufsichtsbehörde Ihres Wohnorts in Deutschland.`,
};
