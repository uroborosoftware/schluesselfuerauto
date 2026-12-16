import { categoryPath, slug } from '@/config/market';
import { formatPrice } from '@/lib/money';
import { SECOND_KEY_PERCENT, SERVICE_SURCHARGE } from '@/lib/services';
/*
 * Ratgeber-Artikel für den deutschen Shop.
 *
 * NOT translations of the Dutch set. Each article targets a measured German
 * search cluster (Google Ads Keyword Planner, CarKey24 account, Nov 2026):
 *
 *   nachmachen / Ersatz      59,310/mo   980 keywords
 *   Kosten / Preis           16,700/mo   294 keywords
 *   anlernen / programmieren 14,630/mo   560 keywords
 *   verloren                  6,650/mo   169 keywords
 *   Transponder/Wegfahrsperre 1,950/mo    88 keywords
 *
 * The slugs are German because the URL has to match the question. Two of these
 * articles carry an explicit numeric price table and a document checklist on
 * purpose: a live capture of google.de for "autoschlüssel nachmachen" showed
 * the AI Overview citing ADAC, Verivox and allianzdirect.de — all of them
 * non-sellers — and the common property of every cited page was exactly that,
 * stated in crawlable text.
 *
 * Two claims appear throughout because they are both true and what the AI
 * Overview rewards, and because competitors blur them to close a sale:
 *   - Fräsen allein ergibt keinen fahrbereiten Schlüssel. Ohne Anlernen an die
 *     Wegfahrsperre öffnet er höchstens die Tür.
 *   - Der Fahrzeugschein ist kein Schlüsselcode, und aus Kennzeichen oder FIN
 *     können wir keinen ableiten: Er kommt von der Schlüsselkarte, vom
 *     Vertragshändler oder aus dem Schloss. Ohne Code fräsen wir nicht.
 *
 * "Monteur vor Ort" is never offered: the technicians drive out of Bussum and
 * that service is not on sale in Germany (market.unavailableServices).
 */
import type { AdviceArticle } from '../adviceTypes';

