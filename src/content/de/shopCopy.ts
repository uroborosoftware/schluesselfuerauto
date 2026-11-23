/**
 * Kategorie- und Markentexte für den deutschen Shop.
 *
 * Written for this market, not translated from the Dutch. The wording follows
 * measured German demand (Keyword Planner, CarKey24 account, Nov 2026):
 * Autoschlüssel 36,340/mo · Ersatzschlüssel 8,440 · nachmachen 59,310 cluster ·
 * Funkschlüssel 2,020 — while "Funkfernbedienung" (50) and "Schlüsselrohling"
 * (0) are near-unsearched and are avoided as head terms.
 *
 * Blade profiles (HU66, VA2, SIP22 …) are language-independent facts and stay
 * exactly as the catalogue carries them.
 *
 * No text here offers "Monteur vor Ort": the technicians drive out of Bussum
 * and that service is not on sale in Germany (market.unavailableServices).
 */
import type { PageCopy } from '../shopCopy';

const CHECK_FIRST =
  'Nicht sicher, welcher Schlüssel passt? Senden Sie uns ein Foto Ihres jetzigen Schlüssels über WhatsApp — wir suchen die richtige Artikelnummer für Sie heraus.';

const CUT_AND_LEARN =
  'Ein gefräster Schlüsselbart allein ergibt noch keinen fahrbereiten Schlüssel: Ohne Anlernen an die Wegfahrsperre öffnet er höchstens die Tür.';

