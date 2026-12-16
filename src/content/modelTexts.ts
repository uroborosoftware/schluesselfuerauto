import type { Block } from '@/content/advies';

/*
 * Written text for the model pages people search for most. Keyed on
 * "<makeSlug>/<modelSlug>"; a model without an entry keeps the generated page.
 * No prices in here: those come from the catalogue. Every year and every
 * "past op" follows the fitment stated in the catalogue.
 */
export interface ModelText {
  /** Without the shop name; the layout adds it. */
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: { h2: string; blocks: Block[] }[];
  /** Shown before the generated questions; the same question replaces the generated one. */
  faq: { q: string; a: string }[];
  /** URL slugs of products the text names that the catalogue files under another model name. */
  alsoFits?: string[];
}

export const MODEL_TEXTS: Record<string, ModelText> = {
  'fiat/500': {
    title: 'Fiat 500 sleutel of behuizing kopen',
    description: 'Sleutel van uw Fiat 500 kapot of kwijt? Kies een nieuwe klapsleutelbehuizing of een complete sleutel met 3 knoppen. Levering in Nederland en België.',
    h1: 'Sleutel en sleutelbehuizing voor de Fiat 500',
    intro: 'Bij de klapsleutel van de Fiat 500 gaat vaak eerst de buitenkant stuk: het scharnier krijgt speling, de knoppen scheuren of de baard blijft niet meer uitgeklapt staan. Werkt de afstandsbediening nog, dan hoeft u geen nieuwe sleutel te kopen. Een nieuwe behuizing is genoeg.',
    sections: [
      {
        h2: 'Behuizing of complete sleutel: wat heeft u nodig?',
        blocks: [
          { type: 'p', text: '**Alleen de buitenkant is kapot.** Neem een lege behuizing met drie knoppen. U zet de printplaat, de batterij en de transponder uit uw oude sleutel over. De auto kent die elektronica al, dus opnieuw inleren is niet nodig. Volgens onze leverancier passen deze behuizingen op de Fiat 500 van 2007 tot en met 2020.' },
          { type: 'p', text: '**De sleutel is kwijt, nat geworden of reageert nergens meer op.** Dan heeft u een klapsleutel met nieuwe elektronica nodig. De klapsleutel met drie knoppen in onze webshop werkt op 433 MHz, heeft een SIP22-baard en wordt door onze leverancier voor de 500 genoemd, zonder bouwjaren. Let op: er zit geen transponderchip in. Zonder chip start de auto niet. Stuur daarom voor u bestelt uw kenteken via WhatsApp. De sleutel moet ook worden gefreesd en ingeleerd.' },
        ],
      },
      {
        h2: 'Meerdere behuizingen: zo kiest u de goede',
        blocks: [
          { type: 'p', text: 'Wij hebben meerdere uitvoeringen met drie knoppen. Ze zijn voor dezelfde auto\'s bedoeld, maar de vorm verschilt. Leg uw eigen sleutel naast de foto en let op drie dingen:' },
          { type: 'steps', items: [
            { text: 'de vorm en de plaats van de knoppen;' },
            { text: 'de plek van de knop waarmee de baard uitklapt;' },
            { text: 'het profiel van de metalen baard.' },
          ] },
          { type: 'p', text: 'Heeft uw sleutel geen drie knoppen? Bestel dan nog niet. Stuur ons eerst een foto via WhatsApp.' },
        ],
      },
      {
        h2: 'De baard van de nieuwe behuizing',
        blocks: [
          { type: 'p', text: 'Een nieuwe baard is nog niet gefreesd en past dus niet meteen in uw slot. U kunt bij het bestellen kiezen voor frezen op sleutelcode. Die code staat op de codekaart van de auto of is op te vragen bij de dealer. Uit een kenteken alleen is de code niet te halen.' },
        ],
      },
    ],
    faq: [
      { q: 'Start mijn Fiat 500 nog als ik alleen de behuizing vervang?', a: 'Ja, als u de transponder meeneemt. Dat is een klein chipje dat los in de oude behuizing kan zitten. Vergeet u het, dan gaan de deuren misschien wel open, maar start de motor niet.' },
      { q: 'Kan ik in België een complete sleutel bestellen?', a: 'Ja, wij verzenden naar België. Onze monteur komt alleen in Nederland. Laat de sleutel in België dus inleren door een garage of sleutelspecialist in uw buurt, en vraag vooraf of zij een meegebrachte sleutel willen inleren.' },
    ],
  },
  'ford/ka': {
    title: 'Ford Ka sleutel behuizing vervangen',
    description: 'Klapsleutel van uw Ford Ka (2009–2017) versleten of gebroken? Vervang alleen de behuizing en houd uw eigen elektronica. Zo ziet u welke past.',
    h1: 'Sleutelbehuizing voor de Ford Ka vervangen',
    intro: 'Er rijden twee heel verschillende Ford Ka\'s rond, en hun sleutels zijn niet uitwisselbaar. Kijk daarom eerst welke Ka u heeft.',
    sections: [
      {
        h2: 'Ford Ka vanaf 2009: de sleutel lijkt op die van Fiat',
        blocks: [
          { type: 'p', text: 'De tweede Ka is samen met Fiat ontwikkeld en kwam uit dezelfde fabriek in Polen als de Fiat 500. Daarom staat de klapsleutel van deze Ka bij onderdelenleveranciers vaak onder Fiat. Schrik dus niet als u bij ons een behuizing "voor Fiat" ziet: de Ford Ka van 2009 tot en met 2017 staat in de lijst van auto\'s waarop hij past.' },
        ],
      },
      {
        h2: 'Ford Ka tot en met 2008: deze behuizing past niet',
        blocks: [
          { type: 'p', text: 'Heeft u de eerste, ronde Ka? Koop deze behuizingen dan niet. Stuur ons een foto van uw sleutel en uw kenteken, dan kijken wij of wij iets voor u hebben.' },
        ],
      },
      {
        h2: 'Wanneer is een nieuwe behuizing genoeg?',
        blocks: [
          { type: 'list', items: [
            'De auto reageert nog op de knoppen, maar het rubber is gescheurd.',
            'De baard klapt niet goed meer uit of zit los.',
            'De twee helften van de sleutel blijven niet meer dicht.',
          ] },
          { type: 'p', text: 'Reageert de auto helemaal niet meer? Probeer dan eerst een nieuwe batterij. Blijft het stil, dan zit het probleem waarschijnlijk in de elektronica en lost een nieuwe behuizing niets op.' },
        ],
      },
      {
        h2: 'Overzetten in het kort',
        blocks: [
          { type: 'steps', items: [
            { text: 'Maak een foto van de open sleutel, zodat u weet hoe alles zat.' },
            { text: 'Til de printplaat aan de randen uit de oude behuizing.' },
            { text: 'Zoek het transponderchipje en leg het op dezelfde plek in de nieuwe behuizing.' },
            { text: 'Plaats de batterij, klik alles dicht en probeer openen, sluiten én starten.' },
          ] },
          { type: 'p', text: 'Doet u dit liever niet zelf? Kies dan bij het bestellen voor "Elektronica overzetten" en stuur uw oude sleutel naar ons op.' },
        ],
      },
    ],
    faq: [
      { q: 'Verkopen jullie ook een complete sleutel voor de Ford Ka?', a: 'Ja, een klapsleutel met drie knoppen op 433 MHz en een SIP22-baard. Onze leverancier noemt de Ka, maar geeft er geen bouwjaren bij. Stuur daarom voor u bestelt uw kenteken en een foto van uw sleutel via WhatsApp, dan controleren wij of hij past. Een complete sleutel moet worden gefreesd en ingeleerd.' },
      { q: 'Staat er een Ford-logo op de behuizing?', a: 'Nee. Het is een vervangend onderdeel zonder automerk-embleem.' },
    ],
  },
  'opel/corsa': {
    title: 'Opel Corsa sleutel: Corsa C, D en E',
    description: 'Welke sleutel past op uw Opel Corsa? Kies per model: Corsa C, D of E. Losse sleutelbehuizing of complete sleutel met afstandsbediening.',
    h1: 'Sleutel voor de Opel Corsa: kies uw model',
    intro: '"Een sleutel voor een Corsa" bestaat eigenlijk niet. De sleutel veranderde per generatie, en een sleutel van de ene Corsa werkt niet op de andere. Zoek hieronder uw bouwjaar op.',
    sections: [
      {
        h2: 'Corsa C (2001–2007)',
        blocks: [
          { type: 'p', text: 'Voor de Corsa C hebben wij sleutels met twee knoppen: open en dicht. Is alleen de kast stuk, dan is de losse behuizing voor de Corsa C de goedkoopste oplossing. Alles voor dit model staat bij [sleutels voor de Opel Corsa C](/merk/opel/corsa-c).' },
          { type: 'p', text: 'Zoekt u een complete sleutel, let dan goed op de baard. Voor de Corsa C bestaan uitvoeringen met een HU46-, een HU43- en een HU100-baard. Van buiten lijken ze op elkaar, maar alleen de baard die bij uw slot hoort past. Vergelijk de metalen baard met de foto of stuur ons een foto.' },
        ],
      },
      {
        h2: 'Corsa D (2005–2014)',
        blocks: [
          { type: 'p', text: 'Hiervoor hebben wij twee complete sleutels, allebei met twee knoppen op 433 MHz. Vergelijk de foto\'s en kies de vorm die u nu heeft. Is de elektronica nog goed, dan kunt u ook alleen de klapsleutelbehuizing met HU100-baard vervangen. Die is opgegeven voor de Corsa van 2005 tot en met 2012.' },
        ],
      },
      {
        h2: 'Corsa E',
        blocks: [
          { type: 'p', text: 'Voor de Corsa E zijn er klapsleutels met twee of met drie knoppen. De uitvoering met drie knoppen is opgegeven voor 2014 tot en met 2016. Tel dus eerst de knoppen op uw huidige sleutel.' },
        ],
      },
      {
        h2: 'Nieuwere Corsa met smart key (2019–2021)',
        blocks: [
          { type: 'p', text: 'Start u met een knop en heeft uw smart key drie knoppen? Dan is er een losse behuizing die volgens onze leverancier past op de Corsa van 2019 tot en met 2021.' },
        ],
      },
      {
        h2: 'Behuizing of complete sleutel?',
        blocks: [
          { type: 'p', text: 'Een behuizing is leeg: u gebruikt uw eigen printplaat en transponder, en inleren is niet nodig. Een complete sleutel heeft nieuwe elektronica. Die moet altijd worden gefreesd en ingeleerd, anders opent en start de auto niet.' },
        ],
      },
    ],
    faq: [
      { q: 'Hoe weet ik of ik een Corsa C of een Corsa D heb?', a: 'Kijk naar het bouwjaar op uw kentekenbewijs. Auto\'s uit 2005, 2006 en 2007 kunnen allebei zijn. Vul in dat geval uw kenteken in of stuur ons een foto van de sleutel.' },
      { q: 'Past een tweedehands Corsa-sleutel?', a: 'Koop die niet zonder advies. Een gebruikte afstandsbediening is al aan een andere auto gekoppeld en is niet altijd opnieuw in te leren.' },
    ],
    alsoFits: [
      'afstandsbediening-voor-opel-2-knoppen-ear131iop',
      'afstandsbediening-voor-opel-2-knoppen-ear124iop',
      'afstandsbediening-voor-opel-2-knoppen-ear110iop',
    ],
  },
  'opel/astra': {
    title: 'Opel Astra sleutel: Astra H, J en K',
    description: 'Klapsleutel van uw Opel Astra kapot? Bekijk per bouwjaar welke behuizing of complete sleutel past: Astra H, Astra J of Astra K.',
    h1: 'Klapsleutel voor de Opel Astra H, J en K',
    intro: 'De Astra is al sinds de jaren negentig te koop, en bij vrijwel elke generatie hoort een andere sleutel. Met het bouwjaar en het aantal knoppen komt u snel bij de goede uit.',
    sections: [
      {
        h2: 'Welke Astra heeft u?',
        blocks: [
          { type: 'table', head: ['Uw Astra', 'Knoppen', 'Wat wij hebben'], rows: [
            ['Astra H, 2004–2009', '2', 'behuizing voor klapsleutel, HU100-baard'],
            ['Astra J, 2010–2016', '2 of 3', 'complete klapsleutel; behuizing met 3 knoppen'],
            ['Astra K, vanaf 2017', '2', 'sleutelbehuizing met HU100-baard'],
            ['Oudere Astra', '2 of 3', 'behuizing zonder baard, u gebruikt uw eigen baard'],
          ] },
        ],
      },
      {
        h2: 'Astra H: meestal is de behuizing genoeg',
        blocks: [
          { type: 'p', text: 'Klapt de baard niet meer goed uit of zijn de knoppen ingedrukt? Vervang dan de behuizing en zet uw eigen printplaat over. De sleutel blijft bekend bij de auto.' },
        ],
      },
      {
        h2: 'Astra J: eerst knoppen tellen',
        blocks: [
          { type: 'p', text: 'Voor de Astra J bestaan klapsleutels met twee en met drie knoppen. De derde knop is meestal voor de achterklep. Neem hetzelfde aantal als u nu heeft, want de printplaat past alleen in een behuizing met evenveel knoppen. Beide complete sleutels werken op 433 MHz en moeten worden ingeleerd.' },
        ],
      },
      {
        h2: 'Astra K: let op het type sleutel',
        blocks: [
          { type: 'p', text: 'Voor de Astra K hebben wij twee behuizingen voor de gewone sleutel met baard. Ze verschillen van vorm; vergelijk uw sleutel met de foto. Heeft uw Astra een smart key, dan passen ze niet.' },
        ],
      },
      {
        h2: 'Oudere Astra: uw eigen baard blijft in gebruik',
        blocks: [
          { type: 'p', text: 'Voor oudere modellen hebben wij behuizingen zonder baard. Dat heeft een voordeel: u zet uw eigen, al gefreesde baard over. Er hoeft dan niets te worden gefreesd.' },
        ],
      },
    ],
    faq: [
      { q: 'Moet de nieuwe behuizing worden gefreesd?', a: 'Bij de klapsleutelbehuizing met HU100-baard wel: die baard is nog blanco. U kunt frezen op sleutelcode meebestellen. Bij de behuizing zonder baard is frezen niet nodig.' },
      { q: 'Mijn bouwjaar valt tussen twee generaties. Wat nu?', a: 'In een overgangsjaar kunnen twee typen zijn verkocht. Vergelijk uw sleutel met de foto of stuur ons uw kenteken, dan zoeken wij het uit.' },
    ],
    alsoFits: [
      'afstandsbediening-voor-opel-2-knoppen-ear110iop',
      'sleutelbehuizing-voor-opel-2-knoppen-08rc1op',
      'sleutelbehuizing-voor-opel-2-knoppen-51rc1op',
    ],
  },
  'mercedes-benz/vito': {
    title: 'Mercedes Vito sleutel of behuizing',
    description: 'Sleutel van uw Mercedes Vito kapot, leeg of kwijt? Lees wanneer een nieuwe behuizing genoeg is en wanneer u een complete sleutel nodig heeft.',
    h1: 'Sleutel voor de Mercedes-Benz Vito',
    intro: 'Een Vito is vaak een werkauto: de sleutel gaat de hele dag in en uit een broekzak, valt op de stoep en ligt tussen het gereedschap. Dat de buitenkant slijt, is dus normaal. Kijk eerst wat er echt kapot is, want het prijsverschil tussen een behuizing en een complete sleutel is bij Mercedes groot.',
    sections: [
      {
        h2: 'Stap 1: is de batterij leeg?',
        blocks: [
          { type: 'p', text: 'Moet u steeds dichter bij de bus staan, begin dan met de batterij. Voor de Vito 111 CDI/BlueTEC noemt de handleiding van Mercedes-Benz een CR2025 van 3 volt. Lees ook [hoe u de batterij van een Mercedes-sleutel vervangt](/advies/batterij-mercedes-sleutel-vervangen).' },
        ],
      },
      {
        h2: 'Stap 2: is alleen de behuizing stuk?',
        blocks: [
          { type: 'p', text: 'Werkt de sleutel nog, maar zijn de knoppen versleten of is de kast gebarsten? Dan zet u uw eigen printplaat over in een nieuwe behuizing met drie knoppen. Wij hebben er drie die volgens onze leverancier passen op de Vito van 2003 tot en met 2019. Vergelijk de vorm en het aantal knoppen met uw eigen sleutel.' },
          { type: 'p', text: 'Bewaar alle losse delen van de oude sleutel tot de nieuwe het doet. Zonder de originele elektronica start de bus niet.' },
        ],
      },
      {
        h2: 'Stap 3: is de sleutel kwijt of defect?',
        blocks: [
          { type: 'p', text: 'Dan heeft u een complete sleutel nodig. Bij Mercedes-Benz kan dat niet met een simpel trucje in de auto: de sleutel moet met speciale apparatuur voor úw Vito worden aangemaakt. Bestel daarom niet op gevoel. Stuur eerst uw kenteken en een foto, dan zeggen wij welke uitvoering bij uw bouwjaar hoort.' },
        ],
      },
      {
        h2: 'Vito voor de zaak?',
        blocks: [
          { type: 'p', text: 'Rijden er meerdere mensen met dezelfde bus, laat dan een reservesleutel maken zolang u nog een werkende sleutel heeft. Wachten tot de laatste sleutel weg is, maakt het werk lastiger.' },
        ],
      },
    ],
    faq: [
      { q: 'Op welke frequentie werkt de afstandsbediening van de Mercedes-Benz Vito?', a: 'Kijk eerst wat er bij uw huidige sleutel hoort; voor Europa is dat meestal 433 MHz. Op deze pagina staat ook een sleutel op 315 MHz. Die is bedoeld voor Amerikaanse auto\'s.' },
      { q: 'Komt er een monteur langs?', a: 'In Nederland kan dat: kies bij een complete sleutel voor "Monteur aan huis". In België leveren wij alleen het artikel.' },
    ],
  },
  'peugeot/207': {
    title: 'Peugeot 207 sleutel en behuizing',
    description: 'Klapsleutel van uw Peugeot 207 stuk? Zo ziet u of u een VA2- of HU83-baard heeft en of de batterij in de behuizing of op de printplaat zit.',
    h1: 'Peugeot 207: klapsleutel of behuizing vervangen',
    intro: 'Bij de Peugeot 207 is het makkelijk om de verkeerde behuizing te bestellen. Van buiten lijken ze sterk op elkaar, maar er zijn twee belangrijke verschillen. Controleer ze allebei voordat u bestelt.',
    sections: [
      {
        h2: 'Verschil 1: de baard (VA2 of HU83)',
        blocks: [
          { type: 'p', text: 'Op Peugeots uit deze jaren komen twee baardprofielen voor: VA2 en HU83. Een behuizing met de verkeerde baard past niet in uw slot, ook niet na het frezen. Leg uw sleutel naast de productfoto en vergelijk de vorm van het metaal. Twijfelt u, stuur dan een scherpe foto van beide kanten van de baard.' },
        ],
      },
      {
        h2: 'Verschil 2: waar zit de batterij?',
        blocks: [
          { type: 'p', text: 'Open uw oude sleutel en kijk hoe de batterij vastzit:' },
          { type: 'list', items: [
            '**Los in een vakje van de behuizing:** u heeft de uitvoering mét batterijvak nodig.',
            '**In een houder op de printplaat:** u heeft de uitvoering zónder batterijvak nodig.',
          ] },
          { type: 'p', text: 'Kiest u de verkeerde, dan krijgt de printplaat geen stroom of sluit de sleutel niet. Uw oude sleutel openmaken mag gerust. Open de níeuwe behuizing pas als u zeker weet dat het de goede is, want voor een geopende behuizing krijgt u geen geld terug.' },
        ],
      },
      {
        h2: 'Welke combinatie hebben wij?',
        blocks: [
          { type: 'table', head: ['Baard', 'Batterij', 'Knoppen'], rows: [
            ['HU83', 'vakje in de behuizing', '2'],
            ['HU83', 'op de printplaat', '2'],
            ['VA2', 'op de printplaat', '2'],
          ] },
          { type: 'p', text: 'Deze behuizingen zijn opgegeven voor de 207 van 2010 tot en met 2016. Is uw 207 ouder, vraag dan eerst na of hij past.' },
        ],
      },
      {
        h2: 'Complete sleutel nodig?',
        blocks: [
          { type: 'p', text: 'Is de oude sleutel kwijt, dan is een behuizing niet genoeg: u heeft een sleutel met nieuwe elektronica nodig, die wordt gefreesd en op de auto ingeleerd. Welke bij uw 207 hoort, hangt af van het bouwjaar en de baard. Stuur ons uw kenteken via WhatsApp, dan kijken wij wat mogelijk is.' },
        ],
      },
    ],
    faq: [
      { q: 'Mijn 207-sleutel heeft drie knoppen. Wat nu?', a: 'De behuizingen op deze pagina hebben twee knoppen en passen dan niet. Stuur ons een foto, dan zoeken wij de goede uitvoering.' },
      { q: 'De knoppen doen niets, maar de auto start wel. Wat is er aan de hand?', a: 'De transponder voor het starten heeft geen batterij nodig, de knoppen wel. Vervang daarom eerst de batterij en neem hetzelfde type als er nu in zit.' },
    ],
  },
  'fiat/panda': {
    title: 'Fiat Panda sleutelbehuizing, 2 of 3 knoppen',
    description: 'Klapsleutel van uw Fiat Panda versleten? Tel de knoppen, bekijk de baard en kies de juiste behuizing. Met uw eigen elektronica, zonder inleren.',
    h1: 'Klapsleutelbehuizing voor de Fiat Panda',
    intro: 'Voor de Panda hebben wij behuizingen met twee en met drie knoppen. Het aantal knoppen is hier het belangrijkste: een printplaat met twee knoppen werkt niet goed in een behuizing met drie, en andersom.',
    sections: [
      {
        h2: 'Twee knoppen',
        blocks: [
          { type: 'p', text: 'De behuizing met twee knoppen heeft een SIP22-baard, een profiel dat Fiat op veel modellen gebruikt. Onze leverancier noemt de Panda wel, maar geeft er geen bouwjaren bij. Vergelijk uw sleutel daarom extra goed met de foto, of laat ons even meekijken.' },
        ],
      },
      {
        h2: 'Drie knoppen (Panda 2011–2020)',
        blocks: [
          { type: 'p', text: 'Heeft u een Panda uit 2011 of later met een klapsleutel met drie knoppen, dan kunt u kiezen uit drie uitvoeringen. Ze zijn voor dezelfde auto\'s bedoeld, maar verschillen van vorm. Kies de behuizing waarvan de knoppen precies zo liggen als bij uw eigen sleutel.' },
        ],
      },
      {
        h2: 'Heeft uw Panda een sleutel zonder knoppen?',
        blocks: [
          { type: 'p', text: 'Niet elke Panda heeft een afstandsbediening. Bij een gewone sleutel zonder knoppen heeft u niets aan een klapsleutelbehuizing: er is geen printplaat om over te zetten. Breekt zo\'n sleutel, dan moet er een nieuwe sleutel worden gemaakt, met een chip die de auto herkent.' },
        ],
      },
      {
        h2: 'Uw Panda-sleutel laten bijmaken',
        blocks: [
          { type: 'p', text: 'Een complete Panda-sleutel met afstandsbediening staat nu niet in onze webshop. Wilt u er een sleutel bij of bent u er een kwijt, dan kan onze monteur in Nederland naar uw auto komen. Meer daarover leest u op onze pagina [Fiat-sleutel bijmaken](https://www.autosleutel24.nl/merken/fiat-autosleutel-bijmaken).' },
        ],
      },
    ],
    faq: [
      { q: 'Hoe lang duurt het overzetten?', a: 'Dat hangt af van uw handigheid. Neem er rustig de tijd voor, aan een goed verlichte tafel. Leg een witte doek neer: het transponderchipje is klein en valt makkelijk weg.' },
      { q: 'Kan ik mijn oude baard gebruiken?', a: 'Dat hangt af van uw sleutel en van de behuizing. Kunt u de baard niet overzetten, dan freest u de nieuwe op sleutelcode. Dat kunt u meebestellen.' },
    ],
  },
  'suzuki/swift': {
    title: 'Suzuki Swift sleutel of behuizing kopen',
    description: 'Sleutel voor uw Suzuki Swift: complete sleutel met 2 knoppen voor 2004–2010 of 2010–2015, of alleen een nieuwe behuizing. Zo kiest u goed.',
    h1: 'Suzuki Swift: sleutel met afstandsbediening of losse behuizing',
    intro: 'Alle Swift-sleutels in onze webshop hebben twee knoppen. Toch zijn ze niet hetzelfde: rond 2010 kwam er een nieuw model en veranderde ook de elektronica in de sleutel. Het bouwjaar is dus het eerste wat u nodig heeft.',
    sections: [
      {
        h2: 'Swift van 2004 tot en met 2010',
        blocks: [
          { type: 'p', text: 'Voor dit model hebben wij een complete sleutel met twee knoppen. Hij werkt op 433,92 MHz en heeft een HU133R-baard. Dezelfde sleutel is ook opgegeven voor onder meer de Splash en de SX4.' },
        ],
      },
      {
        h2: 'Swift van 2010 tot en met 2015',
        blocks: [
          { type: 'p', text: 'Voor het volgende model (type AZG) zijn er twee complete sleutels, allebei met twee knoppen op 434 MHz en een ID46-transponder. Kies de vorm die op uw huidige sleutel lijkt.' },
          { type: 'p', text: '**Let op:** de sleutel van het oude model werkt niet op het nieuwe, ook al past de baard misschien in het slot. De chip in de sleutel is anders.' },
        ],
      },
      {
        h2: 'Alleen de kast versleten?',
        blocks: [
          { type: 'p', text: 'Bij een vaste sleutel zijn het vooral de rubberen knoppen die het begeven. Een lege behuizing is dan de goedkoopste oplossing. Wij hebben twee varianten voor onder andere de Swift en de SX4. Leg uw sleutel ernaast en kies de vorm die overeenkomt. Voor oudere Suzuki\'s is er een aparte behuizing met SZ11R-baard.' },
        ],
      },
      {
        h2: 'Swift met startknop',
        blocks: [
          { type: 'p', text: 'Start u de auto met een knop, dan heeft u een smart key. Daarvoor is er een aparte behuizing, opgegeven voor de Swift van 2010 tot en met 2015. In zo\'n smart key zit een noodsleutel waarmee u het portier opent als de batterij leeg is. Bent u die kwijt, dan is hij ook los te koop. De auto starten kan met de noodsleutel niet.' },
        ],
      },
    ],
    faq: [
      { q: 'Moet een nieuwe sleutel voor de Suzuki Swift worden ingeleerd?', a: 'Ja. De auto start alleen met een sleutel die hij kent. Vervangt u alleen de behuizing en gebruikt u uw eigen elektronica, dan is inleren niet nodig.' },
      { q: 'Mijn Swift is uit 2010. Welke sleutel kies ik?', a: 'In dat jaar liepen het oude en het nieuwe model door elkaar. Stuur uw kenteken of een foto van de sleutel, dan kijken wij het na.' },
    ],
    alsoFits: [
      'afstandsbediening-voor-suzuki-2-knoppen-56r1su',
      'afstandsbediening-voor-suzuki-2-knoppen-57r1su',
    ],
  },
};
