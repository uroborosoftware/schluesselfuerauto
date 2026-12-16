import { formatPrice, FREE_SHIPPING_FROM, SHIPPING_COST } from '@/lib/money';
import { SECOND_KEY_PERCENT, SERVICE_SURCHARGE } from '@/lib/services';
import { SITE_CONFIG } from '@/config/site.config';
import { PAYMENT_METHODS } from '@/lib/payments';

/*
 * Die Fragen des Shops: Bestellen, Bezahlen, Lieferung, Rückgabe, Services.
 *
 * Not a translation of the Dutch set. Three answers differ because the facts
 * differ, and getting them wrong would mislead a German buyer:
 *
 *  - No licence-plate search. The plate lookup queries the Dutch RDW register;
 *    a German Kennzeichen returns nothing. German buyers search by make and
 *    model, by article number, or send a photo.
 *  - No "Monteur vor Ort". The technicians drive out of Bussum and that
 *    service is not on sale here (market.unavailableServices).
 *  - No iDEAL or Bancontact — the payment list is read from the market so this
 *    answer cannot drift away from what checkout actually offers.
 *
 * VAT is stated as "inklusive Mehrwertsteuer" without naming a rate: below the
 * EU EUR 10,000 distance-selling threshold the rate charged is still the Dutch
 * one, and naming 19% here would be wrong until OSS registration.
 *
 * Every number comes from the constants checkout charges, so an answer here
 * cannot disagree with the basket.
 */
const payList = PAYMENT_METHODS.map((m) => m.label).join(', ').replace(/, ([^,]*)$/, ' oder $1');