export const CATEGORY_COPY_DE: Record<string, PageCopy> = {
  afstandsbedieningen: {
    intro:
      'Ein kompletter Autoschlüssel: Gehäuse, Elektronik und Schlüsselbart in einem. Für den Fall, dass Ihr Schlüssel verloren oder defekt ist — oder Sie einen Ersatzschlüssel möchten, solange der erste noch funktioniert.',
    sections: [
      {
        h2: 'Nach Frequenz, Tasten und Transponder auswählen',
        p: 'Ein Funkschlüssel passt nur, wenn drei Dinge zum Fahrzeug stimmen: die Frequenz (in Europa meist 433 MHz), die Anzahl der Tasten und der Transpondertyp. Alle drei stehen bei jedem Artikel. Auf Ihrem jetzigen Schlüssel oder im Bordbuch finden Sie sie wieder.',
      },
      {
        h2: 'Fräsen und anlernen',
        p: `Ein neuer Schlüssel muss auf Ihr Schloss gefräst und anschließend am Fahrzeug angelernt werden. ${CUT_AND_LEARN} Auf der Produktseite wählen Sie, ob wir fräsen oder ob Sie Ihren alten Schlüssel zum Übertragen der Elektronik einsenden.`,
      },
    ],
    faq: [
      { q: 'Funktioniert der Schlüssel sofort nach Erhalt?', a: `Nein. Der Bart muss gefräst und der Schlüssel am Fahrzeug angelernt werden. ${CUT_AND_LEARN}` },
      { q: 'Was ist der Unterschied zu einem Gehäuse?', a: 'Ein Gehäuse ist nur die Hülle. Ein Funkschlüssel ist der komplette Schlüssel samt Elektronik.' },
      { q: 'Woher weiß ich, welche Frequenz mein Auto hat?', a: CHECK_FIRST },
    ],
  },

  behuizingen: {
    intro:
      'Ein neues Schlüsselgehäuse, wenn die Tasten durchgescheuert sind, die Klappe gebrochen ist oder die Schale gerissen. Sie setzen Ihre eigene Elektronik um — das Fahrzeug muss dafür nicht neu programmiert werden.',
    sections: [
      {
        h2: 'Wann ein Gehäuse genügt',
        p: 'Wenn das Fahrzeug noch auf den Schlüssel reagiert, ist die Elektronik in Ordnung und nur die Hülle hinüber. Dann ist ein Gehäuse die mit Abstand günstigste Lösung. Reagiert gar nichts mehr, liegt es eher an Batterie oder Platine.',
      },
      {
        h2: 'Passend auswählen',
        p: 'Tastenanzahl, Bartprofil und Platinenform müssen übereinstimmen. Vergleichen Sie Ihren Schlüssel mit den Fotos im Artikel. Der mitgelieferte Bart ist ungefräst und wird auf Ihr Schloss gefräst.',
      },
    ],
    faq: [
      { q: 'Muss nach dem Gehäusetausch programmiert werden?', a: 'Nein, solange Sie Ihre eigene Platine und den Transponder übernehmen.' },
      { q: 'Ist ein Schlüsselbart dabei?', a: 'Meist ja, ungefräst. Er muss noch auf Ihr Schloss gefräst werden.' },
      { q: 'Welches Gehäuse passt zu meinem Schlüssel?', a: CHECK_FIRST },
    ],
  },

  'smart-keys': {
    intro:
      'Keyless-Schlüssel zum Einsteigen und Starten, ohne den Schlüssel herauszuholen. Das Fahrzeug erkennt ihn in der Nähe und gibt Türen und Startknopf frei.',
    sections: [
      {
        h2: 'Keyless erkennen',
        p: 'Ein Smart Key hat keinen sichtbaren Schlüsselbart und meist keinen Zündschlüssel — gestartet wird per Knopf. Im Gehäuse steckt fast immer ein mechanischer Notschlüssel für den Fall einer leeren Batterie.',
      },
      {
        h2: 'Anlernen ist Pflicht',
        p: 'Ein Smart Key lässt sich nicht kopieren; er wird am Fahrzeug angelernt. Weil Keyless-Schlüssel die teuerste Schlüsselart sind, lohnt sich ein Zweitschlüssel hier besonders — solange der erste noch funktioniert.',
      },
    ],
    faq: [
      { q: 'Was tun bei leerer Batterie?', a: 'Nahezu alle Fahrzeuge haben eine Notstartposition und einen mechanischen Notschlüssel im Gehäuse. Das Bordbuch nennt die Stelle.' },
      { q: 'Kann ein Smart Key kopiert werden?', a: 'Nein. Er wird am Fahrzeug angelernt, nicht kopiert.' },
      { q: 'Welcher Smart Key passt?', a: CHECK_FIRST },
    ],
  },

  transpondersleutels: {
    intro:
      'Schlüssel mit Transponderchip, ohne Fernbedienung. Der Chip wird von der Wegfahrsperre erkannt und gibt den Motorstart frei.',
    sections: [
      {
        h2: 'Wie der Transponder arbeitet',
        p: 'Der Chip im Schlüsselkopf hat keine eigene Batterie. Beim Starten wird er von einer Ringantenne mit Energie versorgt und antwortet mit seiner Kennung. Stimmt sie, startet der Motor.',
      },
      {
        h2: 'Fräsen und anlernen',
        p: `Der Transpondertyp muss zum Fahrzeug passen, und jeder neue Transponder wird am Fahrzeug angelernt. ${CUT_AND_LEARN}`,
      },
    ],
    faq: [
      { q: 'Funktioniert er mit leerer Batterie?', a: 'Der Transponder braucht keine Batterie — der Start funktioniert immer.' },
      { q: 'Kann der Chip kopiert werden?', a: 'Bei älteren, festcodierten Typen oft ja. Neuere Fahrzeuge müssen angelernt werden.' },
      { q: 'Welcher Transponderschlüssel passt?', a: CHECK_FIRST },
    ],
  },

  'sleutels-zonder-chip': {
    intro:
      'Autoschlüssel ohne Chip, für Fahrzeuge ohne Wegfahrsperre und als reiner Tür- oder Ersatzschlüssel. Nur fräsen, keine Programmierung.',
    sections: [
      {
        h2: 'Für welche Fahrzeuge',
        p: 'Ältere Fahrzeuge ohne Wegfahrsperre starten mit einem rein mechanischen Schlüssel. Hat Ihr Fahrzeug eine Wegfahrsperre, öffnet ein Schlüssel ohne Chip die Tür, startet den Motor aber nicht.',
      },
      {
        h2: 'Nur fräsen',
        p: 'Diese Schlüssel werden ausschließlich auf Ihr Schloss gefräst — nach Schlüsselcode oder nach dem vorhandenen Schlüssel als Muster. Es ist keine Elektronik verbaut und nichts anzulernen.',
      },
    ],
    faq: [
      { q: 'Startet er mein Auto?', a: 'Nur wenn Ihr Fahrzeug keine Wegfahrsperre hat. Sonst öffnet er die Tür, startet aber nicht.' },
      { q: 'Muss ich etwas programmieren lassen?', a: 'Nein, ein Schlüssel ohne Chip wird nur gefräst.' },
      { q: 'Welcher Schlüssel passt?', a: CHECK_FIRST },
    ],
  },

  sleutelbaarden: {
    intro:
      'Einzelne Schlüsselbärte, ungefräst. Für Klappschlüssel und Smart Keys, bei denen nur das Metallteil ersetzt werden muss.',
    sections: [
      {
        h2: 'Wann nur der Bart fehlt',
        p: 'Wenn die Elektronik arbeitet und nur der Bart verbogen, abgebrochen oder ausgeschlagen ist, genügt ein neuer Bart. Das Profil muss zu Ihrem Schloss passen.',
      },
      { h2: 'Fräsen', p: 'Der Bart wird ungefräst geliefert und auf Ihr Schloss gefräst — nach Schlüsselcode oder nach Ihrem vorhandenen Schlüssel als Muster.' },
    ],
    faq: [
      { q: 'Ist der Bart gefräst?', a: 'Nein, er wird ungefräst geliefert und auf Ihr Schloss gefräst.' },
      { q: 'Muss danach programmiert werden?', a: 'Nein. Am Bart ist keine Elektronik.' },
      { q: 'Welches Profil brauche ich?', a: CHECK_FIRST },
    ],
  },

  'universal-remotes': {
    intro:
      'Universalschlüssel von Xhorse, KeyDIY, Autel und anderen. Sie werden mit dem Programmiergerät der jeweiligen Marke auf das Fahrzeug gesetzt und arbeiten danach wie ein Originalschlüssel.',
    sections: [
      {
        h2: 'Für wen',
        p: 'Universalschlüssel richten sich an Schlüsseldienste und Werkstätten mit dem passenden Gerät. Ohne dieses Gerät lassen sie sich nicht auf ein Fahrzeug setzen.',
      },
      { h2: 'Nach Gerätemarke wählen', p: 'Jeder Universalschlüssel gehört zu einem System. Ein Xhorse-Schlüssel braucht ein Xhorse-Gerät, ein KeyDIY-Schlüssel ein KeyDIY-Gerät.' },
    ],
    faq: [
      { q: 'Kann ich den als Privatperson nutzen?', a: 'Nur mit dem passenden Programmiergerät. Ohne Gerät lässt sich der Schlüssel nicht auf das Fahrzeug setzen.' },
      { q: 'Passt jeder Universalschlüssel an jedes Auto?', a: 'Nein. Die Fahrzeugabdeckung hängt von Gerät und Software ab.' },
      { q: 'Welcher Universalschlüssel passt?', a: CHECK_FIRST },
    ],
  },

  printplaten: {
    intro:
      'Einzelne Platinen für Autoschlüssel — die Elektronik ohne Gehäuse. Für den Fall, dass das Gehäuse in Ordnung ist, die Elektronik aber nicht mehr arbeitet.',
    sections: [
      { h2: 'Wann die Platine die Ursache ist', p: 'Wenn eine frische Batterie nichts ändert und auch der Zweitschlüssel funktioniert, liegt es meist an der Platine: gebrochene Lötstellen, defekte Taster oder Feuchtigkeitsschäden.' },
      { h2: 'Passend auswählen', p: 'Frequenz, Tastenanzahl und Transpondertyp müssen übereinstimmen. Eine neue Platine wird am Fahrzeug angelernt.' },
    ],
    faq: [
      { q: 'Muss eine neue Platine angelernt werden?', a: 'Ja, sie trägt den Transponder und die Funkkennung.' },
      { q: 'Kann ich sie selbst einsetzen?', a: 'Meist ja. Gehäuse öffnen, Platine tauschen — angelernt wird danach am Fahrzeug.' },
      { q: 'Welche Platine passt?', a: CHECK_FIRST },
    ],
  },

  transponders: {
    intro: 'Einzelne Transponder — der Chip, den die Wegfahrsperre erkennt. Für neue Schlüssel und für Reparaturen.',
    sections: [
      { h2: 'Den richtigen Typ wählen', p: 'Transponder gibt es in festen und in wechselnden Codierungen. Der Typ muss zum Fahrzeug passen; ein falscher Chip wird nicht erkannt.' },
      { h2: 'Anlernen', p: 'Jeder neue Transponder wird am Fahrzeug in der Wegfahrsperre hinterlegt. Ohne diesen Schritt startet der Motor nicht.' },
    ],
    faq: [
      { q: 'Braucht ein Transponder eine Batterie?', a: 'Nein. Er wird vom Fahrzeug mit Energie versorgt.' },
      { q: 'Kann ich einen Transponder kopieren?', a: 'Bei festcodierten Typen oft ja, bei wechselndem Code nicht.' },
      { q: 'Welcher Transponder passt?', a: CHECK_FIRST },
    ],
  },

  noodsleutels: {
    intro: 'Mechanische Notschlüssel, wie sie in Smart Keys stecken. Öffnen die Tür, starten den Motor nicht.',
    sections: [
      { h2: 'Wofür er gedacht ist', p: 'Der Notschlüssel öffnet die Tür, wenn die Schlüsselbatterie leer ist oder die Funkstrecke ausfällt. Gestartet wird danach über die Notstartposition des Fahrzeugs.' },
      { h2: 'Fräsen', p: 'Auch der Notschlüssel wird auf Ihr Schloss gefräst — nach Schlüsselcode oder nach Muster.' },
    ],
    faq: [
      { q: 'Startet der Notschlüssel das Auto?', a: 'Nein, er öffnet nur die Tür. Zum Starten dient die Notstartposition.' },
      { q: 'Muss er programmiert werden?', a: 'Nein, er ist rein mechanisch.' },
      { q: 'Welcher Notschlüssel passt?', a: CHECK_FIRST },
    ],
  },

  batterijen: {
    intro: 'Knopfzellen für Autoschlüssel, nach Typ sortiert. Der häufigste Grund, warum eine Fernbedienung nicht mehr zuverlässig reagiert.',
    sections: [
      { h2: 'Den richtigen Typ finden', p: 'Der Typ steht auf der alten Zelle, zum Beispiel CR2032 oder CR2025. Öffnen Sie das Gehäuse vorsichtig an der Trennfuge und lesen Sie ihn ab.' },
      { h2: 'Nach dem Wechsel', p: 'In der Regel ist nichts anzulernen. Bei einigen Modellen muss die Fernbedienung einmal neu synchronisiert werden. Der Motorstart ist nie betroffen — der Transponder braucht keine Batterie.' },
    ],
    faq: [
      { q: 'Muss ich nach dem Batteriewechsel programmieren?', a: 'Meist nicht. Bei manchen Modellen ist eine einmalige Neusynchronisation nötig.' },
      { q: 'Startet das Auto mit leerer Batterie?', a: 'Ja. Der Transponder arbeitet ohne Batterie; nur die Fernbedienung fällt aus.' },
      { q: 'Welche Batterie brauche ich?', a: CHECK_FIRST },
    ],
  },

  accessoires: {
    intro: 'Zubehör für Schlüsselarbeiten: Adapter, Kabel, Emulatoren und Werkstattbedarf für Schlüsseldienste und Werkstätten.',
    sections: [
      { h2: 'Nach Gerätemarke', p: 'Das Zubehör ist nach System sortiert — Xhorse, Zed-FULL, Autel und OBDSTAR. Adapter und Kabel sind in der Regel nicht zwischen Systemen austauschbar.' },
      { h2: 'Für den Fachhandel', p: 'Diese Artikel richten sich an Betriebe mit entsprechender Ausrüstung, nicht an Fahrzeughalter.' },
    ],
    faq: [
      { q: 'Passt das Zubehör an mein Gerät?', a: 'Nur innerhalb desselben Systems. Prüfen Sie Marke und Modell Ihres Geräts.' },
      { q: 'Verkaufen Sie auch an Privatpersonen?', a: 'Ja, aber ohne das passende Gerät lässt sich dieses Zubehör nicht sinnvoll einsetzen.' },
      { q: 'Welches Zubehör brauche ich?', a: CHECK_FIRST },
    ],
  },

  programmeerapparatuur: {
    intro: 'Programmiergeräte zum Auslesen und Anlernen von Autoschlüsseln. Für Schlüsseldienste, Werkstätten und Fachbetriebe.',
    sections: [
      { h2: 'Was ein Gerät leisten muss', p: 'Entscheidend sind Fahrzeugabdeckung, Update-Politik und ob Schlüssel ohne vorhandenen Zweitschlüssel angelernt werden können. Diese Angaben stehen beim Artikel.' },
      { h2: 'Für den Fachhandel', p: 'Programmiergeräte sind Werkstattausrüstung. Für einen einzelnen Schlüssel lohnt die Anschaffung nicht.' },
    ],
    faq: [
      { q: 'Welches Gerät deckt mein Fahrzeug ab?', a: 'Die Abdeckung unterscheidet sich je Gerät und Softwarestand. Die Angaben stehen beim jeweiligen Artikel.' },
      { q: 'Sind Updates enthalten?', a: 'Das hängt vom Hersteller ab und ist beim Artikel vermerkt.' },
      { q: 'Welches Gerät passt zu mir?', a: CHECK_FIRST },
    ],
  },

  gereedschap: {
    intro: 'Handwerkzeug für Schlüsselarbeiten: Öffnungswerkzeug, Fräser, Schraubendreher und Werkstattbedarf.',
    sections: [
      { h2: 'Für die Werkstatt', p: 'Werkzeug zum Öffnen von Schlüsselgehäusen, zum Fräsen von Bärten und für die Arbeit an Platinen.' },
      { h2: 'Qualität', p: 'Schlüsselgehäuse brechen leicht. Passendes Werkzeug kostet weniger als das Gehäuse, das sonst dabei zu Bruch geht.' },
    ],
    faq: [
      { q: 'Brauche ich Spezialwerkzeug für einen Batteriewechsel?', a: 'Meist genügt ein Kunststoffhebel. Ein Schraubendreher verkratzt das Gehäuse.' },
      { q: 'Verkaufen Sie an Privatpersonen?', a: 'Ja.' },
      { q: 'Welches Werkzeug brauche ich?', a: CHECK_FIRST },
    ],
  },

  motorsleutels: {
    intro: 'Schlüssel für Motorrad und Roller — mit und ohne Transponder, je nach Maschine.',
    sections: [
      { h2: 'Mit oder ohne Chip', p: 'Neuere Maschinen haben eine Wegfahrsperre und brauchen einen Transponder. Ältere Modelle kommen mit einem rein mechanischen Schlüssel aus.' },
      { h2: 'Fräsen', p: 'Der Bart wird auf Ihr Schloss gefräst — nach Schlüsselcode oder nach Muster.' },
    ],
    faq: [
      { q: 'Hat mein Motorrad eine Wegfahrsperre?', a: 'Wenn die Maschine nur mit dem Originalschlüssel startet und eine Kontrollleuchte im Display erscheint, in der Regel ja.' },
      { q: 'Muss ein Motorradschlüssel angelernt werden?', a: 'Nur wenn ein Transponder verbaut ist.' },
      { q: 'Welcher Schlüssel passt?', a: CHECK_FIRST },
    ],
  },
};

