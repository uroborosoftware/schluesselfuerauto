/*
 * Advice articles for the market this build serves.
 *
 * The Dutch and German sets are NOT translations of each other. Each is
 * written against its own market's measured search demand, and the slugs
 * differ because the URL has to match the question being asked — a German
 * reader searches "autoschlüssel verloren was tun", not "autosleutel kwijt".
 *
 * Call sites import ADVIES and adviceBySlug from here; the Dutch set is below,
 * the German one in ./de/advies.ts.
 */
import { MARKET_ID } from '@/config/market';
import { ADVIES_DE } from './de/advies';
import { SERVICE_SURCHARGE } from '@/lib/services';
import { formatPrice, SHIPPING_COST, FREE_SHIPPING_FROM } from '@/lib/money';

/* In p, list and steps text, **bold** and [link](/path) are rendered; see ContentBlocks. */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'steps'; items: { title?: string; text: string }[] }
  | { type: 'tip'; text: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  /*
   * The live "vanaf" price per category, filled in by the article page from
   * the catalogue itself. Hardcoding those four numbers here would make this
   * file the one place in the shop where a price can go stale without anyone
   * noticing, on the page whose whole job is to answer "wat kost het".
   */
  | { type: 'prices' };

export interface AdviceArticle {
  slug: string;
  title: string;
  /** Under 60 characters, for the <title>. */
  seoTitle: string;
  description: string;
  intro: string;
  sections: { h2: string; blocks: Block[] }[];
  faq: { q: string; a: string }[];
  /** Where to go next in the shop. */
  links: { href: string; label: string }[];
  /** URL slugs to show on the shelf; without it the first linked category fills it. */
  products?: string[];
  updated: string;
}

/** The Dutch set, kept here at the Dutch repo's own path so its next version merges cleanly. */
const ADVIES_NL: AdviceArticle[] = [
  {
    slug: 'welke-autosleutel-heb-ik',
    title: 'Welke autosleutel heb ik? Zo herkent u uw sleutel in 4 stappen',
    seoTitle: 'Welke autosleutel heb ik? Herken uw sleutel',
    description: 'Klapsleutel, smart key, transpondersleutel of sleutelkaart? In 4 stappen weet u welke autosleutel u heeft en welk onderdeel u nodig heeft.',
    intro: 'Een nieuwe sleutel of behuizing bestellen begint met één vraag: wat voor sleutel heeft u eigenlijk? Met vier simpele controles weet u het, ook zonder technische kennis.',
    updated: '2026-10-22',
    sections: [
      {
        h2: 'Stap 1: hoe start u de auto?',
        blocks: [
          { type: 'p', text: 'Steekt u de sleutel in het contactslot en draait u hem om, dan heeft u een gewone sleutel met transponder, al dan niet met afstandsbediening. Start u met een knop op het dashboard terwijl de sleutel in uw zak blijft, dan heeft u een smart key (keyless).' },
        ],
      },
      {
        h2: 'Stap 2: welke vorm heeft de sleutel?',
        blocks: [
          { type: 'list', items: [
            'Vaste sleutel: de baard zit vast aan de kop. Soms zitten er knoppen in de kop, soms niet.',
            'Klapsleutel: de baard klapt met een knop uit de behuizing.',
            'Smart key: een platte afstandsbediening zonder zichtbare baard. Er zit bijna altijd een kleine noodsleutel in.',
            'Sleutelkaart: een platte kaart, vooral bij Renault. U steekt hem in een gleuf of houdt hem in uw zak.',
          ] },
        ],
      },
      {
        h2: 'Stap 3: tel de knoppen',
        blocks: [
          { type: 'p', text: 'Twee knoppen (open en dicht) komt het meest voor. Een derde knop is meestal de kofferbak, soms een paniekknop. Neem altijd een behuizing of afstandsbediening met hetzelfde aantal knoppen: de printplaat in uw sleutel heeft vaste plekken voor de knoppen.' },
        ],
      },
      {
        h2: 'Stap 4: bekijk de sleutelbaard',
        blocks: [
          { type: 'p', text: 'De baard is het metalen deel dat in het slot gaat. Er zijn twee hoofdsoorten: een baard met inkepingen aan de zijkant, en een vlakke baard met een golvende groef in het midden (een zogenaamde binnenfrees of laserbaard). Elk profiel heeft een naam, zoals HU66, HU101, VA2 of SIP22. Die naam staat bij al onze artikelen.' },
          { type: 'tip', text: 'Leg uw sleutel naast de foto bij het artikel. Komen vorm, knoppen en baard overeen, dan zit u goed.' },
        ],
      },
      {
        h2: 'Frequentie en transponder: alleen nodig bij een complete sleutel',
        blocks: [
          { type: 'p', text: 'Bestelt u alleen een behuizing, dan neemt u de elektronica uit uw oude sleutel mee en zijn frequentie en transponder al goed. Bestelt u een complete afstandsbediening, dan moeten ook de frequentie (meestal 433 of 434 MHz in Europa) en het type transponder kloppen. Die gegevens vindt u vaak op de printplaat in de sleutel, of wij zoeken ze voor u op via uw kenteken.' },
        ],
      },
    ],
    faq: [
      { q: 'Kan ik zelf zien welke transponder in mijn sleutel zit?', a: 'Soms staat het type op de chip of de printplaat, maar vaak niet. Het eenvoudigst is zoeken op kenteken, of een foto van uw sleutel via WhatsApp sturen.' },
      { q: 'Wat als ik twijfel tussen twee modellen?', a: 'Stuur ons een foto van de voor- en achterkant van uw sleutel. Wij zoeken het juiste artikel voor u op, gratis.' },
    ],
    links: [
      { href: '/categorie/behuizingen', label: 'Sleutelbehuizingen' },
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/smart-keys', label: 'Smart keys' },
    ],
  },
  {
    slug: 'transponder-uitgelegd',
    title: 'Transponder uitgelegd: waarom uw autosleutel een chip heeft',
    seoTitle: 'Transponder in de autosleutel uitgelegd',
    description: 'Wat is een transponder, waarom start de auto niet zonder, en wat betekent dat voor een nieuwe sleutel of behuizing? Uitleg in gewone taal.',
    intro: 'In vrijwel elke autosleutel zit een klein chipje: de transponder. Zonder dat chipje start de auto niet, ook al past de sleutel perfect in het slot. Zo werkt het.',
    updated: '2026-10-22',
    sections: [
      {
        h2: 'Wat doet een transponder?',
        blocks: [
          { type: 'p', text: 'De transponder hoort bij de startonderbreker (immobilizer) van uw auto. Als u het contact aanzet, zendt een spoeltje rond het contactslot een signaal. De chip in uw sleutel antwoordt met een code. Klopt die code, dan mag de motor starten. Sinds eind jaren negentig hebben nieuwe auto\'s in Europa standaard zo\'n startonderbreker.' },
          { type: 'p', text: 'De transponder heeft geen batterij nodig: hij haalt zijn energie uit het signaal van de auto. Daarom start de auto ook met een lege sleutelbatterij, alleen de afstandsbediening werkt dan niet meer.' },
        ],
      },
      {
        h2: 'Soorten transponders',
        blocks: [
          { type: 'list', items: [
            'Vaste code: oudere chips met een vaste code, zoals ID13 en ID33. Te kopiëren.',
            'Versleuteld (crypto): de auto en de sleutel stellen elkaar een vraag die alleen de juiste sleutel kan beantwoorden. Bijvoorbeeld ID46 (Hitag2), ID48 (Megamos Crypto) en de nieuwere Hitag-AES chips.',
            'Ingebouwd op de printplaat: bij veel moderne afstandsbedieningen zit de transponder niet als los glazen chipje in de behuizing, maar op de printplaat zelf.',
          ] },
        ],
      },
      {
        h2: 'Wat betekent dit voor een nieuwe sleutel?',
        blocks: [
          { type: 'p', text: 'Een nieuwe sleutel met een lege transponder moet aan uw auto worden geleerd (inleren). Dat gaat via de diagnose-aansluiting met speciale apparatuur. Alleen een nieuwe baard frezen is dus niet genoeg om te kunnen starten.' },
          { type: 'p', text: 'Vervangt u alleen de behuizing, dan neemt u de transponder uit uw oude sleutel mee. Zit hij als los chipje in de oude behuizing, vergeet hem dan niet over te zetten: zonder chip start de auto niet.' },
          { type: 'tip', text: 'Auto opent wel met de afstandsbediening, maar start niet? Dan ligt het vrijwel altijd aan de transponder: vergeten over te zetten, beschadigd of niet ingeleerd.' },
        ],
      },
    ],
    faq: [
      { q: 'Kan ik een transponder zelf inleren?', a: 'Bij sommige oudere auto\'s kan dat met een procedure en twee werkende sleutels. Bij de meeste auto\'s is diagnoseapparatuur nodig. Kies dan bij het artikel voor "Monteur aan huis".' },
      { q: 'Werkt mijn auto met een sleutel zonder chip?', a: 'U kunt er de deuren mee openen, maar starten lukt niet bij een auto met startonderbreker.' },
    ],
    links: [
      { href: '/categorie/transpondersleutels', label: 'Transpondersleutels' },
      { href: '/categorie/transponders', label: 'Losse transponders' },
    ],
  },
  {
    slug: 'sleutelbehuizing-vervangen',
    title: 'Sleutelbehuizing vervangen: zo zet u de elektronica over',
    seoTitle: 'Sleutelbehuizing vervangen: stap voor stap',
    description: 'Versleten of kapotte autosleutel? Met een nieuwe behuizing en uw eigen elektronica heeft u weer een sleutel als nieuw. Zo doet u het zelf, stap voor stap.',
    intro: 'Is de buitenkant van uw sleutel kapot maar werkt de elektronica nog, dan is een nieuwe behuizing de voordeligste oplossing. U zet de printplaat, de batterij en zo nodig de transponder over.',
    updated: '2026-10-22',
    sections: [
      {
        h2: 'Wat heeft u nodig?',
        blocks: [
          { type: 'list', items: [
            'De nieuwe behuizing met hetzelfde aantal knoppen en dezelfde baard',
            'Een klein platte schroevendraaier of een plastic wigje',
            'Eventueel een nieuwe batterij (vaak CR2032 of CR2025)',
          ] },
        ],
      },
      {
        h2: 'Stap voor stap',
        blocks: [
          { type: 'steps', items: [
            { title: 'Open de oude sleutel', text: 'Zoek de naad tussen de twee helften. Bij klapsleutels zit vaak een klein schroefje bij het scharnier. Wrik voorzichtig open, zonder de printplaat te raken.' },
            { title: 'Haal de printplaat eruit', text: 'Pak hem aan de zijkanten vast, niet aan de knopjes. Maak een foto zodat u weet hoe alles lag.' },
            { title: 'Zoek de transponder', text: 'Zit er een los glazen of zwart chipje in de oude behuizing? Zet dat op dezelfde plek in de nieuwe behuizing. Zonder chip start de auto niet.' },
            { title: 'Zet alles over', text: 'Leg de printplaat in de nieuwe behuizing, plaats de batterij met de plus-kant zoals in de oude sleutel en klik de helften dicht.' },
            { title: 'De baard', text: 'Een nieuwe behuizing heeft een ongefreesde baard. Laat die frezen op uw sleutelcode, of zet de oude baard over als dat bij uw model kan.' },
            { title: 'Testen', text: 'Probeer openen, sluiten en starten. Werkt starten niet, controleer dan of de transponder is meegegaan.' },
          ] },
          { type: 'tip', text: 'Geen zin om het zelf te doen? Kies bij de behuizing voor "Elektronica overzetten": u stuurt uw oude sleutel op en wij doen het.' },
        ],
      },
    ],
    faq: [
      { q: 'Moet de sleutel opnieuw ingeleerd worden na een nieuwe behuizing?', a: 'Nee. U gebruikt uw eigen elektronica en transponder, dus de auto kent de sleutel al.' },
      { q: 'Kan ik de oude baard overzetten?', a: 'Bij sommige klapsleutels wel, met een klein pinnetje. Bij veel modellen is frezen op sleutelcode de nettere oplossing.' },
    ],
    links: [
      { href: '/categorie/behuizingen', label: 'Alle sleutelbehuizingen' },
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
    ],
  },
  {
    slug: 'batterij-autosleutel-vervangen',
    title: 'Batterij van uw autosleutel vervangen: welke heeft u nodig?',
    seoTitle: 'Batterij autosleutel vervangen: welke type?',
    description: 'Reageert uw afstandsbediening slecht? Vaak is alleen de batterij leeg. Zo vindt u het juiste type (CR2032, CR2025, CR2016) en vervangt u hem zelf.',
    intro: 'Moet u steeds dichter bij de auto staan voordat hij opengaat? Dan is de batterij van uw sleutel waarschijnlijk bijna leeg. Vervangen kost een paar minuten.',
    updated: '2026-10-22',
    sections: [
      {
        h2: 'Welke batterij zit erin?',
        blocks: [
          { type: 'p', text: 'De meeste autosleutels gebruiken een knoopcel. Het type staat op de batterij zelf.' },
          { type: 'list', items: [
            'CR2032: de meest gebruikte, 3,2 mm dik',
            'CR2025: dunner (2,5 mm), vaak in slanke afstandsbedieningen',
            'CR2016: nog dunner (1,6 mm)',
            'CR1620 en CR1616: kleinere cellen in compacte sleutels',
          ] },
          { type: 'tip', text: 'Neem altijd hetzelfde type. Een dikkere batterij past niet; een dunnere kan los zitten en contact verliezen.' },
        ],
      },
      {
        h2: 'Zo vervangt u de batterij',
        blocks: [
          { type: 'steps', items: [
            { title: 'Open de sleutel', text: 'Bij smart keys haalt u eerst de noodsleutel eruit; de opening geeft vaak toegang tot de naad.' },
            { title: 'Let op de plus-kant', text: 'Kijk hoe de oude batterij ligt voordat u hem eruit haalt.' },
            { title: 'Plaats de nieuwe', text: 'Raak de batterij zo min mogelijk met uw vingers aan en klik de sleutel dicht.' },
          ] },
        ],
      },
      {
        h2: 'Batterij leeg en u wilt nu starten?',
        blocks: [
          { type: 'p', text: 'Bij een sleutel die u in het contactslot draait, start de auto ook met een lege batterij: de transponder heeft geen batterij nodig. Bij veel auto\'s met startknop houdt u de sleutel tegen de startknop of tegen een gemarkeerde plek; zie het instructieboekje van uw auto.' },
        ],
      },
    ],
    faq: [
      { q: 'Moet de sleutel opnieuw ingeleerd worden na een nieuwe batterij?', a: 'Bij de meeste auto\'s niet. Een enkel model vraagt om de knoppen even in te drukken naast de auto; het instructieboekje zegt het als dat nodig is.' },
      { q: 'Hoe lang gaat een sleutelbatterij mee?', a: 'Meestal enkele jaren. Bij smart keys gaat hij sneller leeg, omdat de sleutel steeds met de auto communiceert.' },
    ],
    links: [
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
    ],
  },
  {
    slug: 'batterij-mercedes-sleutel-vervangen',
    title: 'Batterij van uw Mercedes-sleutel vervangen',
    seoTitle: 'Batterij Mercedes sleutel vervangen: CR2025 of CR2032?',
    description: 'Batterij van uw Mercedes-sleutel leeg? Zo opent u de sleutel met de noodsleutel en zo weet u of er een CR2025 of een CR2032 in hoort.',
    intro: 'Reageert uw Mercedes pas als u vlak naast het portier staat? Dan is de batterij van de sleutel waarschijnlijk bijna leeg. Vervangen kunt u zelf, zonder gereedschap: de metalen noodsleutel die in de sleutel zit, is uw gereedschap.',
    updated: '2026-12-15',
    sections: [
      {
        h2: 'Welke batterij heeft u nodig?',
        blocks: [
          { type: 'p', text: 'Dat verschilt per sleutel. In handleidingen van Mercedes-Benz komen wij twee typen tegen:' },
          { type: 'list', items: [
            '**CR2025**, bijvoorbeeld in de handleiding van de C 240 uit 2004, de SLK 350 uit 2007 en de Vito 111 CDI/BlueTEC;',
            '**CR2032**, bijvoorbeeld in de handleiding van de EQS SUV uit 2025.',
          ] },
          { type: 'p', text: 'Beide zijn 3 volt en even breed, maar de CR2032 is dikker. Ze zijn dus niet zomaar te verwisselen. Open daarom eerst de sleutel en lees het nummer op de oude batterij. In sommige oudere sleutels zitten **twee** batterijen. Vervang die altijd tegelijk.' },
        ],
      },
      {
        h2: 'Zo doet u het',
        blocks: [
          { type: 'steps', items: [
            { text: 'Schuif het knopje op de sleutel opzij en trek de metalen noodsleutel eruit.' },
            { text: 'Druk de noodsleutel in de opening die nu vrijkomt. Bij de ene sleutel springt het klepje open, bij de andere komt er een batterijhouder los die u uit de sleutel trekt. Houd het klepje niet dicht met uw vingers.' },
            { text: 'Kijk hoe de batterij ligt en haal hem eruit. Zit hij vast, tik de sleutel dan zachtjes tegen uw handpalm.' },
            { text: 'Leg de nieuwe batterij erin met de plus naar boven. Pak hem vast met een schone, pluisvrije doek.' },
            { text: 'Sluit het klepje of schuif de houder terug tot hij vastklikt. Steek de noodsleutel terug.' },
            { text: 'Probeer alle knoppen bij de auto.' },
          ] },
          { type: 'p', text: 'Gaat het klepje niet open, forceer dan niets. Sommige sleutels openen net iets anders; het instructieboekje van uw auto laat het zien.' },
        ],
      },
      {
        h2: 'Nieuwe batterij, maar de sleutel doet het nog steeds niet goed',
        blocks: [
          { type: 'p', text: 'Controleer eerst of de batterij goed ligt en het juiste type is. Daarna zijn er twee mogelijkheden:' },
          { type: 'list', items: [
            '**De knoppen zijn versleten of de kast is gebarsten.** Dan helpt een nieuwe behuizing. Uw eigen elektronica gaat erin over, dus de auto blijft de sleutel herkennen.',
            '**De sleutel reageert nergens meer op.** Dan is de elektronica waarschijnlijk defect. Stuur ons een foto en uw kenteken, dan zoeken wij uit welke sleutel u nodig heeft.',
          ] },
        ],
      },
      {
        h2: 'Veilig',
        blocks: [
          { type: 'p', text: 'Houd knoopcellen weg bij kinderen. Heeft iemand er een ingeslikt, zoek dan meteen medische hulp. Lege batterijen horen bij het klein chemisch afval of in de inzamelbak in de winkel.' },
        ],
      },
    ],
    faq: [
      { q: 'Moet een Mercedes-sleutel opnieuw worden ingeleerd na een nieuwe batterij?', a: 'Bij vrijwel alle auto\'s niet. De gegevens van uw auto blijven in de sleutel staan, ook zonder batterij.' },
      { q: 'Mag ik een CR2032 gebruiken in plaats van een CR2025?', a: 'Nee, neem het type dat erin zat. De CR2032 is dikker, waardoor het klepje of de houder klem kan gaan zitten.' },
    ],
    links: [
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
      { href: '/merk/mercedes-benz', label: 'Sleutels en behuizingen voor Mercedes-Benz' },
    ],
    products: [
      'cr2025-lithium-knoopcelbatterij-3-v-2520cr',
      'cr2032-lithium-knoopcelbatterij-3-v-3220cr',
      'sleutelbehuizing-voor-mercedes-benz-3-knoppen-10rc1bz',
      'sleutelbehuizing-voor-mercedes-benz-3-knoppen-15rc1bz',
    ],
  },
  {
    slug: 'batterij-bmw-sleutel-vervangen',
    title: 'Batterij van uw BMW-sleutel vervangen',
    seoTitle: 'BMW sleutel batterij vervangen: welke batterij?',
    description: 'BMW-sleutel leeg? Zie aan de vorm van uw sleutel of er een CR2032, CR2450 of oplaadbare batterij in zit, en vervang hem zelf in 6 stappen.',
    intro: 'BMW heeft door de jaren heen heel verschillende sleutels gemaakt, met verschillende batterijen. Ga daarom niet alleen af op het model van uw auto, maar kijk naar de sleutel in uw hand.',
    updated: '2026-12-15',
    sections: [
      {
        h2: 'Eerst: kan de batterij er wel uit?',
        blocks: [
          { type: 'p', text: 'Niet bij elke BMW-sleutel. Sommige oudere sleutels hebben een **oplaadbare** batterij. Die laadt op tijdens het rijden, als de sleutel in de gleuf van de auto zit. Is zo\'n batterij na jaren versleten, dan zit er geen klepje op de sleutel en is vervangen een precies werkje. Koop in dat geval geen losse knoopcel, maar stuur ons een foto van de sleutel.' },
        ],
      },
      {
        h2: 'Welke batterij hoort erin?',
        blocks: [
          { type: 'list', items: [
            '**CR2032:** deze noemt de handleiding van de BMW X1 (F48).',
            '**CR2450:** deze hoort bij de smart key met vier knoppen die wij verkopen voor onder meer de 1-serie F20 en de 3-serie F30. Deze batterij is groter en dikker dan een CR2032.',
          ] },
          { type: 'p', text: 'U ziet het: twee BMW\'s van ongeveer dezelfde leeftijd kunnen een andere batterij hebben. Het nummer op de oude batterij geeft de doorslag. Bestel pas als u dat nummer heeft gelezen.' },
        ],
      },
      {
        h2: 'Batterij vervangen bij een smart key',
        blocks: [
          { type: 'steps', items: [
            { text: 'Haal de metalen noodsleutel uit de sleutel.' },
            { text: 'Zet de punt van de noodsleutel onder de rand van het batterijklepje.' },
            { text: 'Wip het klepje rustig omhoog.' },
            { text: 'Druk de oude batterij met een puntig voorwerp opzij en til hem eruit.' },
            { text: 'Leg de nieuwe batterij erin met de plus naar boven.' },
            { text: 'Druk het klepje dicht en schuif de noodsleutel terug tot hij klikt.' },
          ] },
          { type: 'p', text: 'Deze volgorde komt uit de handleiding van de X1. Ziet uw sleutel er anders uit, volg dan het instructieboekje van uw eigen BMW.' },
        ],
      },
      {
        h2: 'Klepje kwijt, knoppen versleten of kast gebroken?',
        blocks: [
          { type: 'p', text: 'Dan hoeft u niet meteen een hele sleutel te kopen. Voor de smart key met vier knoppen van de 5-serie en X3 (2010–2013) hebben wij een losse behuizing. U zet uw eigen printplaat over en hoeft niets in te leren. Voor oudere BMW\'s met twee knoppen is er een aparte behuizing.' },
          { type: 'p', text: 'Is de sleutel kwijt of de elektronica stuk, dan is er een complete smart key met vier knoppen voor veel modellen uit de F-serie. Die moet op uw auto worden ingeleerd.' },
        ],
      },
      {
        h2: 'Let op met kleine kinderen',
        blocks: [
          { type: 'p', text: 'Een knoopcel is levensgevaarlijk als een kind hem inslikt. Ruim de oude batterij direct op en lever hem in bij een inzamelpunt. Bel bij inslikken meteen een arts.' },
        ],
      },
    ],
    faq: [
      { q: 'Mijn BMW meldt dat de sleutelbatterij bijna leeg is. Hoe lang kan ik nog rijden?', a: 'Dat is niet precies te zeggen. Vervang de batterij zodra u de melding ziet, dan staat u niet onverwacht voor een dichte auto.' },
      { q: 'Verliest een BMW-sleutel zonder batterij zijn koppeling met de auto?', a: 'Normaal niet. De koppeling staat in de sleutel zelf opgeslagen en blijft bewaard als de batterij er even uit is.' },
    ],
    links: [
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
      { href: '/merk/bmw', label: 'Sleutels en behuizingen voor BMW' },
    ],
    products: [
      'cr2032-lithium-knoopcelbatterij-3-v-3220cr',
      'cr2450-lithium-knoopcelbatterij-3-v-5024cr',
      'sleutelbehuizing-voor-bmw-4-knoppen-07rc1bm',
      'sleutelbehuizing-voor-bmw-2-knoppen-06rc1bm',
      'smart-key-voor-bmw-4-knoppen-ear109ibm',
    ],
  },
  {
    slug: 'batterij-kia-sleutel-vervangen',
    title: 'Batterij van uw Kia-sleutel vervangen',
    seoTitle: 'Kia sleutel batterij vervangen: CR2032 of CR2450',
    description: 'Welke batterij zit er in uw Kia-sleutel? Vaak een CR2032, in sommige nieuwere smart keys een CR2450. Zo controleert en vervangt u hem zelf.',
    intro: 'Kia beschrijft de batterijwissel stap voor stap in het instructieboekje. U heeft er alleen een dun, plat stukje gereedschap voor nodig. Let vooral op het type batterij, want dat verschilt per sleutel.',
    updated: '2026-12-15',
    sections: [
      {
        h2: 'CR2032 of CR2450?',
        blocks: [
          { type: 'p', text: 'In de handleidingen van Kia staan twee typen:' },
          { type: 'list', items: [
            '**CR2032 (3 volt):** in gewone afstandsbedieningen en klapsleutels, en ook in een deel van de smart keys.',
            '**CR2450:** in een deel van de nieuwere smart keys.',
          ] },
          { type: 'p', text: 'De CR2450 is duidelijk groter: 24,5 millimeter breed in plaats van 20. Een CR2032 blijft in zo\'n sleutel los liggen en maakt geen goed contact. Volgens Kia kan een verkeerde batterij ervoor zorgen dat de smart key niet werkt. Lees dus het nummer op uw oude batterij, of zoek het op in het instructieboekje van uw model.' },
        ],
      },
      {
        h2: 'Smart key openen',
        blocks: [
          { type: 'steps', items: [
            { text: 'Haal de mechanische noodsleutel eruit als uw smart key die heeft.' },
            { text: 'Steek een dun, plat gereedschap in de gleuf aan de rand.' },
            { text: 'Wrik het deksel rustig los. Draai niet door als het stroef gaat, maar probeer een ander punt van de rand.' },
            { text: 'Neem de oude batterij eruit en kijk welke kant boven lag.' },
            { text: 'Plaats de nieuwe batterij precies zo. Ligt hij verkeerd om, dan werkt de sleutel niet.' },
            { text: 'Druk het deksel rondom dicht, tot u geen kier meer ziet.' },
          ] },
        ],
      },
      {
        h2: 'Klapsleutel openen',
        blocks: [
          { type: 'p', text: 'Klap de baard uit. Het batterijklepje zit in de behuizing en gaat open met hetzelfde platte gereedschap. Daarna werkt het net als bij de smart key.' },
        ],
      },
      {
        h2: 'Vocht en vallen: twee andere oorzaken',
        blocks: [
          { type: 'p', text: 'Kia waarschuwt dat een smart key slecht kan gaan werken door vocht of statische elektriciteit. Is uw sleutel in de was geweest of in een plas gevallen, dan lost een nieuwe batterij het vaak niet op.' },
          { type: 'p', text: 'Is alleen de buitenkant stuk, bijvoorbeeld na een val, dan kunt u de behuizing vervangen. Voor de smart key met drie knoppen van de Sportage en Sorento van 2012 tot en met 2015 hebben wij een passende behuizing. Heeft u een andere Kia, stuur dan een foto van uw sleutel. Dan kijken wij welke behuizing dezelfde vorm heeft.' },
          { type: 'p', text: 'Voor de Sportage van 2016 tot en met 2019 hebben wij ook complete sleutels. Die moeten op de auto worden ingeleerd.' },
        ],
      },
      {
        h2: 'Knoopcel ingeslikt? Meteen hulp zoeken',
        blocks: [
          { type: 'p', text: 'Kia waarschuwt in het instructieboekje dat een ingeslikte knoopcel al binnen twee uur ernstig letsel kan geven. Wacht niet af en bel direct een arts of het noodnummer.' },
        ],
      },
    ],
    faq: [
      { q: 'Kan ik de batterij voor mijn Kia-sleutel bij jullie bestellen?', a: 'Ja, de CR2032 en de CR2450 staan allebei in de webshop. De levertijd is 3 tot 5 werkdagen. Is uw sleutel nu helemaal leeg, dan bent u met een batterij uit een winkel in de buurt sneller geholpen.' },
      { q: 'Moet ik na het vervangen van de sleutelbatterij naar de Kia-dealer?', a: 'Meestal niet. Blijft de auto melden dat hij de sleutel niet vindt, terwijl de nieuwe batterij goed ligt, dan is er waarschijnlijk iets anders aan de hand.' },
    ],
    links: [
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
      { href: '/merk/kia', label: 'Sleutels en behuizingen voor Kia' },
    ],
    products: [
      'cr2032-lithium-knoopcelbatterij-3-v-3220cr',
      'cr2450-lithium-knoopcelbatterij-3-v-5024cr',
      'sleutelbehuizing-voor-kia-3-knoppen-05rc1ki',
      'afstandsbediening-voor-kia-3-knoppen-06r1ki',
      'afstandsbediening-voor-kia-sportage-3-knoppen-05r1ki',
    ],
  },
  {
    slug: 'frequentie-433-of-315-mhz',
    title: '433 of 315 MHz? De frequentie van uw autosleutel uitgelegd',
    seoTitle: 'Autosleutel frequentie: 433 of 315 MHz?',
    description: 'Waarom de frequentie van een afstandsbediening moet kloppen, wat 433 en 315 MHz betekenen en hoe u de frequentie van uw sleutel vindt.',
    intro: 'Een afstandsbediening stuurt een radiosignaal naar de auto. Werkt de nieuwe sleutel niet op dezelfde frequentie als uw auto, dan reageert de auto niet, hoe goed de sleutel verder ook past.',
    updated: '2026-10-22',
    sections: [
      {
        h2: 'Welke frequenties zijn er?',
        blocks: [
          { type: 'list', items: [
            '433 MHz (ook wel 433,92 of 434 MHz): de standaard voor auto\'s die in Europa zijn verkocht',
            '315 MHz: gebruikelijk bij auto\'s voor de Amerikaanse en sommige Aziatische markten, en dus bij sommige importauto\'s',
            '868 MHz: bij een klein aantal nieuwere modellen',
          ] },
        ],
      },
      {
        h2: 'Hoe vindt u de frequentie?',
        blocks: [
          { type: 'list', items: [
            'Op de printplaat in de sleutel staat soms 433 of 315, of op het kristal 433.92',
            'Bij al onze afstandsbedieningen staat de frequentie in de titel en de specificaties',
            'Twijfelt u, zoek dan op kenteken of stuur ons een foto van de printplaat',
          ] },
          { type: 'tip', text: 'Niet alleen de frequentie moet kloppen, ook de modulatie (ASK of FSK). Bij twee sleutels met dezelfde frequentie kan de ene wel werken en de andere niet. Kies daarom het artikel voor uw model, niet alleen op frequentie.' },
        ],
      },
    ],
    faq: [
      { q: 'Werkt een 434 MHz sleutel op een auto met 433 MHz?', a: 'Ja, dat is in de praktijk dezelfde band (433,92 MHz). Fabrikanten schrijven het verschillend op.' },
      { q: 'Mijn auto is een import uit de VS. Welke frequentie heb ik nodig?', a: 'Waarschijnlijk 315 MHz. Controleer het op de printplaat van uw huidige sleutel of vraag het ons.' },
    ],
    links: [
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/universal-remotes', label: 'Universele sleutels' },
    ],
  },
  {
    slug: 'autosleutel-kwijt-wat-nu',
    title: 'Autosleutel kwijt: wat nu? Stappenplan en kosten',
    seoTitle: 'Autosleutel kwijt? Stappenplan en kosten',
    description: 'Alle sleutels van uw auto kwijt, of nog één over? Wat u direct doet, wat een nieuwe sleutel kost en waarom u de oude sleutel laat wissen.',
    intro: 'Een kwijtgeraakte autosleutel is vervelend, maar bijna altijd op te lossen zonder de auto naar de dealer te slepen. Wat u moet doen hangt af van één vraag: heeft u nog een werkende sleutel?',
    updated: '2026-10-22',
    sections: [
      { h2: 'Nog één werkende sleutel over', blocks: [
        { type: 'p', text: 'Dan is het eenvoudig en het goedkoopst: er wordt een extra sleutel bijgemaakt. De nieuwe sleutel wordt gefreesd en aan de auto geleerd, terwijl de bestaande sleutel blijft werken. Wacht hier niet mee: als ook de laatste sleutel kwijtraakt, wordt het duurder.' },
      ] },
      { h2: 'Alle sleutels kwijt', blocks: [
        { type: 'steps', items: [
          { title: 'Zoek gericht', text: 'Jaszakken, tassen, de auto zelf (als die open is), werk en de plek waar u het laatst reed. Een smart key ligt vaak nog in de auto.' },
          { title: 'Gestolen? Doe aangifte', text: 'Bij diefstal samen met papieren of adres: doe aangifte en laat de verloren sleutel uit de auto wissen, zodat hij de auto niet meer opent of start.' },
          { title: 'Laat een nieuwe sleutel maken', text: 'De monteur bepaalt de sleutelcode door het slot te decoderen, of u vraagt de code met uw kenteken op bij de dealer. Daarna freest hij een nieuwe sleutel en leert hem aan de auto. Dit kan meestal ter plekke, de auto hoeft niet weg.' },
          { title: 'Laat meteen een reservesleutel maken', text: 'Een tweede sleutel tegelijk maken kost veel minder dan later opnieuw beginnen.' },
        ] },
      ] },
      { h2: 'Wat kost een nieuwe autosleutel?', blocks: [
        { type: 'p', text: 'Dat hangt af van het type sleutel en of er nog een werkende sleutel is. Een sleutel zonder chip is goedkoop; een transpondersleutel of afstandsbediening moet ook worden ingeleerd; een smart key is het duurst. Bij de dealer betaalt u vaak meerdere honderden euro\'s en wacht u dagen. In onze webshop koopt u het onderdeel en kiest u zelf: frezen, elektronica overzetten of een monteur aan huis.' },
        { type: 'tip', text: 'Zet uw sleutel niet bij uw adres aan een sleutelbos met naamlabel. Een losse sleutel zonder adres is voor een vinder waardeloos.' },
      ] },
    ],
    faq: [
      { q: 'Kan een nieuwe sleutel worden gemaakt zonder de oude?', a: 'Ja. De sleutelcode komt van de security card, van de dealer (die mag hem voor de eigenaar opzoeken) of door het slot te decoderen; daarna wordt de nieuwe sleutel aan de auto geleerd. Uit het kenteken alleen is de code niet af te leiden.' },
      { q: 'Werkt de verloren sleutel daarna nog?', a: 'Bij het inleren kunnen alle oude sleutels uit de auto worden gewist. Dan opent en start de verloren sleutel de auto niet meer.' },
      { q: 'Moet de auto naar de dealer?', a: 'Meestal niet. Een mobiele monteur met diagnoseapparatuur kan de sleutel ter plekke maken en inleren.' },
    ],
    links: [
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/smart-keys', label: 'Smart keys' },
      { href: '/categorie/transpondersleutels', label: 'Transpondersleutels' },
    ],
  },
  {
    slug: 'autosleutel-inleren-programmeren',
    title: 'Autosleutel inleren of programmeren: hoe werkt het?',
    seoTitle: 'Autosleutel inleren of programmeren uitgelegd',
    description: 'Waarom een nieuwe autosleutel moet worden ingeleerd, hoe dat gaat, hoe lang het duurt en wanneer het niet nodig is.',
    intro: 'Een nieuwe afstandsbediening of transpondersleutel past misschien in het slot, maar de auto kent hem nog niet. Inleren (programmeren) is de stap waarmee de auto de sleutel accepteert.',
    updated: '2026-10-22',
    sections: [
      { h2: 'Wat gebeurt er bij inleren?', blocks: [
        { type: 'p', text: 'Via de diagnose-aansluiting (OBD) onder het dashboard wordt de code van de nieuwe sleutel opgeslagen in de startonderbreker en, bij een afstandsbediening, in de centrale vergrendeling. Bij sommige auto\'s moet daarvoor eerst een pincode of beveiligingscode worden uitgelezen.' },
        { type: 'p', text: 'Het duurt meestal tussen tien minuten en een uur, afhankelijk van merk en model.' },
      ] },
      { h2: 'Wanneer is inleren nodig?', blocks: [
        { type: 'list', items: [
          'Nieuwe complete afstandsbediening: ja',
          'Nieuwe smart key: ja',
          'Nieuwe transpondersleutel of losse transponder: ja',
          'Nieuwe printplaat: ja',
          'Alleen een nieuwe behuizing met uw eigen elektronica: nee',
          'Alleen een nieuwe batterij: bij vrijwel alle auto\'s nee',
          'Sleutel zonder chip: nee, alleen frezen',
        ] },
      ] },
      { h2: 'Kan ik het zelf?', blocks: [
        { type: 'p', text: 'Bij een beperkt aantal oudere auto\'s bestaat een procedure met het contactslot en een of twee werkende sleutels. Bij de meeste auto\'s is professionele apparatuur nodig. Kies bij een sleutel in onze webshop voor "Monteur aan huis": die freest en leert de sleutel bij u in.' },
      ] },
    ],
    faq: [
      { q: 'Kan elke sleutel worden ingeleerd?', a: 'Alleen een sleutel met de juiste transponder en frequentie voor uw auto. Daarom staan chip en frequentie bij elk artikel.' },
      { q: 'Blijven mijn andere sleutels werken?', a: 'Meestal wel, tenzij u ze bewust laat wissen, bijvoorbeeld omdat er één is gestolen.' },
    ],
    links: [
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/smart-keys', label: 'Smart keys' },
    ],
  },
  {
    slug: 'afstandsbediening-auto-werkt-niet',
    title: 'Afstandsbediening van de auto werkt niet: 6 oorzaken',
    seoTitle: 'Afstandsbediening auto werkt niet? 6 oorzaken',
    description: 'Gaat de auto niet meer open met de afstandsbediening? Van lege batterij tot kapotte microschakelaar: zo vindt u de oorzaak en de oplossing.',
    intro: 'Een afstandsbediening die het niet meer doet, is in de meeste gevallen met een klein onderdeel te repareren. Loop deze oorzaken van boven naar beneden af.',
    updated: '2026-10-22',
    sections: [
      { h2: 'De oorzaken, van vaak naar zelden', blocks: [
        { type: 'steps', items: [
          { title: 'Lege batterij', text: 'Bereik wordt steeds kleiner, of een lampje knippert zwak. Vervang de knoopcel (meestal CR2032 of CR2025).' },
          { title: 'Versleten knopjes of microschakelaar', text: 'Eén knop werkt niet of alleen als u hard drukt. Een nieuwe behuizing met nieuwe rubbers lost het vaak op.' },
          { title: 'Losgeraakte batterijcontacten', text: 'Na een val werkt de sleutel soms wel, soms niet. Contacten of soldeerpunten op de printplaat zijn los.' },
          { title: 'Waterschade', text: 'Na de wasmachine: batterij eruit, laten drogen. Corrosie op de printplaat betekent vaak een nieuwe printplaat of sleutel.' },
          { title: 'Sleutel is uit de auto gevallen', text: 'Na een batterijwissel bij sommige merken: de knoppen moeten opnieuw worden gesynchroniseerd (zie instructieboekje).' },
          { title: 'Probleem in de auto', text: 'Werkt ook de reservesleutel niet? Dan ligt het aan de auto (accu, ontvanger of vergrendeling), niet aan de sleutel.' },
        ] },
        { type: 'tip', text: 'Test altijd eerst de reservesleutel. Werkt die wel, dan zit het probleem in uw sleutel; werkt die ook niet, dan in de auto.' },
      ] },
    ],
    faq: [
      { q: 'De auto gaat open maar start niet. Wat nu?', a: 'Dan ligt het meestal aan de transponder: los, beschadigd of na een nieuwe behuizing vergeten over te zetten.' },
      { q: 'Is repareren goedkoper dan een nieuwe sleutel?', a: 'Vaak wel. Een batterij of behuizing kost een fractie van een nieuwe afstandsbediening die ook ingeleerd moet worden.' },
    ],
    links: [
      { href: '/categorie/batterijen', label: 'Sleutelbatterijen' },
      { href: '/categorie/behuizingen', label: 'Sleutelbehuizingen' },
      { href: '/categorie/printplaten', label: 'Printplaten' },
    ],
  },
  {
    slug: 'reservesleutel-laten-maken',
    title: 'Reservesleutel voor de auto laten maken: zo werkt het',
    seoTitle: 'Reservesleutel auto laten maken',
    description: 'Waarom een tweede autosleutel slim is, wat het kost ten opzichte van alle sleutels kwijt, en hoe u er een laat maken.',
    intro: 'Veel tweedehands auto\'s worden met maar één sleutel verkocht. Zolang die werkt merkt u niets, maar raakt hij kwijt, dan wordt een nieuwe sleutel ineens een stuk ingewikkelder.',
    updated: '2026-10-22',
    sections: [
      { h2: 'Waarom nu, en niet pas als hij kwijt is', blocks: [
        { type: 'p', text: 'Met een werkende sleutel kan een nieuwe sleutel eenvoudig worden bijgeleerd. Zijn alle sleutels kwijt, dan moet de sleutelcode eerst worden bepaald en moet de auto soms worden geopend zonder schade. Dat kost meer tijd en geld.' },
      ] },
      { h2: 'Zo laat u een reservesleutel maken', blocks: [
        { type: 'steps', items: [
          { title: 'Kies het juiste onderdeel', text: 'Zoek op kenteken, of vergelijk vorm, knoppen en baard met uw huidige sleutel.' },
          { title: 'Kies de dienst', text: 'Frezen op sleutelcode, of een monteur aan huis die freest en inleert.' },
          { title: 'Inleren', text: 'De nieuwe sleutel wordt aan de auto geleerd. Uw bestaande sleutel blijft werken.' },
        ] },
      ] },
    ],
    faq: [
      { q: 'Kan ik een reservesleutel zonder chip laten maken?', a: 'Alleen voor auto\'s zonder startonderbreker. Bij een auto met startonderbreker opent zo\'n sleutel het portier maar start hij de motor niet.' },
    ],
    links: [
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/transpondersleutels', label: 'Transpondersleutels' },
    ],
  },
  {
    slug: 'smart-key-keyless-uitgelegd',
    title: 'Smart key en keyless entry: hoe het werkt en wat u moet weten',
    seoTitle: 'Smart key en keyless entry uitgelegd',
    description: 'Hoe een smart key werkt, wat u doet bij een lege batterij, hoe u zich beschermt tegen diefstal met een relay-aanval en wat een nieuwe kost.',
    intro: 'Met een smart key blijft de sleutel in uw zak: de auto merkt dat hij dichtbij is, opent de deur en start met een knop. Handig, maar er zijn een paar dingen om te weten.',
    updated: '2026-10-22',
    sections: [
      { h2: 'Hoe werkt het?', blocks: [
        { type: 'p', text: 'De auto zendt via antennes in deuren en interieur een zwak signaal uit. De smart key antwoordt met een versleutelde code. Klopt die en is de sleutel dichtbij genoeg, dan gaat de deur open of start de auto.' },
      ] },
      { h2: 'Batterij leeg', blocks: [
        { type: 'p', text: 'In bijna elke smart key zit een noodsleutel waarmee u het portier opent. Starten lukt meestal door de sleutel tegen de startknop of tegen een gemarkeerde plek te houden. Het instructieboekje noemt de juiste plek.' },
      ] },
      { h2: 'Diefstal met een relay-aanval', blocks: [
        { type: 'p', text: 'Dieven kunnen het signaal van een smart key in huis doorgeven aan de auto op de oprit. Bescherm u door de sleutel niet bij de voordeur te bewaren, een afschermend etui (Faraday-zakje) te gebruiken, of keyless entry uit te zetten als uw auto dat toestaat.' },
      ] },
    ],
    faq: [
      { q: 'Moet een nieuwe smart key worden ingeleerd?', a: 'Ja, altijd, met diagnoseapparatuur. De noodsleutel erin wordt op uw sleutelcode gefreesd.' },
      { q: 'Kan ik alleen de behuizing van mijn smart key vervangen?', a: 'Bij veel modellen wel. U zet de printplaat over en de auto hoeft de sleutel niet opnieuw te leren.' },
    ],
    links: [
      { href: '/categorie/smart-keys', label: 'Smart keys' },
      { href: '/categorie/noodsleutels', label: 'Noodsleutels' },
      { href: '/categorie/behuizingen', label: 'Behuizingen' },
    ],
  },
  {
    slug: 'klapsleutel-kapot-repareren',
    title: 'Klapsleutel kapot: scharnier, baard of knoppen repareren',
    seoTitle: 'Klapsleutel kapot? Zo repareert u hem',
    description: 'Klapt de baard niet meer uit, zit hij los of is de behuizing gebroken? Welke onderdelen u nodig heeft om een klapsleutel te repareren.',
    intro: 'Bij een klapsleutel gaat vooral het scharnier stuk: de baard klapt niet meer uit of zit los. Meestal is de elektronica nog prima en is alleen de behuizing of de baard aan vervanging toe.',
    updated: '2026-10-22',
    sections: [
      { h2: 'Wat is er kapot?', blocks: [
        { type: 'list', items: [
          'Baard klapt niet uit of blijft niet staan: veer of scharnierpen versleten. Oplossing: nieuwe behuizing.',
          'Baard afgebroken: nieuwe ongefreesde baard, gefreesd op uw sleutelcode.',
          'Knoppen versleten of gescheurd: nieuwe behuizing met nieuwe rubbers.',
          'Behuizing gebroken: nieuwe behuizing, elektronica overzetten.',
        ] },
      ] },
      { h2: 'Zelf doen of laten doen', blocks: [
        { type: 'p', text: 'De elektronica overzetten kunt u met een klein schroevendraaiertje zelf (zie ons stappenplan). De baard moet worden gefreesd op uw sleutelcode; dat doen wij als u "Frezen op sleutelcode" kiest. Liever alles laten doen? Kies "Elektronica overzetten" en stuur uw oude sleutel op.' },
      ] },
    ],
    faq: [
      { q: 'Kan ik de oude baard in de nieuwe behuizing zetten?', a: 'Bij sommige modellen wel, met een pinnetje. Vaak is frezen op sleutelcode netter, omdat de oude baard ook versleten is.' },
    ],
    links: [
      { href: '/categorie/behuizingen', label: 'Behuizingen' },
      { href: '/categorie/sleutelbaarden', label: 'Sleutelbaarden' },
    ],
  },
  {
    slug: 'kosten-nieuwe-autosleutel',
    title: 'Wat kost een nieuwe autosleutel? Prijzen per type',
    seoTitle: 'Wat kost een nieuwe autosleutel? Prijzen 2026',
    description: 'Wat kost een nieuwe autosleutel? Actuele vanafprijzen per soort sleutel, de prijs van frezen, overzetten en programmeren, en wat wij van u nodig hebben.',
    intro: 'De prijs van een nieuwe autosleutel loopt sterk uiteen. Drie dingen bepalen hem: het type sleutel, of hij moet worden ingeleerd, en of u nog een werkende sleutel heeft.',
    updated: '2026-11-13',
    sections: [
      { h2: 'Waar de prijs van afhangt', blocks: [
        { type: 'list', items: [
          'Type: sleutel zonder chip < transpondersleutel < afstandsbediening < smart key',
          'Werk: alleen frezen, of ook inleren met diagnoseapparatuur',
          'Situatie: bijmaken met een werkende sleutel is goedkoper dan alle sleutels kwijt',
          'Origineel of vervangend: een dealersleutel kost meestal een veelvoud van een vervangende sleutel met dezelfde functies',
        ] },
      ] },
      { h2: 'Wat kost een autosleutel in deze webshop?', blocks: [
        { type: 'p', text: 'Dit is wat er op dit moment op voorraad ligt, per soort, van het goedkoopste tot het duurste artikel. Onderin het bereik vindt u losse baarden en blanco sleutels, bovenin complete smart keys. Alle bedragen zijn inclusief btw.' },
        { type: 'prices' },
        { type: 'p', text: `Verzenden kost ${formatPrice(SHIPPING_COST)} en is gratis vanaf ${formatPrice(FREE_SHIPPING_FROM)}.` },
      ] },
      { h2: 'Wat kost het bewerken van de sleutel?', blocks: [
        { type: 'p', text: 'Een sleutel uit de doos is nog geen werkende sleutel. Frezen, overzetten en programmeren zijn aparte handelingen; u kiest ze aan bij het artikel en betaalt ze eenmalig per bestelregel, niet per sleutel.' },
        { type: 'table', head: ['Dienst', 'Wat wij doen', 'Prijs'], rows: [
          ['Alleen product', 'U ontvangt het artikel zoals het is', 'Geen meerprijs'],
          ['Frezen op sleutelcode', 'Wij frezen de baard op uw sleutelcode en sturen hem op', formatPrice(SERVICE_SURCHARGE.cut_only)],
          ['Elektronica overzetten', 'U stuurt uw oude sleutel op, wij zetten de elektronica over', formatPrice(SERVICE_SURCHARGE.send_in)],
          ['Frezen + overzetten', 'Allebei: twee aparte handelingen, dus twee prijzen', formatPrice(SERVICE_SURCHARGE.cut_and_send)],
          ['Monteur aan huis', 'De monteur komt naar uw auto, freest en programmeert ter plaatse', formatPrice(SERVICE_SURCHARGE.mobile_tech)],
        ] },
        { type: 'tip', text: 'Een gefreesde sleutel is nog geen werkende sleutel. De baard opent het portier; de motor start pas als de transponder is ingeleerd op de startonderbreker van uw auto, en dat gebeurt altijd aan de auto zelf. Frezen en programmeren zijn twee aparte klussen.' },
      ] },
      { h2: 'Wat hebben wij van u nodig?', blocks: [
        { type: 'p', text: 'Laat u de baard frezen, dan hebben wij een code nodig die bij uw auto hoort. Houd daarom het volgende bij de hand:' },
        { type: 'list', items: [
          'Uw sleutelcode. Zonder code kunnen wij niet frezen; uit uw kenteken is hij niet af te leiden.',
          'De security card die bij de autopapieren hoort: daar staat de sleutelcode op. Meestal ligt die in het handschoenenkastje.',
          'Heeft u die kaart niet meer? Bel de dealer van uw merk met uw kenteken erbij; zij mogen de code voor de eigenaar opzoeken.',
          'Kiest u voor elektronica overzetten, dan stuurt u uw oude sleutel naar ons op. Het adres krijgt u na uw bestelling.',
          'Komt de monteur bij u langs, houd dan uw legitimatiebewijs en het kentekenbewijs klaar.',
        ] },
        { type: 'tip', text: 'Een kenteken is geen sleutelcode. Met uw kenteken zoeken wij op welke sleutelbaard, chip en frequentie uw auto nodig heeft — dat bepaalt welke sleutel past. De code zelf staat niet in het kentekenregister en kunnen wij ook niet van een foto aflezen: die komt van de security card, van de dealer, of door het slot te laten decoderen bij een van onze partners in Amsterdam, Utrecht, Den Haag, Alkmaar of Apeldoorn.' },
      ] },
      { h2: 'Besparen', blocks: [
        { type: 'p', text: 'Werkt de elektronica nog en is alleen de buitenkant kapot? Dan is een nieuwe behuizing veruit de goedkoopste oplossing: u houdt uw eigen chip en afstandsbediening, dus er hoeft niets geprogrammeerd te worden. Bij een lege batterij is een knoopcel genoeg.' },
      ] },
    ],
    faq: [
      { q: 'Is een vervangende sleutel even goed als een originele?', a: 'Functioneel doet hij hetzelfde: openen, sluiten en starten. Het verschil zit vooral in prijs en soms in de afwerking.' },
      { q: 'Kan ik een autosleutel bestellen op kenteken?', a: 'Ja. Met uw kenteken zoeken wij merk, model, bouwjaar en de juiste sleutelbaard, chip en frequentie op, zodat u de sleutel bestelt die past. Let op: uw kenteken is geen sleutelcode. Om de baard te frezen hebben wij de code van de security card of van de dealer nodig.' },
      { q: 'Is een gefreesde sleutel meteen een werkende sleutel?', a: 'Nee. De gefreesde baard opent het portier, maar de motor start pas als de transponder is ingeleerd op de startonderbreker. Dat kan alleen aan de auto zelf: met een monteur aan huis, of bij een van onze partners.' },
      { q: 'Wat kost frezen en programmeren?', a: `Frezen op sleutelcode kost ${formatPrice(SERVICE_SURCHARGE.cut_only)}, elektronica overzetten ${formatPrice(SERVICE_SURCHARGE.send_in)} en een monteur aan huis die ter plaatse freest en programmeert ${formatPrice(SERVICE_SURCHARGE.mobile_tech)}. Die bedragen gelden per bestelregel, niet per sleutel.` },
    ],
    links: [
      { href: '/categorie/behuizingen', label: 'Behuizingen' },
      { href: '/categorie/afstandsbedieningen', label: 'Autosleutels met afstandsbediening' },
      { href: '/categorie/smart-keys', label: 'Smart keys' },
    ],
  },
];

export const ADVIES: AdviceArticle[] = MARKET_ID === 'de' ? ADVIES_DE : ADVIES_NL;

export const adviceBySlug = (slug: string) => ADVIES.find((a) => a.slug === slug);