export const SHOP_FAQ_DE: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: 'Bestellen und bezahlen',
    items: [
      {
        q: 'Wie finde ich den richtigen Schlüssel für mein Auto?',
        a: 'Suchen Sie nach Marke und Modell, oder nach der Artikelnummer Ihres jetzigen Schlüssels. Achten Sie auf Frequenz, Tastenanzahl und Transponder — die drei müssen zum Fahrzeug passen. Wenn Sie unsicher sind, senden Sie uns ein Foto Ihres Schlüssels über WhatsApp, dann suchen wir die passende Artikelnummer heraus.',
      },
      { q: 'Wie kann ich bezahlen?', a: `Mit ${payList}, über unseren Zahlungsdienstleister Mollie.` },
      { q: 'Sind die Preise inklusive Mehrwertsteuer?', a: 'Ja, alle Preise im Shop verstehen sich inklusive Mehrwertsteuer.' },
      {
        q: 'Bekomme ich Rabatt, wenn ich zwei Schlüssel bestelle?',
        a: `Ja. Bestellen Sie denselben Autoschlüssel zweimal mit demselben Service, erhalten Sie ${SECOND_KEY_PERCENT} % Rabatt auf den Artikelpreis des zweiten Schlüssels. Das gilt für Funkschlüssel, Smart Keys und Transponderschlüssel; der Rabatt wird im Warenkorb automatisch abgezogen.`,
      },
      {
        q: 'Kann ich als Unternehmen bestellen?',
        a: 'Ja. Wählen Sie an der Kasse „Ich bestelle als Unternehmen“ und geben Sie Ihren Firmennamen und, falls vorhanden, Ihre USt-IdNr. und eine eigene Referenz an. Die Rechnung wird dann auf den Firmennamen ausgestellt.',
      },
      {
        q: 'Wo finde ich meine Rechnung?',
        a: 'Nach Zahlungseingang können Sie die Rechnung als PDF herunterladen: über den Link in Ihrer Bestellbestätigung oder auf der Seite „Bestellung verfolgen“ mit Bestellnummer und Postleitzahl.',
      },
      {
        q: 'Wer ist der Verkäufer?',
        a: `Der Shop wird betrieben von ${SITE_CONFIG.fullName}, KvK ${SITE_CONFIG.kvk}, ${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}, Niederlande. Die vollständigen Angaben finden Sie im Impressum.`,
      },
    ],
  },
  {
    group: 'Versand und Lieferung',
    items: [
      { q: 'Was kostet der Versand?', a: `${formatPrice(SHIPPING_COST)} pro Bestellung. Ab ${formatPrice(FREE_SHIPPING_FROM)} liefern wir versandkostenfrei.` },
      { q: 'Wie schnell ist meine Bestellung da?', a: 'In der Regel innerhalb von 3–5 Werktagen, mit Sendungsverfolgung.' },
      { q: 'Wo sehe ich den Stand meiner Bestellung?', a: 'Über den persönlichen Link in Ihrer Bestellbestätigung, oder auf der Seite „Bestellung verfolgen“ mit Bestellnummer und Postleitzahl.' },
      { q: 'Versenden Sie nach Deutschland?', a: 'Ja. Der Versand erfolgt aus den Niederlanden nach Deutschland.' },
    ],
  },
  {
    group: 'Fräsen und Elektronik übertragen',
    items: [
      {
        q: 'Können Sie meinen neuen Schlüssel fräsen?',
        a: `Ja. Wählen Sie beim Artikel „Fräsen nach Schlüsselcode“ (${formatPrice(SERVICE_SURCHARGE.cut_only)}) und geben Sie Ihren Schlüsselcode an. Er steht auf der Schlüsselkarte (Security Card) bei den Fahrzeugpapieren oder ist beim Vertragshändler zu erfragen. Wichtig: Ein gefräster Bart allein ergibt noch keinen fahrbereiten Schlüssel — das Anlernen an die Wegfahrsperre findet am Fahrzeug statt.`,
      },
      {
        q: 'Können Sie den Schlüsselcode aus meinem Kennzeichen ermitteln?',
        a: 'Nein. Weder aus dem Kennzeichen noch aus der FIN oder einem Foto können wir den Schlüsselcode ableiten; mit der FIN prüfen wir nur das Schlüsselprofil. Haben Sie die Schlüsselkarte nicht mehr, kann der Vertragshändler Ihrer Marke den Code für Sie als Halter heraussuchen. Ohne Code können wir nicht fräsen.',
      },
      {
        q: 'Können Sie die Elektronik aus meinem alten Schlüssel übertragen?',
        a: `Ja. Wählen Sie „Elektronik übertragen" (${formatPrice(SERVICE_SURCHARGE.send_in)}). Sie senden uns Ihren alten Schlüssel, wir setzen Platine und Transponder in das neue Gehäuse und senden ihn zurück. In diesem Fall bleibt der Schlüssel angelernt. Das Porto für die Einsendung tragen Sie.`,
      },
      {
        q: 'Können Sie meinen defekten Schlüssel reparieren?',
        a: `Ja, per Post. Sie bestellen ein passendes neues Gehäuse und dazu die Reparatur (${formatPrice(SERVICE_SURCHARGE.repair)}, Übertragen der Elektronik inbegriffen) und senden Ihren Schlüssel an unsere Anschrift in den Niederlanden. Wir setzen Elektronik und Transponder um und reparieren lose oder defekte Tasten. Reagiert Ihr Schlüssel gar nicht mehr oder hat er einen Wasserschaden, senden Sie uns bitte zuerst ein Foto. Gehäuse und Ablauf finden Sie auf der Seite „Schlüssel reparieren lassen“.`,
      },
      {
        q: 'Kann ich Fräsen und Übertragen zusammen wählen?',
        a: `Ja, das sind zwei getrennte Arbeiten, die Sie beide auswählen können (zusammen ${formatPrice(SERVICE_SURCHARGE.cut_and_send)}).`,
      },
      {
        q: 'Wo wird der Schlüssel angelernt?',
        a: 'Das Anlernen an die Wegfahrsperre muss am Fahrzeug erfolgen und ist deshalb nicht Teil einer Postsendung. Jede Werkstatt oder jeder Schlüsseldienst mit Diagnosegerät kann das übernehmen.',
      },
    ],
  },
  {
    group: 'Widerruf und Gewährleistung',
    items: [
      {
        q: 'Kann ich meine Bestellung zurücksenden?',
        a: 'Ja, innerhalb von 14 Tagen nach Erhalt, ohne Angabe von Gründen. Auspacken und Ansehen ist ausdrücklich erlaubt. Ein Schlüssel, der angelernt (oder dies versucht) wurde, gefräst, geöffnet oder mit Elektronik bestückt wurde, lässt sich nicht erneut verkaufen; für diesen Wertverlust schulden Sie Wertersatz. Von uns gefräste oder angelernte Schlüssel sind Anfertigungen nach Kundenspezifikation und vom Widerrufsrecht ausgenommen. Die Einzelheiten stehen in der Widerrufsbelehrung.',
      },
      {
        q: 'Wohin geht die Rücksendung?',
        a: `An unsere Anschrift in den Niederlanden: ${SITE_CONFIG.fullName}, ${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.postal} ${SITE_CONFIG.address.city}, Niederlande. Die Kosten der Rücksendung tragen Sie, sofern nichts anderes vereinbart ist.`,
      },
      {
        q: 'Gilt das Widerrufsrecht auch für Geschäftskunden?',
        a: 'Das gesetzliche Widerrufsrecht gilt nur für Verbraucher. Für Bestellungen von Unternehmen ist der Widerruf ausgeschlossen; bei einem mangelhaften Artikel helfen wir selbstverständlich weiter.',
      },
      {
        q: 'Was, wenn das Teil nicht passt?',
        a: 'Melden Sie sich mit einem Foto über WhatsApp oder per E-Mail. Unbenutzte und ungefräste Artikel können Sie innerhalb von 14 Tagen zurücksenden.',
      },
    ],
  },
];