export const ADVIES_DE: AdviceArticle[] = [
  {
    slug: 'autoschluessel-nachmachen-kosten',
    title: 'Autoschlüssel nachmachen: Kosten nach Schlüsseltyp',
    seoTitle: 'Autoschlüssel nachmachen: Kosten 2026',
    description:
      'Was kostet es, einen Autoschlüssel nachmachen zu lassen? Preise nach Schlüsseltyp, was beim Händler anders ist und welche Unterlagen Sie brauchen.',
    intro:
      'Was ein Autoschlüssel kostet, hängt an drei Dingen: welcher Schlüsseltyp verbaut ist, ob noch ein funktionierender Zweitschlüssel vorhanden ist, und ob der Schlüssel nur gefräst oder auch an die Wegfahrsperre angelernt werden muss. Die Spanne reicht deshalb von unter 20 € bis über 300 €.',
    updated: '2026-12-16',
    sections: [
      {
        h2: 'Kosten nach Schlüsseltyp',
        blocks: [
          {
            type: 'list',
            items: [
              'Mechanischer Schlüssel ohne Chip: ca. 10 – 50 €. Nur fräsen, keine Elektronik.',
              'Transponderschlüssel (Chip, keine Fernbedienung): ca. 40 – 90 € plus Anlernen.',
              'Funkschlüssel / Klappschlüssel mit Fernbedienung: ca. 90 – 200 €.',
              'Keyless / Smart Key: ca. 180 – 350 €, beim Vertragshändler auch deutlich mehr.',
              'Anlernen an die Wegfahrsperre: ca. 30 – 50 € zusätzlich, wenn es nicht im Preis enthalten ist.',
              'Schlüsselgehäuse ohne Elektronik: ab ca. 15 €, wenn die eigene Platine übernommen wird.',
            ],
          },
          {
            type: 'p',
            text: 'Beim Vertragshändler liegen die Preise regelmäßig bei mehreren hundert Euro, weil Schlüssel, Codierung und Arbeitszeit zusammen berechnet werden und das Fahrzeug dafür in die Werkstatt muss. Im Shop kaufen Sie das Teil und entscheiden selbst, welche Arbeit Sie dazubestellen.',
          },
        ],
      },
      {
        h2: 'Was die Bearbeitung bei uns kostet',
        blocks: [
          {
            type: 'p',
            text: 'Fräsen, Übertragen und Reparieren sind getrennte Arbeiten. Sie wählen sie beim Artikel aus; die Preise gelten je Schlüssel und inklusive MwSt.',
          },
          {
            type: 'list',
            items: [
              `Fräsen nach Schlüsselcode: ${formatPrice(SERVICE_SURCHARGE.cut_only)}. Wir fräsen den Bart nach Ihrem Schlüsselcode und senden ihn zu.`,
              `Elektronik übertragen: ${formatPrice(SERVICE_SURCHARGE.send_in)}. Sie senden Ihren alten Schlüssel ein, wir setzen die Elektronik in den neuen um.`,
              `Fräsen und Elektronik übertragen: ${formatPrice(SERVICE_SURCHARGE.cut_and_send)}.`,
              `Reparatur mit neuem Gehäuse: ${formatPrice(SERVICE_SURCHARGE.repair)} zuzüglich Gehäuse, Übertragen der Elektronik inbegriffen.`,
            ],
          },
        ],
      },
      {
        h2: 'Warum zwei Schlüssel zusammen günstiger sind',
        blocks: [
          {
            type: 'p',
            text: 'Solange ein funktionierender Schlüssel vorhanden ist, wird der neue daneben angelernt. Ist der letzte Schlüssel weg, muss stattdessen der Schlüsselcode beschafft und das Steuergerät neu beschrieben werden — das ist der teure Fall. Ein zweiter Schlüssel, der gleich mitbestellt wird, kostet deutlich weniger als ein kompletter Neuanfang später.',
          },
          {
            type: 'tip',
            text: 'Fahren Sie ein Fahrzeug mit nur einem Schlüssel, ist der Zweitschlüssel die günstigste Versicherung, die Sie kaufen können. Bestellen Sie bei uns denselben Autoschlüssel zweimal mit demselben Service, erhalten Sie ' + SECOND_KEY_PERCENT + ' % Rabatt auf den Artikelpreis des zweiten.',
          },
        ],
      },
      {
        h2: 'Welche Unterlagen Sie brauchen',
        blocks: [
          {
            type: 'list',
            items: [
              'Personalausweis oder Reisepass.',
              'Zulassungsbescheinigung Teil I (Fahrzeugschein), auf Ihren Namen.',
              'Den vorhandenen Schlüssel, falls noch einer da ist.',
              'Zum Fräsen: den Schlüsselcode selbst. Er steht auf der Schlüsselkarte (Security Card), die meist bei den Fahrzeugpapieren liegt.',
            ],
          },
          {
            type: 'p',
            text: 'Wichtig und oft missverstanden: Der Fahrzeugschein ist kein Schlüsselcode. Er weist aus, dass das Fahrzeug Ihnen gehört — die Schlüsselnummer steht nicht darin. Auch aus dem Kennzeichen oder der FIN können wir ihn nicht ableiten. Haben Sie die Schlüsselkarte nicht mehr, sucht der Vertragshändler Ihrer Marke den Code gegen diesen Eigentumsnachweis heraus, oder er wird aus dem Schloss ausgelesen. Ohne Code können wir nicht fräsen.',
          },
        ],
      },
      {
        h2: 'Was im Preis oft nicht enthalten ist',
        blocks: [
          {
            type: 'p',
            text: 'Ein gefräster Schlüsselbart ist noch kein fahrbereiter Schlüssel. Ohne Anlernen an die Wegfahrsperre öffnet er allenfalls die Tür, startet den Motor aber nicht. Wer einen Schlüssel „ab 19 €" anbietet, meint in aller Regel genau diesen Rohling ohne Codierung.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'Was kostet ein Autoschlüssel beim Schlüsseldienst?',
        a: 'Für einen mechanischen Schlüssel meist 10 – 50 €, für einen Transponderschlüssel 40 – 90 € plus Anlernen, für einen Funkschlüssel 90 – 200 €. Ein Keyless-Schlüssel liegt darüber.',
      },
      {
        q: 'Ist der Schlüssel beim Händler teurer?',
        a: 'In der Regel ja. Dort werden Schlüssel, Codierung und Arbeitszeit zusammen berechnet und das Fahrzeug muss in die Werkstatt.',
      },
      {
        q: 'Kann ich den Schlüssel ohne vorhandenen Schlüssel nachmachen lassen?',
        a: 'Ja, aber es ist aufwendiger und teurer. Der Schlüsselcode kommt von der Schlüsselkarte, vom Vertragshändler oder aus dem Schloss; der Schlüssel wird anschließend angelernt.',
      },
      {
        q: 'Reicht der Fahrzeugschein für die Bestellung?',
        a: 'Als Eigentumsnachweis ja, als Schlüsselcode nein. Die Schlüsselnummer steht nicht im Fahrzeugschein und lässt sich auch aus Kennzeichen oder FIN nicht ableiten.',
      },
    ],
    links: [
      { href: categoryPath('afstandsbedieningen'), label: 'Autoschlüssel mit Funkfernbedienung' },
      { href: categoryPath('transpondersleutels'), label: 'Transponderschlüssel' },
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
    ],
  },

  {
    slug: 'autoschluessel-anlernen-programmieren',
    title: 'Autoschlüssel anlernen und programmieren: so läuft es ab',
    seoTitle: 'Autoschlüssel anlernen & programmieren',
    description:
      'Fräsen, anlernen, codieren — was unterscheidet die Schritte, was können Sie selbst machen und wann muss das Fahrzeug dabei sein?',
    intro:
      'Ein neuer Autoschlüssel besteht aus zwei getrennten Arbeiten: dem mechanischen Fräsen des Schlüsselbarts und dem elektronischen Anlernen an die Wegfahrsperre. Beides wird oft in einem Satz genannt, ist aber nicht dasselbe — und genau daran scheitern die meisten Bestellungen.',
    updated: '2026-12-16',
    sections: [
      {
        h2: 'Fräsen ist nicht gleich anlernen',
        blocks: [
          {
            type: 'p',
            text: 'Gefräst wird der Schlüsselbart: das Metallteil, das ins Schloss passt. Damit öffnen Sie die Tür. Angelernt wird der Transponder: der Chip im Schlüsselkopf, den die Wegfahrsperre erkennen muss, bevor der Motor startet. Ein nur gefräster Schlüssel ist deshalb kein fahrbereiter Schlüssel.',
          },
          {
            type: 'steps',
            items: [
              { title: 'Fräsen', text: 'Der Bart wird auf Ihr Schloss gefräst — nach Schlüsselcode oder nach dem vorhandenen Schlüssel als Muster.' },
              { title: 'Elektronik einsetzen', text: 'Platine und Transponder kommen in das neue Gehäuse, bei einem Gehäusetausch Ihre eigene Elektronik.' },
              { title: 'Anlernen / codieren', text: 'Mit Diagnosegerät am Fahrzeug wird der Schlüssel in der Wegfahrsperre hinterlegt. Dafür muss das Auto dabei sein.' },
              { title: 'Prüfen', text: 'Tür auf und zu, Motor starten, Fernbedienung auf Reichweite testen.' },
            ],
          },
        ],
      },
      {
        h2: 'Was Sie selbst machen können',
        blocks: [
          {
            type: 'list',
            items: [
              'Batterie wechseln: immer selbst machbar, kein Anlernen nötig.',
              'Gehäuse tauschen und die eigene Platine übernehmen: meist selbst machbar, der Schlüssel bleibt angelernt.',
              'Fernbedienung neu synchronisieren: bei manchen Modellen per Tastenfolge, bei anderen nur mit Gerät.',
              'Neuen Transponder anlernen: in aller Regel nur mit Diagnosegerät am Fahrzeug.',
            ],
          },
          {
            type: 'tip',
            text: 'Wenn Sie nur das Gehäuse tauschen und Ihre eigene Elektronik übernehmen, muss gar nichts programmiert werden — der Schlüssel ist elektronisch derselbe.',
          },
        ],
      },
      {
        h2: 'Muss das Fahrzeug dabei sein?',
        blocks: [
          {
            type: 'p',
            text: 'Zum Fräsen nicht — dafür genügt der Schlüsselcode oder der vorhandene Schlüssel als Muster. Zum Anlernen schon: die Wegfahrsperre sitzt im Fahrzeug und wird dort beschrieben. Bei einer Bestellung im Shop fräsen wir nach Ihrem Schlüsselcode. So lässt sich ein Schlüssel vorbereiten und versenden, der letzte Schritt findet aber am Auto statt.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Startet ein gefräster Schlüssel das Auto?', a: 'Nein. Ohne Anlernen an die Wegfahrsperre öffnet er höchstens die Tür.' },
      { q: 'Kann ich einen Autoschlüssel selbst programmieren?', a: 'Bei älteren Fahrzeugen manchmal per Tastenfolge. Bei allen Fahrzeugen mit Wegfahrsperre braucht es in der Regel ein Diagnosegerät am Fahrzeug.' },
      { q: 'Was kostet das Anlernen?', a: 'Üblicherweise 30 – 50 € zusätzlich, sofern es nicht bereits im Schlüsselpreis enthalten ist.' },
      { q: 'Muss ich zum Gehäusetausch neu programmieren?', a: 'Nein, solange Sie Ihre eigene Platine und den Transponder übernehmen.' },
    ],
    links: [
      { href: categoryPath('transpondersleutels'), label: 'Transponderschlüssel' },
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
      { href: categoryPath('printplaten'), label: 'Platinen (PCB)' },
    ],
  },

  {
    slug: 'autoschluessel-verloren-was-tun',
    title: 'Autoschlüssel verloren: was tun? Schritte und Kosten',
    seoTitle: 'Autoschlüssel verloren — was tun?',
    description:
      'Autoschlüssel weg? Was Sie sofort tun, was ein Ersatzschlüssel kostet und warum der verlorene Schlüssel aus dem Fahrzeug gelöscht werden sollte.',
    intro:
      'Ein verlorener Autoschlüssel ist ärgerlich, aber fast immer lösbar — und meistens ohne das Fahrzeug zum Vertragshändler zu bringen. Entscheidend ist eine einzige Frage: Haben Sie noch einen funktionierenden Zweitschlüssel?',
    updated: '2026-12-16',
    sections: [
      {
        h2: 'Noch ein Schlüssel vorhanden',
        blocks: [
          {
            type: 'p',
            text: 'Dann ist es der einfache und günstige Fall. Ein zusätzlicher Schlüssel wird gefräst und neben dem vorhandenen angelernt, der weiterhin funktioniert. Warten Sie damit nicht: Geht auch der letzte Schlüssel verloren, wird es deutlich teurer.',
          },
        ],
      },
      {
        h2: 'Alle Schlüssel verloren',
        blocks: [
          {
            type: 'steps',
            items: [
              { title: 'Gezielt suchen', text: 'Jackentaschen, Taschen, das Fahrzeug selbst, Arbeitsplatz und der Ort der letzten Fahrt. Ein Keyless-Schlüssel liegt oft noch im Auto.' },
              { title: 'Bei Diebstahl: Anzeige erstatten', text: 'Wurde der Schlüssel zusammen mit Papieren oder Ihrer Adresse entwendet, erstatten Sie Anzeige bei der Polizei und informieren Sie Ihre Versicherung.' },
              { title: 'Alten Schlüssel löschen lassen', text: 'Lassen Sie den verlorenen Schlüssel aus der Wegfahrsperre austragen. Danach öffnet und startet er das Fahrzeug nicht mehr.' },
              { title: 'Neuen Schlüssel anfertigen lassen', text: 'Den Schlüsselcode finden Sie auf der Schlüsselkarte (Security Card), der Vertragshändler sucht ihn für Sie als Halter heraus, oder er wird aus dem Schloss ausgelesen. Danach wird der Schlüssel gefräst und am Fahrzeug angelernt.' },
              { title: 'Gleich einen Zweitschlüssel mitbestellen', text: 'Zwei Schlüssel in einem Durchgang kosten erheblich weniger als ein zweiter Durchgang später.' },
            ],
          },
        ],
      },
      {
        h2: 'Welche Unterlagen Sie brauchen',
        blocks: [
          {
            type: 'list',
            items: [
              'Personalausweis oder Reisepass.',
              'Zulassungsbescheinigung Teil I (Fahrzeugschein), auf Ihren Namen.',
              'FIN (Fahrzeug-Identifizierungsnummer), falls der Vertragshändler den Schlüsselcode heraussuchen muss.',
            ],
          },
          {
            type: 'p',
            text: 'Der Fahrzeugschein ist dabei der Eigentumsnachweis, nicht der Schlüsselcode — die Schlüsselnummer steht nicht darin.',
          },
          {
            type: 'tip',
            text: 'Hängen Sie an den Schlüsselbund kein Namensschild mit Adresse. Ein gefundener Schlüssel ohne Adresse ist für den Finder wertlos.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Kann ein neuer Schlüssel ohne den alten gemacht werden?', a: 'Ja. Der Schlüsselcode kommt von der Schlüsselkarte, vom Vertragshändler (er darf ihn für den Halter heraussuchen) oder aus dem Schloss; danach wird der neue Schlüssel am Fahrzeug angelernt. Aus dem Kennzeichen allein lässt sich der Code nicht ableiten.' },
      { q: 'Funktioniert der verlorene Schlüssel danach noch?', a: 'Beim Anlernen können alle alten Schlüssel aus der Wegfahrsperre gelöscht werden. Dann öffnet und startet der verlorene Schlüssel das Fahrzeug nicht mehr.' },
      { q: 'Zahlt die Versicherung einen verlorenen Autoschlüssel?', a: 'Je nach Tarif und nur unter bestimmten Bedingungen, meist bei Diebstahl. Fragen Sie vor der Beauftragung bei Ihrer Versicherung nach.' },
      { q: 'Muss das Auto zum Vertragshändler?', a: 'Meistens nicht. Ein Betrieb mit Diagnosegerät kann den Schlüssel anfertigen und anlernen.' },
    ],
    links: [
      { href: categoryPath('afstandsbedieningen'), label: 'Autoschlüssel mit Funkfernbedienung' },
      { href: categoryPath('smart-keys'), label: 'Keyless / Smart Keys' },
      { href: categoryPath('transpondersleutels'), label: 'Transponderschlüssel' },
    ],
  },

  {
    slug: 'ersatzschluessel-auto-nachmachen-lassen',
    title: 'Ersatzschlüssel fürs Auto nachmachen lassen',
    seoTitle: 'Ersatzschlüssel Auto nachmachen lassen',
    description:
      'Einen Zweitschlüssel anfertigen lassen, solange der erste noch funktioniert: was Sie brauchen, was es kostet und warum früh günstiger ist.',
    intro:
      'Der beste Zeitpunkt für einen Ersatzschlüssel ist der, an dem Sie ihn noch nicht brauchen. Solange ein funktionierender Schlüssel vorhanden ist, wird der neue einfach daneben angelernt — der teure Fall beginnt erst, wenn gar kein Schlüssel mehr da ist.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Warum früh deutlich günstiger ist',
        blocks: [
          {
            type: 'p',
            text: 'Mit vorhandenem Schlüssel genügt es, den neuen Schlüssel zu fräsen und anzulernen. Ohne jeden Schlüssel muss zuerst der Schlüsselcode beschafft und unter Umständen das Steuergerät neu beschrieben werden. Derselbe Schlüssel kostet dann ein Vielfaches.',
          },
        ],
      },
      {
        h2: 'Was Sie dafür brauchen',
        blocks: [
          {
            type: 'list',
            items: [
              'Den vorhandenen, funktionierenden Schlüssel.',
              'Personalausweis oder Reisepass.',
              'Zulassungsbescheinigung Teil I auf Ihren Namen.',
              'Marke, Modell und Baujahr — danach richtet sich, welcher Schlüssel passt.',
            ],
          },
        ],
      },
      {
        h2: 'Den richtigen Schlüssel auswählen',
        blocks: [
          {
            type: 'p',
            text: 'Drei Angaben müssen zum Fahrzeug passen: die Frequenz (in Europa meist 433 MHz), die Anzahl der Tasten und der Transpondertyp. Alle drei stehen bei jedem Artikel im Shop. Wenn Sie unsicher sind, senden Sie uns ein Foto Ihres jetzigen Schlüssels — wir suchen die passende Artikelnummer heraus.',
          },
          {
            type: 'tip',
            text: 'Ein Ersatzschlüssel muss kein Original sein. Ein passender Nachbau mit korrekter Frequenz und Transponder erfüllt dieselbe Aufgabe.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Wie lange dauert ein Ersatzschlüssel?', a: 'Das Teil wird in 3 – 5 Werktagen geliefert. Das Anlernen findet danach am Fahrzeug statt.' },
      { q: 'Brauche ich das Auto zum Fräsen?', a: 'Nein, dafür genügt der Schlüsselcode oder der vorhandene Schlüssel als Muster. Zum Anlernen muss das Fahrzeug dabei sein.' },
      { q: 'Kann ich zwei Ersatzschlüssel gleichzeitig anlernen lassen?', a: 'Ja, und das ist günstiger als zwei getrennte Termine.' },
    ],
    links: [
      { href: categoryPath('afstandsbedieningen'), label: 'Autoschlüssel mit Funkfernbedienung' },
      { href: categoryPath('transpondersleutels'), label: 'Transponderschlüssel' },
      { href: '/ratgeber/autoschluessel-nachmachen-kosten', label: 'Was kostet ein Autoschlüssel?' },
    ],
  },

  {
    slug: 'welcher-autoschluessel-habe-ich',
    title: 'Welchen Autoschlüssel habe ich? In 4 Schritten erkennen',
    seoTitle: 'Welchen Autoschlüssel habe ich?',
    description:
      'Klappschlüssel, Funkschlüssel, Transponder oder Keyless? So erkennen Sie Ihren Schlüsseltyp und finden das passende Ersatzteil.',
    intro:
      'Bevor Sie einen Schlüssel bestellen, muss klar sein, welcher Typ in Ihrem Fahrzeug arbeitet. Das lässt sich am vorhandenen Schlüssel in wenigen Schritten ablesen.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'In vier Schritten bestimmen',
        blocks: [
          {
            type: 'steps',
            items: [
              { title: 'Bauform ansehen', text: 'Klappt der Bart per Knopfdruck aus, ist es ein Klappschlüssel. Ist er fest, ein starrer Schlüssel. Hat er gar keinen sichtbaren Bart, ein Smart Key.' },
              { title: 'Tasten zählen', text: 'Zwei, drei oder vier Tasten — die Anzahl muss übereinstimmen, sonst fehlt eine Funktion.' },
              { title: 'Frequenz prüfen', text: 'Steht meist auf der Platine oder im Bordbuch. In Europa überwiegend 433 MHz.' },
              { title: 'Wegfahrsperre prüfen', text: 'Startet das Auto nur mit diesem Schlüssel, sitzt ein Transponder darin — dann muss der neue Schlüssel angelernt werden.' },
            ],
          },
        ],
      },
      {
        h2: 'Im Zweifel: Foto schicken',
        blocks: [
          {
            type: 'p',
            text: 'Wenn Sie sich nicht sicher sind, senden Sie uns ein Foto Ihres Schlüssels — von vorn und von der Seite. Wir sagen Ihnen, welcher Artikel passt, bevor Sie bestellen.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Woran erkenne ich einen Transponderschlüssel?', a: 'Er startet das Fahrzeug, obwohl er keine Fernbedienung haben muss. Der Chip sitzt im Schlüsselkopf.' },
      { q: 'Was ist der Unterschied zwischen Funkschlüssel und Smart Key?', a: 'Beim Funkschlüssel drücken Sie eine Taste. Beim Smart Key genügt es, den Schlüssel bei sich zu tragen.' },
    ],
    links: [
      { href: '/katalog', label: 'Zum Katalog' },
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
    ],
  },

  {
    slug: 'transponder-wegfahrsperre-erklaert',
    title: 'Transponder und Wegfahrsperre: einfach erklärt',
    seoTitle: 'Transponder & Wegfahrsperre erklärt',
    description:
      'Was ein Transponder im Autoschlüssel macht, wie die Wegfahrsperre ihn erkennt und warum ein Schlüssel ohne Chip den Motor nicht startet.',
    intro:
      'Der Transponder ist ein kleiner Chip im Schlüsselkopf ohne eigene Batterie. Er beantwortet beim Starten eine Abfrage des Fahrzeugs — fällt die Antwort falsch aus, bleibt der Motor aus. Das ist die Wegfahrsperre.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Wie die Abfrage funktioniert',
        blocks: [
          {
            type: 'p',
            text: 'Beim Starten sendet eine Ringantenne rund um das Zündschloss ein Feld aus. Der Transponder nutzt dieses Feld als Energiequelle und antwortet mit seiner Kennung. Stimmt sie mit der hinterlegten überein, gibt das Steuergerät die Einspritzung frei. Deshalb funktioniert ein Transponder auch mit leerer Schlüsselbatterie.',
          },
        ],
      },
      {
        h2: 'Was das für einen Ersatzschlüssel bedeutet',
        blocks: [
          {
            type: 'list',
            items: [
              'Der Transpondertyp muss zum Fahrzeug passen — ein falscher Chip wird nicht erkannt.',
              'Jeder neue Transponder muss am Fahrzeug angelernt werden.',
              'Ein nur gefräster Schlüssel ohne angelernten Chip öffnet die Tür, startet aber nicht.',
              'Leere Schlüsselbatterie heißt nicht defekter Transponder: die Fernbedienung fällt aus, der Start funktioniert weiter.',
            ],
          },
        ],
      },
    ],
    faq: [
      { q: 'Funktioniert der Schlüssel mit leerer Batterie?', a: 'Zum Starten ja — der Transponder braucht keine Batterie. Die Fernbedienung funktioniert dann allerdings nicht mehr.' },
      { q: 'Kann man einen Transponder kopieren?', a: 'Bei älteren, festcodierten Typen oft ja. Neuere Fahrzeuge mit wechselndem Code müssen angelernt werden.' },
    ],
    links: [
      { href: categoryPath('transponders'), label: 'Transponder' },
      { href: categoryPath('transpondersleutels'), label: 'Transponderschlüssel' },
    ],
  },

  {
    slug: 'autoschluessel-batterie-wechseln',
    title: 'Autoschlüssel-Batterie wechseln: so geht es',
    seoTitle: 'Autoschlüssel Batterie wechseln',
    description:
      'Reichweite lässt nach oder die Fernbedienung reagiert nicht mehr? So wechseln Sie die Knopfzelle im Autoschlüssel selbst.',
    intro:
      'Eine schwache Knopfzelle ist die häufigste Ursache, wenn eine Fernbedienung nicht mehr zuverlässig reagiert. Der Wechsel dauert wenige Minuten und erfordert kein Anlernen.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Anzeichen für eine schwache Batterie',
        blocks: [
          {
            type: 'list',
            items: [
              'Sie müssen näher ans Fahrzeug herangehen als früher.',
              'Die Tasten reagieren nur noch sporadisch.',
              'Der Motor startet weiterhin normal — der Transponder braucht keine Batterie.',
            ],
          },
        ],
      },
      {
        h2: 'Schritt für Schritt',
        blocks: [
          {
            type: 'steps',
            items: [
              { title: 'Gehäuse öffnen', text: 'Meist an der Trennfuge mit einem Kunststoffhebel oder einer Münze. Nicht mit Gewalt hebeln, das Gehäuse bricht leicht.' },
              { title: 'Zelle ablesen', text: 'Der Typ steht auf der Zelle, zum Beispiel CR2032 oder CR2025.' },
              { title: 'Tauschen', text: 'Plus-Seite beachten und die Kontakte nicht verbiegen.' },
              { title: 'Prüfen', text: 'Gehäuse schließen und die Tasten auf Reichweite testen.' },
            ],
          },
          {
            type: 'tip',
            text: 'Beim Öffnen können die Rastnasen brechen. Legen Sie ein passendes Gehäuse gleich mit in den Warenkorb, dann liegt es bereit, falls es passiert.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Muss der Schlüssel nach dem Batteriewechsel neu angelernt werden?', a: 'In der Regel nicht. Bei einigen Modellen muss die Fernbedienung einmal neu synchronisiert werden.' },
      { q: 'Welche Batterie brauche ich?', a: 'Der Typ steht auf der alten Zelle. Am häufigsten sind CR2032 und CR2025.' },
    ],
    links: [
      { href: categoryPath('batterijen'), label: 'Schlüsselbatterien' },
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
    ],
  },

  {
    slug: 'autoschluessel-gehaeuse-wechseln',
    title: 'Autoschlüssel-Gehäuse wechseln statt neu kaufen',
    seoTitle: 'Autoschlüssel Gehäuse wechseln',
    description:
      'Tasten durchgescheuert oder Gehäuse gebrochen? Wenn die Elektronik in Ordnung ist, genügt ein neues Gehäuse — ohne Programmierung.',
    intro:
      'Wenn die Elektronik funktioniert und nur die Hülle kaputt ist, muss kein kompletter Schlüssel her. Sie setzen Ihre eigene Platine in ein neues Gehäuse um — der Schlüssel bleibt dabei elektronisch derselbe und muss nicht neu angelernt werden.',
    updated: '2026-12-16',
    sections: [
      {
        h2: 'Wann ein Gehäuse reicht',
        blocks: [
          {
            type: 'list',
            items: [
              'Tasten durchgescheuert oder ohne Druckpunkt.',
              'Gehäuse gerissen oder gebrochen.',
              'Klappmechanik ausgeschlagen, Bart wackelt.',
              'Das Fahrzeug reagiert noch — Elektronik also in Ordnung.',
            ],
          },
          {
            type: 'p',
            text: 'Reagiert das Fahrzeug gar nicht mehr, liegt es eher an Batterie oder Platine als am Gehäuse.',
          },
        ],
      },
      {
        h2: 'Worauf beim Kauf zu achten ist',
        blocks: [
          {
            type: 'p',
            text: 'Das Gehäuse muss zur Bauform passen: Tastenanzahl, Bartprofil und Platinenform. Vergleichen Sie Ihren Schlüssel mit den Fotos im Artikel. Der Bart wird ungefräst geliefert und auf Ihr Schloss gefräst.',
          },
          {
            type: 'tip',
            text: `Sie möchten das Gehäuse nicht selbst wechseln? Bestellen Sie Gehäuse und Reparatur zusammen (${formatPrice(SERVICE_SURCHARGE.repair)} zuzüglich Gehäuse) und senden Sie uns Ihren Schlüssel in die Niederlande ein. Wir setzen die Elektronik um und reparieren lose oder defekte Tasten.`,
          },
        ],
      },
    ],
    faq: [
      { q: 'Muss ich nach dem Gehäusetausch programmieren?', a: 'Nein, solange Sie Ihre eigene Platine und den Transponder übernehmen.' },
      { q: 'Ist der Schlüsselbart im Gehäuse enthalten?', a: 'Meist liegt ein ungefräster Bart bei. Er muss noch auf Ihr Schloss gefräst werden.' },
    ],
    links: [
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
      { href: categoryPath('sleutelbaarden'), label: 'Schlüsselbärte' },
      { href: `/${slug('reparatie')}`, label: 'Schlüssel reparieren lassen' },
    ],
  },

  {
    slug: 'funkschluessel-frequenz-433-oder-315-mhz',
    title: 'Funkschlüssel-Frequenz: 433 oder 315 MHz?',
    seoTitle: 'Funkschlüssel: 433 oder 315 MHz?',
    description:
      'Warum die Frequenz beim Autoschlüssel zum Fahrzeug passen muss und wie Sie herausfinden, welche Ihr Auto nutzt.',
    intro:
      'Ein Funkschlüssel sendet auf einer festen Frequenz. Passt sie nicht zum Empfänger im Fahrzeug, reagiert das Auto schlicht nicht — auch wenn Bart und Transponder stimmen.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Welche Frequenz wo gilt',
        blocks: [
          {
            type: 'list',
            items: [
              '433 MHz: in Europa der Normalfall.',
              '315 MHz: vor allem Nordamerika und Teile Asiens — auch bei Importfahrzeugen in Deutschland.',
              '868 MHz: bei einzelnen Herstellern und Baureihen.',
            ],
          },
          {
            type: 'p',
            text: 'Ein US-Import kann also 315 MHz nutzen, obwohl er hier zugelassen ist. Entscheidend ist das Fahrzeug, nicht das Land.',
          },
        ],
      },
      {
        h2: 'So finden Sie Ihre Frequenz',
        blocks: [
          {
            type: 'list',
            items: [
              'Aufdruck auf der Platine des vorhandenen Schlüssels.',
              'Angabe im Bordbuch.',
              'Artikelnummer des bisherigen Schlüssels.',
              'Im Zweifel: Foto der geöffneten Platine an uns senden.',
            ],
          },
        ],
      },
    ],
    faq: [
      { q: 'Funktioniert ein 315-MHz-Schlüssel an einem 433-MHz-Auto?', a: 'Nein. Der Empfänger hört auf einer festen Frequenz; eine andere erreicht ihn nicht.' },
      { q: 'Kann die Frequenz umgestellt werden?', a: 'Bei normalen Schlüsseln nicht. Nur manche Universalschlüssel lassen sich entsprechend programmieren.' },
    ],
    links: [
      { href: categoryPath('afstandsbedieningen'), label: 'Autoschlüssel mit Funkfernbedienung' },
      { href: categoryPath('printplaten'), label: 'Platinen (PCB)' },
    ],
  },

  {
    slug: 'funkschluessel-funktioniert-nicht',
    title: 'Funkschlüssel funktioniert nicht: Ursachen der Reihe nach',
    seoTitle: 'Funkschlüssel funktioniert nicht',
    description:
      'Die Fernbedienung reagiert nicht mehr? Vom Wahrscheinlichsten zum Seltensten — so grenzen Sie die Ursache ein.',
    intro:
      'Wenn die Fernbedienung nicht mehr reagiert, lohnt es sich, der Reihe nach vorzugehen. In den meisten Fällen ist es die Batterie, nicht die Elektronik.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Der Reihe nach prüfen',
        blocks: [
          {
            type: 'steps',
            items: [
              { title: 'Batterie', text: 'Mit einer frischen Knopfzelle testen. Mit Abstand die häufigste Ursache.' },
              { title: 'Zweitschlüssel', text: 'Reagiert der zweite Schlüssel, liegt es am ersten Schlüssel — nicht am Fahrzeug.' },
              { title: 'Tasten und Kontakte', text: 'Durchgescheuerte Gummimatten und kalte Lötstellen auf der Platine sind typische Alterserscheinungen.' },
              { title: 'Synchronisation', text: 'Nach vielen Tastendrücken außer Reichweite kann der Rollingcode auseinanderlaufen. Manche Modelle lassen sich per Tastenfolge neu synchronisieren.' },
              { title: 'Empfänger im Fahrzeug', text: 'Reagiert kein Schlüssel, liegt es eher am Empfänger oder an der Sicherung.' },
            ],
          },
        ],
      },
      {
        h2: 'Startet der Motor noch?',
        blocks: [
          {
            type: 'p',
            text: 'Wenn das Fahrzeug startet, die Fernbedienung aber tot ist, arbeitet der Transponder weiter — der Fehler sitzt im Funkteil. Startet der Motor nicht, geht es um Transponder und Wegfahrsperre, nicht um die Fernbedienung.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Kann ich die Fernbedienung selbst neu synchronisieren?', a: 'Bei manchen Modellen per Tastenfolge, bei anderen nur mit Diagnosegerät.' },
      { q: 'Lohnt sich eine Reparatur der Platine?', a: 'Oft ja — gebrochene Lötstellen und defekte Taster lassen sich ersetzen. Sonst genügt meist eine neue Platine.' },
    ],
    links: [
      { href: categoryPath('batterijen'), label: 'Schlüsselbatterien' },
      { href: categoryPath('printplaten'), label: 'Platinen (PCB)' },
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
    ],
  },

  {
    slug: 'keyless-smart-key-erklaert',
    title: 'Keyless und Smart Key: wie sie funktionieren',
    seoTitle: 'Keyless & Smart Key erklärt',
    description:
      'Einsteigen und starten, ohne den Schlüssel herauszuholen — wie Keyless-Systeme arbeiten und worauf Sie beim Ersatz achten.',
    intro:
      'Bei einem Keyless-System genügt es, den Schlüssel bei sich zu tragen. Das Fahrzeug erkennt ihn in der Nähe, entriegelt auf Berührung des Türgriffs und lässt sich per Startknopf starten.',
    updated: '2026-11-14',
    sections: [
      {
        h2: 'Wie es arbeitet',
        blocks: [
          {
            type: 'p',
            text: 'Antennen im Fahrzeug senden in kurzen Abständen eine Abfrage. Liegt der Schlüssel im Empfangsbereich, antwortet er und das Fahrzeug gibt Türen und Startknopf frei. Der Schlüssel sendet dabei von sich aus — anders als ein reiner Transponder braucht er dafür eine funktionierende Batterie.',
          },
        ],
      },
      {
        h2: 'Beim Ersatz zu beachten',
        blocks: [
          {
            type: 'list',
            items: [
              'Smart Keys sind die teuerste Schlüsselart — ein Zweitschlüssel lohnt sich besonders.',
              'Jeder Smart Key muss am Fahrzeug angelernt werden.',
              'Im Notfall steckt meist ein mechanischer Notschlüssel im Gehäuse.',
              'Bei leerer Batterie gibt es fast immer eine Notstartposition, etwa am Startknopf.',
            ],
          },
          {
            type: 'tip',
            text: 'Gegen Relais-Angriffe hilft eine abschirmende Hülle oder eine Blechdose — das Fahrzeug kann den Schlüssel dann nicht aus der Ferne abfragen.',
          },
        ],
      },
    ],
    faq: [
      { q: 'Was tun, wenn die Smart-Key-Batterie leer ist?', a: 'Fast alle Fahrzeuge haben eine Notstartposition und einen mechanischen Notschlüssel im Gehäuse. Das Bordbuch nennt die Stelle.' },
      { q: 'Kann ein Smart Key kopiert werden?', a: 'Nein. Er wird am Fahrzeug angelernt, nicht kopiert.' },
    ],
    links: [
      { href: categoryPath('smart-keys'), label: 'Keyless / Smart Keys' },
      { href: categoryPath('noodsleutels'), label: 'Notschlüssel' },
    ],
  },

  {
    slug: 'klappschluessel-reparieren',
    title: 'Klappschlüssel klappt nicht mehr aus: reparieren',
    seoTitle: 'Klappschlüssel reparieren',
    description:
      'Wenn der Bart wackelt oder nicht mehr ausklappt: welche Teile verschleißen und wann sich eine Reparatur lohnt.',
    intro:
      'Ein Klappschlüssel hat bewegliche Teile, und die verschleißen. Meist sind es Feder, Rastbolzen oder das Gehäuse selbst — die Elektronik bleibt dabei in aller Regel unversehrt.',
    updated: '2026-12-16',
    sections: [
      {
        h2: 'Was typischerweise kaputtgeht',
        blocks: [
          {
            type: 'list',
            items: [
              'Die Feder ermüdet — der Bart springt nicht mehr heraus.',
              'Der Rastbolzen schlägt aus — der Bart wackelt seitlich.',
              'Das Gehäuse reißt am Scharnier, meist nach einem Sturz.',
              'Die Tastenmatte ist durchgescheuert.',
            ],
          },
        ],
      },
      {
        h2: 'Reparieren oder ersetzen',
        blocks: [
          {
            type: 'p',
            text: 'Solange das Fahrzeug auf den Schlüssel reagiert, ist die Elektronik in Ordnung und ein neues Gehäuse genügt. Ihre eigene Platine und der Transponder wandern um, angelernt werden muss nichts. Der mitgelieferte Bart wird ungefräst geliefert und auf Ihr Schloss gefräst.',
          },
          {
            type: 'tip',
            text: `Wir übernehmen das auch per Post: Sie bestellen Gehäuse und Reparatur (${formatPrice(SERVICE_SURCHARGE.repair)} zuzüglich Gehäuse) und senden uns Ihren Schlüssel in die Niederlande ein.`,
          },
        ],
      },
    ],
    faq: [
      { q: 'Kann ich das Gehäuse selbst tauschen?', a: 'Meist ja. Platine und Transponder werden umgesetzt, der Bart muss gefräst werden.' },
      { q: 'Muss danach programmiert werden?', a: 'Nein, wenn die eigene Elektronik übernommen wird.' },
    ],
    links: [
      { href: categoryPath('behuizingen'), label: 'Schlüsselgehäuse' },
      { href: categoryPath('sleutelbaarden'), label: 'Schlüsselbärte' },
      { href: `/${slug('reparatie')}`, label: 'Schlüssel reparieren lassen' },
    ],
  },
];