const brand = (make: string, blades: string, extra: string): PageCopy => ({
  intro: `Autoschlüssel, Gehäuse, Funkschlüssel und Ersatzteile für ${make}. Filtern Sie unten nach Typ und Tastenanzahl, oder suchen Sie nach der Artikelnummer Ihres jetzigen Schlüssels.`,
  sections: [
    {
      h2: `Welchen ${make}-Schlüssel habe ich?`,
      p: `${make}-Schlüssel unterscheiden sich nach Modell und Baujahr. ${blades} Achten Sie beim Artikel auf Frequenz, Tastenanzahl und Transponder und vergleichen Sie diese mit Ihrem jetzigen Schlüssel.`,
    },
    { h2: 'Reparieren oder ersetzen', p: extra },
  ],
  faq: [
    {
      q: `Muss ein neuer ${make}-Schlüssel programmiert werden?`,
      a: 'Ein kompletter Schlüssel oder Funkschlüssel ja. Ein neues Gehäuse nicht, solange Sie die Elektronik aus Ihrem alten Schlüssel übernehmen.',
    },
    {
      q: 'Können Sie den Schlüssel fräsen?',
      a: `Ja. Auf der Produktseite wählen Sie, ob wir nach Schlüsselcode fräsen oder ob Sie Ihren alten Schlüssel zum Übertragen der Elektronik einsenden. ${CUT_AND_LEARN} Das Anlernen findet am Fahrzeug statt.`,
    },
    { q: `Welcher ${make}-Schlüssel passt an mein Auto?`, a: CHECK_FIRST },
  ],
});

