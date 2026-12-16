import type { ModelText } from '@/content/modelTexts';

/*
 * German texts for the model pages, keyed exactly like MODEL_TEXTS in
 * ../modelTexts.ts. The facts (years, part fit, blades, chips) are the same;
 * three things differ: no technician and no licence-plate search in Germany,
 * and no delivery to other countries.
 *
 * `alsoFits` holds the German product slugs (urlSlugDe in the catalogue): the
 * German build exposes those as `urlSlug`. A FAQ question that also exists
 * among the generated ones on the model page is worded identically there, so
 * that it replaces the generated one.
 */
export const MODEL_TEXTS_DE: Record<string, ModelText> = {
  'fiat/500': {
    title: 'Fiat 500 Schlüssel oder Gehäuse kaufen',
    description: 'Schlüssel Ihres Fiat 500 kaputt oder verloren? Neues Klappschlüssel-Gehäuse oder Funkschlüssel mit 3 Tasten. Lieferung in 3–5 Werktagen.',
    h1: 'Schlüssel und Schlüsselgehäuse für den Fiat 500',
    intro: 'Beim Klappschlüssel des Fiat 500 geht oft zuerst die Hülle kaputt: Das Scharnier bekommt Spiel, die Tasten reißen ein oder der Bart bleibt nicht mehr ausgeklappt. Funktioniert die Fernbedienung noch, müssen Sie keinen neuen Schlüssel kaufen. Ein neues Gehäuse genügt.',
    sections: [
      {
        h2: 'Gehäuse oder kompletter Schlüssel: Was brauchen Sie?',
        blocks: [
          { type: 'p', text: '**Nur die Hülle ist kaputt.** Nehmen Sie ein leeres Gehäuse mit drei Tasten. Sie setzen Platine, Batterie und Transponder aus Ihrem alten Schlüssel um. Das Fahrzeug kennt diese Elektronik bereits, neu anlernen ist also nicht nötig. Laut unserem Lieferanten passen diese Gehäuse zum Fiat 500 von 2007 bis 2020.' },
          { type: 'p', text: '**Der Schlüssel ist verloren, nass geworden oder reagiert gar nicht mehr.** Dann brauchen Sie einen Klappschlüssel mit neuer Elektronik. Der Klappschlüssel mit drei Tasten in unserem Shop funkt auf 433 MHz, hat einen SIP22-Bart und wird von unserem Lieferanten für den 500 genannt, allerdings ohne Baujahre. Achtung: Es ist kein Transponderchip enthalten. Ohne Chip startet das Fahrzeug nicht. Senden Sie uns deshalb vor der Bestellung per WhatsApp ein Foto Ihres Schlüssels und das Baujahr. Der Schlüssel muss außerdem gefräst und angelernt werden.' },
        ],
      },
      {
        h2: 'Mehrere Gehäuse: So wählen Sie das richtige',
        blocks: [
          { type: 'p', text: 'Wir haben mehrere Ausführungen mit drei Tasten. Sie sind für dieselben Fahrzeuge gedacht, unterscheiden sich aber in der Form. Legen Sie Ihren eigenen Schlüssel neben das Foto und achten Sie auf drei Dinge:' },
          { type: 'steps', items: [
            { text: 'die Form und die Lage der Tasten;' },
            { text: 'die Stelle des Knopfes, mit dem der Bart ausklappt;' },
            { text: 'das Profil des Schlüsselbarts.' },
          ] },
          { type: 'p', text: 'Hat Ihr Schlüssel keine drei Tasten? Dann bestellen Sie noch nicht. Senden Sie uns zuerst ein Foto per WhatsApp.' },
        ],
      },
      {
        h2: 'Der Bart des neuen Gehäuses',
        blocks: [
          { type: 'p', text: 'Ein neuer Bart ist noch ungefräst und passt deshalb nicht sofort in Ihr Schloss. Bei der Bestellung können Sie „Fräsen nach Schlüsselcode“ dazuwählen. Der Code steht auf der Schlüsselkarte des Fahrzeugs oder ist beim Vertragshändler zu erfragen. Aus dem Kennzeichen allein lässt er sich nicht ableiten.' },
        ],
      },
    ],
    faq: [
      { q: 'Startet mein Fiat 500 noch, wenn ich nur das Gehäuse tausche?', a: 'Ja, wenn Sie den Transponder mit umsetzen. Das ist ein kleiner Chip, der lose im alten Gehäuse liegen kann. Vergessen Sie ihn, öffnen sich vielleicht die Türen, aber der Motor startet nicht.' },
      { q: 'Wo lasse ich einen kompletten Schlüssel anlernen?', a: 'Das Anlernen findet am Fahrzeug statt und ist nicht Teil der Postsendung. Das übernimmt eine Werkstatt oder ein Schlüsseldienst mit passendem Diagnosegerät. Fragen Sie vorher, ob dort auch ein mitgebrachter Schlüssel angelernt wird.' },
    ],
  },
  'ford/ka': {
    title: 'Ford Ka Schlüsselgehäuse wechseln',
    description: 'Klappschlüssel Ihres Ford Ka (2009–2017) abgenutzt oder gebrochen? Nur das Gehäuse tauschen, die eigene Elektronik behalten. So sehen Sie, welches passt.',
    h1: 'Schlüsselgehäuse für den Ford Ka wechseln',
    intro: 'Vom Ford Ka gibt es zwei ganz verschiedene Modelle, und ihre Schlüssel sind nicht austauschbar. Sehen Sie deshalb zuerst nach, welchen Ka Sie fahren.',
    sections: [
      {
        h2: 'Ford Ka ab 2009: Der Schlüssel ähnelt dem von Fiat',
        blocks: [
          { type: 'p', text: 'Der zweite Ka wurde zusammen mit Fiat entwickelt und kam aus demselben Werk in Polen wie der Fiat 500. Deshalb steht der Klappschlüssel dieses Ka bei Teilelieferanten oft unter Fiat. Wundern Sie sich also nicht, wenn Sie bei uns ein Gehäuse „für Fiat“ sehen: Der Ford Ka von 2009 bis 2017 steht in der Liste der Fahrzeuge, zu denen es passt.' },
        ],
      },
      {
        h2: 'Ford Ka bis 2008: Dieses Gehäuse passt nicht',
        blocks: [
          { type: 'p', text: 'Fahren Sie den ersten, rundlichen Ka? Dann kaufen Sie diese Gehäuse nicht. Senden Sie uns ein Foto Ihres Schlüssels und das Baujahr, dann sehen wir nach, ob wir etwas für Sie haben.' },
        ],
      },
      {
        h2: 'Wann genügt ein neues Gehäuse?',
        blocks: [
          { type: 'list', items: [
            'Das Fahrzeug reagiert noch auf die Tasten, aber das Gummi ist gerissen.',
            'Der Bart klappt nicht mehr richtig aus oder sitzt locker.',
            'Die beiden Hälften des Schlüssels halten nicht mehr zusammen.',
          ] },
          { type: 'p', text: 'Reagiert das Fahrzeug gar nicht mehr? Probieren Sie zuerst eine neue Batterie. Tut sich dann immer noch nichts, liegt es wahrscheinlich an der Elektronik, und ein neues Gehäuse hilft nicht weiter.' },
        ],
      },
      {
        h2: 'Umsetzen in Kürze',
        blocks: [
          { type: 'steps', items: [
            { text: 'Fotografieren Sie den offenen Schlüssel, damit Sie wissen, wie alles saß.' },
            { text: 'Heben Sie die Platine an den Rändern aus dem alten Gehäuse.' },
            { text: 'Suchen Sie den Transponderchip und legen Sie ihn an dieselbe Stelle im neuen Gehäuse.' },
            { text: 'Setzen Sie die Batterie ein, klicken Sie alles zu und probieren Sie Öffnen, Schließen und Starten.' },
          ] },
          { type: 'p', text: 'Möchten Sie das lieber nicht selbst machen? Dann wählen Sie bei der Bestellung „Elektronik übertragen“ und senden uns Ihren alten Schlüssel in die Niederlande ein.' },
        ],
      },
    ],
    faq: [
      { q: 'Gibt es bei Ihnen auch einen kompletten Schlüssel für den Ford Ka?', a: 'Ja, einen Klappschlüssel mit drei Tasten auf 433 MHz und mit SIP22-Bart. Unser Lieferant nennt den Ka, gibt aber keine Baujahre an. Senden Sie uns deshalb vor der Bestellung per WhatsApp ein Foto Ihres Schlüssels und das Baujahr, dann prüfen wir, ob er passt. Ein kompletter Schlüssel muss gefräst und angelernt werden.' },
      { q: 'Ist ein Ford-Logo auf dem Gehäuse?', a: 'Nein. Es ist ein Ersatzteil ohne Emblem des Fahrzeugherstellers.' },
    ],
  },
  'opel/corsa': {
    title: 'Opel Corsa Schlüssel: Corsa C, D und E',
    description: 'Welcher Schlüssel passt zu Ihrem Opel Corsa? Wählen Sie nach Modell: Corsa C, D oder E. Einzelnes Schlüsselgehäuse oder kompletter Funkschlüssel.',
    h1: 'Schlüssel für den Opel Corsa: Wählen Sie Ihr Modell',
    intro: '„Den“ Schlüssel für den Corsa gibt es eigentlich nicht. Der Schlüssel hat sich mit jeder Generation geändert, und der Schlüssel des einen Corsa funktioniert nicht beim anderen. Suchen Sie unten Ihr Baujahr.',
    sections: [
      {
        h2: 'Corsa C (2001–2007)',
        blocks: [
          { type: 'p', text: 'Für den Corsa C haben wir Schlüssel mit zwei Tasten: Öffnen und Schließen. Ist nur die Hülle kaputt, ist das einzelne Gehäuse für den Corsa C die günstigste Lösung. Alles für dieses Modell finden Sie unter [Schlüssel für den Opel Corsa C](/marke/opel/corsa-c).' },
          { type: 'p', text: 'Suchen Sie einen kompletten Schlüssel, achten Sie genau auf den Bart. Für den Corsa C gibt es Ausführungen mit HU46-, HU43- und HU100-Bart. Von außen ähneln sie sich, aber nur der Bart, der zu Ihrem Schloss gehört, passt. Vergleichen Sie den Schlüsselbart mit dem Foto oder senden Sie uns ein Foto.' },
        ],
      },
      {
        h2: 'Corsa D (2005–2014)',
        blocks: [
          { type: 'p', text: 'Hierfür haben wir zwei komplette Schlüssel, beide mit zwei Tasten auf 433 MHz. Vergleichen Sie die Fotos und wählen Sie die Form, die Sie jetzt haben. Ist die Elektronik noch in Ordnung, können Sie auch nur das Klappschlüssel-Gehäuse mit HU100-Bart tauschen. Es ist für den Corsa von 2005 bis 2012 angegeben.' },
        ],
      },
      {
        h2: 'Corsa E',
        blocks: [
          { type: 'p', text: 'Für den Corsa E gibt es Klappschlüssel mit zwei oder mit drei Tasten. Die Ausführung mit drei Tasten ist für 2014 bis 2016 angegeben. Zählen Sie also zuerst die Tasten an Ihrem jetzigen Schlüssel.' },
        ],
      },
      {
        h2: 'Neuerer Corsa mit Smart Key (2019–2021)',
        blocks: [
          { type: 'p', text: 'Starten Sie per Startknopf und hat Ihr Smart Key drei Tasten? Dann gibt es ein einzelnes Gehäuse, das laut unserem Lieferanten zum Corsa von 2019 bis 2021 passt.' },
        ],
      },
      {
        h2: 'Gehäuse oder kompletter Schlüssel?',
        blocks: [
          { type: 'p', text: 'Ein Gehäuse ist leer: Sie verwenden Ihre eigene Platine und Ihren Transponder, Anlernen ist nicht nötig. Ein kompletter Schlüssel hat neue Elektronik. Er muss immer gefräst und angelernt werden, sonst öffnet und startet er das Fahrzeug nicht.' },
        ],
      },
    ],
    faq: [
      { q: 'Woran erkenne ich, ob ich einen Corsa C oder einen Corsa D habe?', a: 'Am Baujahr; einen Anhaltspunkt gibt das Datum der Erstzulassung im Fahrzeugschein. Bei Fahrzeugen aus 2005, 2006 und 2007 ist beides möglich. Senden Sie uns in diesem Fall ein Foto des Schlüssels.' },
      { q: 'Passt ein gebrauchter Corsa-Schlüssel?', a: 'Kaufen Sie ihn nicht ohne Beratung. Ein gebrauchter Funkschlüssel ist bereits mit einem anderen Fahrzeug verbunden und lässt sich nicht immer neu anlernen.' },
    ],
    alsoFits: [
      'funkschluessel-kompatibel-fuer-opel-ear131iop',
      'funkschluessel-kompatibel-fuer-opel-ear124iop-ear124iop',
      'funkschluessel-kompatibel-fuer-opel-ear110iop',
    ],
  },
  'opel/astra': {
    title: 'Opel Astra Schlüssel: Astra H, J und K',
    description: 'Klappschlüssel Ihres Opel Astra kaputt? Sehen Sie nach Baujahr, welches Gehäuse oder welcher komplette Schlüssel passt: Astra H, Astra J oder Astra K.',
    h1: 'Klappschlüssel für den Opel Astra H, J und K',
    intro: 'Den Astra gibt es schon seit den neunziger Jahren, und zu fast jeder Generation gehört ein anderer Schlüssel. Mit dem Baujahr und der Anzahl der Tasten finden Sie schnell den richtigen.',
    sections: [
      {
        h2: 'Welchen Astra fahren Sie?',
        blocks: [
          { type: 'table', head: ['Ihr Astra', 'Tasten', 'Was wir haben'], rows: [
            ['Astra H, 2004–2009', '2', 'Gehäuse für Klappschlüssel, HU100-Bart'],
            ['Astra J, 2010–2016', '2 oder 3', 'kompletter Klappschlüssel; Gehäuse mit 3 Tasten'],
            ['Astra K, ab 2017', '2', 'Schlüsselgehäuse mit HU100-Bart'],
            ['Älterer Astra', '2 oder 3', 'Gehäuse ohne Bart, Sie verwenden Ihren eigenen Bart'],
          ] },
        ],
      },
      {
        h2: 'Astra H: Meistens genügt das Gehäuse',
        blocks: [
          { type: 'p', text: 'Klappt der Bart nicht mehr richtig aus oder sind die Tasten eingedrückt? Dann tauschen Sie das Gehäuse und setzen Ihre eigene Platine um. Das Fahrzeug erkennt den Schlüssel weiterhin.' },
        ],
      },
      {
        h2: 'Astra J: Zuerst die Tasten zählen',
        blocks: [
          { type: 'p', text: 'Für den Astra J gibt es Klappschlüssel mit zwei und mit drei Tasten. Die dritte Taste ist meistens für die Heckklappe. Nehmen Sie dieselbe Anzahl wie bisher, denn die Platine passt nur in ein Gehäuse mit gleich vielen Tasten. Beide kompletten Schlüssel funken auf 433 MHz und müssen angelernt werden.' },
        ],
      },
      {
        h2: 'Astra K: Achten Sie auf den Schlüsseltyp',
        blocks: [
          { type: 'p', text: 'Für den Astra K haben wir zwei Gehäuse für den normalen Schlüssel mit Bart. Sie unterscheiden sich in der Form; vergleichen Sie Ihren Schlüssel mit dem Foto. Hat Ihr Astra einen Smart Key, passen sie nicht.' },
        ],
      },
      {
        h2: 'Älterer Astra: Ihr eigener Bart bleibt in Gebrauch',
        blocks: [
          { type: 'p', text: 'Für ältere Modelle haben wir Gehäuse ohne Bart. Das hat einen Vorteil: Sie setzen Ihren eigenen, bereits gefrästen Bart um. Dann muss nichts gefräst werden.' },
        ],
      },
    ],
    faq: [
      { q: 'Muss das neue Gehäuse gefräst werden?', a: 'Beim Klappschlüssel-Gehäuse mit HU100-Bart ja: Dieser Bart ist noch ungefräst. Sie können „Fräsen nach Schlüsselcode“ mitbestellen. Beim Gehäuse ohne Bart ist kein Fräsen nötig.' },
      { q: 'Mein Baujahr liegt zwischen zwei Generationen. Was nun?', a: 'In einem Übergangsjahr können zwei Typen verkauft worden sein. Vergleichen Sie Ihren Schlüssel mit dem Foto oder senden Sie uns ein Foto, dann finden wir es heraus.' },
    ],
    alsoFits: [
      'funkschluessel-kompatibel-fuer-opel-ear110iop',
      'funkschluessel-gehaeuse-kompatibel-fuer-opel-08rc1op-08rc1op',
      'funkschluessel-gehaeuse-kompatibel-fuer-opel-51rc1op-51rc1op',
    ],
  },
  'mercedes-benz/vito': {
    title: 'Mercedes Vito Schlüssel oder Gehäuse',
    description: 'Schlüssel Ihres Mercedes Vito kaputt, leer oder verloren? Lesen Sie, wann ein neues Gehäuse genügt und wann Sie einen kompletten Schlüssel brauchen.',
    h1: 'Schlüssel für den Mercedes-Benz Vito',
    intro: 'Ein Vito ist oft ein Arbeitsfahrzeug: Der Schlüssel wandert den ganzen Tag in die Hosentasche und wieder heraus, fällt auf den Gehweg und liegt zwischen dem Werkzeug. Dass sich die Hülle abnutzt, ist also normal. Sehen Sie zuerst nach, was wirklich kaputt ist, denn der Preisunterschied zwischen einem Gehäuse und einem kompletten Schlüssel ist bei Mercedes groß.',
    sections: [
      {
        h2: 'Schritt 1: Ist die Batterie leer?',
        blocks: [
          { type: 'p', text: 'Müssen Sie immer näher am Fahrzeug stehen, beginnen Sie mit der Batterie. Für den Vito 111 CDI/BlueTEC nennt die Betriebsanleitung von Mercedes-Benz eine CR2025 mit 3 Volt. Lesen Sie auch, [wie Sie die Batterie im Mercedes-Schlüssel wechseln](/ratgeber/mercedes-schluessel-batterie-wechseln).' },
        ],
      },
      {
        h2: 'Schritt 2: Ist nur das Gehäuse kaputt?',
        blocks: [
          { type: 'p', text: 'Funktioniert der Schlüssel noch, aber die Tasten sind abgenutzt oder das Gehäuse ist gerissen? Dann setzen Sie Ihre eigene Platine in ein neues Gehäuse mit drei Tasten um. Wir haben drei, die laut unserem Lieferanten zum Vito von 2003 bis 2019 passen. Vergleichen Sie Form und Anzahl der Tasten mit Ihrem eigenen Schlüssel.' },
          { type: 'p', text: 'Bewahren Sie alle Einzelteile des alten Schlüssels auf, bis der neue funktioniert. Ohne die originale Elektronik startet das Fahrzeug nicht.' },
        ],
      },
      {
        h2: 'Schritt 3: Ist der Schlüssel verloren oder defekt?',
        blocks: [
          { type: 'p', text: 'Dann brauchen Sie einen kompletten Schlüssel. Bei Mercedes-Benz geht das nicht mit einem einfachen Trick im Fahrzeug: Der Schlüssel muss mit Spezialgeräten für genau Ihren Vito angelegt werden. Bestellen Sie deshalb nicht nach Gefühl. Senden Sie uns zuerst ein Foto Ihres Schlüssels und das Baujahr, dann sagen wir Ihnen, welche Ausführung dazugehört.' },
        ],
      },
      {
        h2: 'Vito als Firmenwagen?',
        blocks: [
          { type: 'p', text: 'Fahren mehrere Personen dasselbe Fahrzeug, lassen Sie einen Ersatzschlüssel anfertigen, solange Sie noch einen funktionierenden Schlüssel haben. Warten Sie, bis der letzte Schlüssel weg ist, wird die Arbeit aufwendiger.' },
        ],
      },
    ],
    faq: [
      { q: 'Auf welcher Frequenz funkt der Schlüssel für Mercedes-Benz Vito?', a: 'Prüfen Sie zuerst, was zu Ihrem jetzigen Schlüssel gehört; in Europa sind es meistens 433 MHz. Auf dieser Seite steht auch ein Schlüssel mit 315 MHz. Er ist für US-amerikanische Fahrzeuge bestimmt.' },
      { q: 'Wer lernt den neuen Schlüssel für meinen Vito an?', a: 'Das geschieht am Fahrzeug und ist nicht Teil der Postsendung. Fragen Sie vor dem Kauf eine Werkstatt oder einen Schlüsseldienst, ob das Spezialgerät für Mercedes-Benz vorhanden ist und ob dort ein mitgebrachter Schlüssel angelernt wird.' },
    ],
  },
  'peugeot/207': {
    title: 'Peugeot 207 Schlüssel und Gehäuse',
    description: 'Klappschlüssel Ihres Peugeot 207 kaputt? So sehen Sie, ob Sie einen VA2- oder HU83-Bart haben und ob die Batterie im Gehäuse oder auf der Platine sitzt.',
    h1: 'Peugeot 207: Klappschlüssel oder Gehäuse ersetzen',
    intro: 'Beim Peugeot 207 bestellt man leicht das falsche Gehäuse. Von außen sehen sie sich sehr ähnlich, aber es gibt zwei wichtige Unterschiede. Prüfen Sie beide, bevor Sie bestellen.',
    sections: [
      {
        h2: 'Unterschied 1: Der Bart (VA2 oder HU83)',
        blocks: [
          { type: 'p', text: 'Bei Peugeot kommen in diesen Baujahren zwei Bartprofile vor: VA2 und HU83. Ein Gehäuse mit dem falschen Bart passt nicht in Ihr Schloss, auch nicht nach dem Fräsen. Legen Sie Ihren Schlüssel neben das Produktfoto und vergleichen Sie die Form des Metalls. Wenn Sie unsicher sind, senden Sie uns ein scharfes Foto von beiden Seiten des Barts.' },
        ],
      },
      {
        h2: 'Unterschied 2: Wo sitzt die Batterie?',
        blocks: [
          { type: 'p', text: 'Öffnen Sie Ihren alten Schlüssel und sehen Sie nach, wie die Batterie befestigt ist:' },
          { type: 'list', items: [
            '**Lose in einem Fach des Gehäuses:** Sie brauchen die Ausführung mit Batteriefach.',
            '**In einer Halterung auf der Platine:** Sie brauchen die Ausführung ohne Batteriefach.',
          ] },
          { type: 'p', text: 'Wählen Sie die falsche, bekommt die Platine keinen Strom oder der Schlüssel lässt sich nicht schließen. Ihren alten Schlüssel können Sie ruhig öffnen. Öffnen Sie das neue Gehäuse erst, wenn Sie sicher sind, dass es das richtige ist: Ein geöffnetes Gehäuse lässt sich nicht mehr verkaufen, und für diesen Wertverlust schulden Sie bei einem Widerruf Wertersatz.' },
        ],
      },
      {
        h2: 'Welche Kombinationen haben wir?',
        blocks: [
          { type: 'table', head: ['Bart', 'Batterie', 'Tasten'], rows: [
            ['HU83', 'Fach im Gehäuse', '2'],
            ['HU83', 'auf der Platine', '2'],
            ['VA2', 'auf der Platine', '2'],
          ] },
          { type: 'p', text: 'Diese Gehäuse sind für den 207 von 2010 bis 2016 angegeben. Ist Ihr 207 älter, fragen Sie zuerst nach, ob es passt.' },
        ],
      },
      {
        h2: 'Kompletten Schlüssel nötig?',
        blocks: [
          { type: 'p', text: 'Ist der alte Schlüssel verloren, genügt ein Gehäuse nicht: Sie brauchen einen Schlüssel mit neuer Elektronik, der gefräst und am Fahrzeug angelernt wird. Welcher zu Ihrem 207 gehört, hängt vom Baujahr und vom Bart ab. Schreiben Sie uns per WhatsApp mit Baujahr und, falls vorhanden, einem Foto des Zweitschlüssels, dann sehen wir nach, was möglich ist.' },
        ],
      },
    ],
    faq: [
      { q: 'Mein 207-Schlüssel hat drei Tasten. Was nun?', a: 'Die Gehäuse auf dieser Seite haben zwei Tasten und passen dann nicht. Senden Sie uns ein Foto, dann suchen wir die richtige Ausführung heraus.' },
      { q: 'Die Tasten reagieren nicht, aber das Auto startet. Woran liegt das?', a: 'Der Transponder für den Start braucht keine Batterie, die Tasten schon. Wechseln Sie deshalb zuerst die Batterie und nehmen Sie denselben Typ, der jetzt eingebaut ist.' },
    ],
  },
  'fiat/panda': {
    title: 'Fiat Panda Schlüsselgehäuse, 2 oder 3 Tasten',
    description: 'Klappschlüssel Ihres Fiat Panda abgenutzt? Tasten zählen, Bart ansehen und das richtige Gehäuse wählen. Mit Ihrer eigenen Elektronik, ohne Anlernen.',
    h1: 'Klappschlüssel-Gehäuse für den Fiat Panda',
    intro: 'Für den Panda haben wir Gehäuse mit zwei und mit drei Tasten. Die Anzahl der Tasten ist hier das Wichtigste: Eine Platine mit zwei Tasten funktioniert nicht richtig in einem Gehäuse mit drei, und umgekehrt.',
    sections: [
      {
        h2: 'Zwei Tasten',
        blocks: [
          { type: 'p', text: 'Das Gehäuse mit zwei Tasten hat einen SIP22-Bart, ein Profil, das Fiat bei vielen Modellen verwendet. Unser Lieferant nennt den Panda zwar, gibt aber keine Baujahre an. Vergleichen Sie Ihren Schlüssel deshalb besonders genau mit dem Foto oder senden Sie uns ein Foto zur Kontrolle.' },
        ],
      },
      {
        h2: 'Drei Tasten (Panda 2011–2020)',
        blocks: [
          { type: 'p', text: 'Fahren Sie einen Panda ab 2011 und hat Ihr Klappschlüssel drei Tasten, können Sie zwischen drei Ausführungen wählen. Sie sind für dieselben Fahrzeuge gedacht, unterscheiden sich aber in der Form. Wählen Sie das Gehäuse, bei dem die Tasten genau so liegen wie bei Ihrem eigenen Schlüssel.' },
        ],
      },
      {
        h2: 'Hat Ihr Panda einen Schlüssel ohne Tasten?',
        blocks: [
          { type: 'p', text: 'Nicht jeder Panda hat eine Fernbedienung. Bei einem einfachen Schlüssel ohne Tasten nützt Ihnen ein Klappschlüssel-Gehäuse nichts: Es gibt keine Platine zum Umsetzen. Bricht so ein Schlüssel, muss ein neuer angefertigt werden, mit einem Chip, den das Fahrzeug erkennt.' },
        ],
      },
      {
        h2: 'Panda-Schlüssel nachmachen lassen',
        blocks: [
          { type: 'p', text: 'Einen kompletten Panda-Schlüssel mit Fernbedienung haben wir derzeit nicht im Shop. Möchten Sie einen zusätzlichen Schlüssel oder haben Sie einen verloren, lesen Sie in unserem Ratgeber, [wie Sie einen Ersatzschlüssel nachmachen lassen](/ratgeber/ersatzschluessel-auto-nachmachen-lassen) und [was bei einem verlorenen Autoschlüssel zu tun ist](/ratgeber/autoschluessel-verloren-was-tun).' },
        ],
      },
    ],
    faq: [
      { q: 'Wie lange dauert das Umsetzen?', a: 'Das hängt von Ihrem Geschick ab. Nehmen Sie sich in Ruhe Zeit, an einem gut beleuchteten Tisch. Legen Sie ein weißes Tuch unter: Der Transponderchip ist klein und fällt leicht heraus.' },
      { q: 'Kann ich meinen alten Bart verwenden?', a: 'Das hängt von Ihrem Schlüssel und vom Gehäuse ab. Lässt sich der Bart nicht umsetzen, wird der neue nach Schlüsselcode gefräst. Das können Sie mitbestellen.' },
    ],
  },
  'suzuki/swift': {
    title: 'Suzuki Swift Schlüssel oder Gehäuse kaufen',
    description: 'Schlüssel für Ihren Suzuki Swift: kompletter Schlüssel mit 2 Tasten für 2004–2010 oder 2010–2015, oder nur ein neues Gehäuse. So wählen Sie richtig.',
    h1: 'Suzuki Swift: Funkschlüssel oder einzelnes Gehäuse',
    intro: 'Alle Swift-Schlüssel in unserem Shop haben zwei Tasten. Trotzdem sind sie nicht gleich: Um 2010 kam ein neues Modell, und damit änderte sich auch die Elektronik im Schlüssel. Das Baujahr ist also das Erste, was Sie wissen müssen.',
    sections: [
      {
        h2: 'Swift von 2004 bis 2010',
        blocks: [
          { type: 'p', text: 'Für dieses Modell haben wir einen kompletten Schlüssel mit zwei Tasten. Er funkt auf 433,92 MHz und hat einen HU133R-Bart. Derselbe Schlüssel ist unter anderem auch für Splash und SX4 angegeben.' },
        ],
      },
      {
        h2: 'Swift von 2010 bis 2015',
        blocks: [
          { type: 'p', text: 'Für das Nachfolgemodell (Typ AZG) gibt es zwei komplette Schlüssel, beide mit zwei Tasten auf 434 MHz und ID46-Transponder. Wählen Sie die Form, die Ihrem jetzigen Schlüssel ähnelt.' },
          { type: 'p', text: '**Achtung:** Der Schlüssel des alten Modells funktioniert beim neuen nicht, auch wenn der Bart vielleicht ins Schloss passt. Der Chip im Schlüssel ist ein anderer.' },
        ],
      },
      {
        h2: 'Nur das Gehäuse abgenutzt?',
        blocks: [
          { type: 'p', text: 'Bei einem Schlüssel mit feststehendem Bart geben vor allem die Gummitasten nach. Ein leeres Gehäuse ist dann die günstigste Lösung. Wir haben zwei Varianten, unter anderem für Swift und SX4. Legen Sie Ihren Schlüssel daneben und wählen Sie die Form, die übereinstimmt. Für ältere Suzuki gibt es ein eigenes Gehäuse mit SZ11R-Bart.' },
        ],
      },
      {
        h2: 'Swift mit Startknopf',
        blocks: [
          { type: 'p', text: 'Starten Sie das Fahrzeug per Knopf, haben Sie einen Smart Key. Dafür gibt es ein eigenes Gehäuse, angegeben für den Swift von 2010 bis 2015. In so einem Smart Key steckt ein Notschlüssel, mit dem Sie die Tür öffnen, wenn die Batterie leer ist. Haben Sie ihn verloren, gibt es ihn auch einzeln. Starten lässt sich das Fahrzeug mit dem Notschlüssel nicht.' },
        ],
      },
    ],
    faq: [
      { q: 'Muss ein neuer Schlüssel für Suzuki Swift angelernt werden?', a: 'Ja. Das Fahrzeug startet nur mit einem Schlüssel, den es kennt. Tauschen Sie nur das Gehäuse und übernehmen Ihre eigene Elektronik, ist kein Anlernen nötig.' },
      { q: 'Mein Swift ist von 2010. Welchen Schlüssel wähle ich?', a: 'In diesem Jahr überschnitten sich das alte und das neue Modell. Senden Sie uns ein Foto des Schlüssels, dann sehen wir nach.' },
    ],
    alsoFits: [
      'funkschluessel-kompatibel-fuer-suzuki-56r1su-56r1su',
      'funkschluessel-kompatibel-fuer-suzuki-57r1su-57r1su',
    ],
  },
};