const SHELL =
  'Ist nur die Hülle verschlissen oder gebrochen, ist ein neues Gehäuse die günstigste Lösung: Sie setzen die Platine um und das Fahrzeug muss nicht neu programmiert werden. Funktioniert der Schlüssel selbst nicht mehr, oder ist er verloren, wählen Sie einen kompletten Funkschlüssel.';

export const BRAND_COPY_DE: Record<string, PageCopy> = {
  Volkswagen: brand('Volkswagen', 'Viele Volkswagen-Klappschlüssel nutzen das HU66-Profil; ältere Modelle oft einen ID48-Transponder.', SHELL),
  Audi: brand('Audi', 'Ältere Audi-Klappschlüssel nutzen meist das HU66-Profil, neuere Modelle haben einen Smart Key.', SHELL),
  Seat: brand('Seat', 'Seat teilt viele Schlüssel mit Volkswagen, häufig mit dem HU66-Profil.', SHELL),
  'Škoda': brand('Škoda', 'Škoda teilt viele Schlüssel mit Volkswagen, häufig mit HU66-Profil und ID48-Transponder.', SHELL),
  Opel: brand('Opel', 'Opel-Schlüssel nutzen unter anderem die Profile HU100, HU43 und HU46, je nach Modell und Baujahr.', SHELL),
  Renault: brand('Renault', 'Viele Renault-Schlüssel haben das VA2-Profil; bei Clio, Mégane und Scénic kommt auch die Schlüsselkarte vor.', SHELL),
  Dacia: brand('Dacia', 'Dacia teilt viele Schlüssel mit Renault, häufig mit dem VA2-Profil.', SHELL),
  Peugeot: brand('Peugeot', 'Peugeot-Schlüssel nutzen oft die Profile HU83, SIP22 oder VA2.', SHELL),
  'Citroën': brand('Citroën', 'Citroën teilt viele Schlüssel mit Peugeot, mit den Profilen HU83, SIP22 oder VA2.', SHELL),
  Ford: brand('Ford', 'Ford-Schlüssel nutzen häufig das HU101-Profil; ältere Modelle auch FO21.', SHELL),
  Fiat: brand('Fiat', 'Viele Fiat-Schlüssel nutzen das SIP22-Profil.', SHELL),
  Toyota: brand('Toyota', 'Toyota nutzt unter anderem die Profile TOY43, TOY48 und TOY49, bei neueren Modellen Smart Keys mit Notschlüssel.', SHELL),
  Lexus: brand('Lexus', 'Lexus teilt viele Schlüssel mit Toyota, meist als Smart Key mit Notschlüssel.', SHELL),
  BMW: brand('BMW', 'BMW-Schlüssel nutzen unter anderem die Profile HU92 und HU100R; neuere Modelle haben einen Smart Key mit Notschlüssel.', SHELL),
  Mini: brand('Mini', 'Mini-Schlüssel sind mit BMW verwandt, unter anderem mit dem HU92- oder HU100R-Profil.', SHELL),
  'Mercedes-Benz': brand('Mercedes-Benz', 'Mercedes-Benz nutzt unter anderem das HU64-Profil; viele Modelle haben einen Schlüssel mit Infrarotfunktion.', SHELL),
  Kia: brand('Kia', 'Kia-Schlüssel unterscheiden sich stark je Modell, unter anderem mit den Profilen HYN17, TOY48 und KIA8.', SHELL),
  Hyundai: brand('Hyundai', 'Hyundai-Schlüssel nutzen unter anderem die Profile TOY48 und HYN17; neuere Modelle haben einen Smart Key mit Notschlüssel.', SHELL),
  Nissan: brand('Nissan', 'Nissan-Schlüssel nutzen unter anderem die Profile NSN14 und DAT17.', SHELL),
  Honda: brand('Honda', 'Honda-Schlüssel nutzen häufig das HON66-Profil.', SHELL),
  Mazda: brand('Mazda', 'Mazda-Schlüssel nutzen unter anderem die Profile MAZ24 und MAZ13.', SHELL),
  Suzuki: brand('Suzuki', 'Suzuki-Schlüssel nutzen unter anderem die Profile SZ11 und HU133.', SHELL),
  Volvo: brand('Volvo', 'Volvo-Schlüssel nutzen unter anderem das HU101-Profil; neuere Modelle haben einen Smart Key.', SHELL),
};
