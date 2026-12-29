import type { CrewRole } from '../crew-roles'

/** What a member of the ship's company tells after the introduction: every line in turn, round and round. */
export interface CrewScript {
  /** Lines with the placeholders {name}, {title}, {island} and {player}. */
  readonly lines: readonly string[]
  /** Start with a different line for every listener, as a storyteller does; instructions always start at the top. */
  readonly rambling?: true
}

/** What each member of the ship's company says the first time a player talks to it. */
export const crewIntroductions: Readonly<Record<CrewRole, string>> = {
  captain: 'Ah, {player}! Tritt näher, die Brücke beißt nicht. {name}, {title} dieses Schiffes. Vierzig Jahre auf See, und jede meiner Geschichten ist wahr. Die meisten jedenfalls.',
  officer: 'Willkommen im Ruderhaus, {player}. {name}, {title}. Von hier geht es auf große Fahrt. Frag mich, dann erkläre ich dir, wie du {island} hinter dir lässt.',
  engineer: 'Finger weg von den Kurbeln, {player}. {name}, {title}. Zwei Kolbenmaschinen und eine Turbine, und im Hafen steht alles still. Es sei denn, du fasst mit an.',
  stoker: '{name}, {title}. Schwarz im Gesicht, aber ehrlich. Hier in Kesselraum 1 machen wir den Dampf, {player}. Frag ruhig, wie.',
  purser: 'Guten Tag, {player}. {name}, {title}. Wertsachen, Fahrkarten, Beschwerden: alles bei mir. Nur die Kombination zum Tresor habe ich nicht im Kopf.',
  steward: 'Willkommen an Bord, {player}! {name}, {title}. Wenn du dich verläufst: Das geht hier allen so, das Schiff ist 269 Meter lang. Frag mich nach dem Weg.',
}

const captain: CrewScript = { rambling: true, lines: [
  'Vor den Salzpfannen lag der Nebel einmal so dick, dass der Schiffsjunge ihn in Scheiben schnitt und in der Kombüse stapelte. Drei Wochen gab es Nebelsuppe. Schmeckte nach nichts, machte aber satt.',
  'Ich bin einem Kraken begegnet, der Schach spielte. Hat mir mit acht Armen gleichzeitig Schach geboten. Ich bot ihm Remis an und einen Eimer Heringe. Seither winkt er, wenn wir vorbeifahren.',
  'Bei Kap Kummer blies mir der Wind die Mütze vom Kopf. Zwei Jahre später setzte sie mir eine Möwe in einem ganz anderen Hafen wieder auf. Gewaschen und gebügelt.',
  'Dieses Schiff ist so lang, dass am Bug schon Frühling ist, wenn am Heck noch Schnee liegt. Die Wache trägt vorn Strohhut und achtern Pelzmütze.',
  'Einmal ging uns mitten auf See die Kohle aus. Da haben wir die Kessel mit Schiffszwieback geheizt. Lief tadellos, und das ganze Schiff roch drei Tage nach Frühstück.',
  'Der vierte Schornstein sei reine Zierde, sagen sie. Unsinn. Darin wohnt mein Papagei. Er hat die größte Wohnung an Bord und beschwert sich trotzdem über den Zug.',
  'Ich kannte einen Eisberg, der war so höflich, dass er auswich. Die meisten sind ja stur. Deshalb steht bei mir immer jemand im Krähennest. Man weiß nie, an welche Sorte man gerät.',
  'Vor den Leuchtmooren sind wir durch einen Regen gefahren, der von unten kam. Die Fische hatten Schirme aufgespannt. Wir mussten die Decks von unten wischen.',
  'Mein erster Kahn war so klein, dass ich zum Wenden aussteigen musste. Der zweite war so groß, dass der Koch mit dem Fahrrad zum Bug fuhr und als alter Mann zurückkam.',
  'Seeschlangen gibt es. Eine hielt sich einmal für unsere Ankerkette. Drei Tage lang hat sie das Schiff treu festgehalten, und als wir sie einholen wollten, war sie beleidigt.',
  'In der Flaute vor den Gipsdünen stand die See so still, dass wir die Wellen mit dem Löffel machen mussten. Jede Wache hundert Stück. Im Zahlmeisterbüro wurde mitgezählt.',
  'Über den Mondseen hängen die Sterne so tief, dass der Ausguck einen gepflückt hat. Er brennt seither in der Lampe über dem Kartentisch. Braucht kein Öl und flackert nur, wenn jemand flunkert. Sieh mal an, er flackert.',
  'Ich habe einmal einen Sturm an die Leine genommen. Guter Wachhund, aber er frisst Segel. Seit wir unter Dampf fahren, ist er arbeitslos und schläft im dritten Schornstein.',
  'Bei Windstärke zwölf habe ich mir Tee eingeschenkt. Der Strahl flog einmal um das ganze Schiff, bevor er die Tasse traf. Kein Tropfen daneben. Alles Übung.',
  'Der Kompass da vorn zeigt nicht nach Norden. Er zeigt dorthin, wo es Kuchen gibt. Enttäuscht hat er uns nur einmal: In einem Hafen ohne Bäcker drehte er sich drei Tage im Kreis.',
  'Es gibt eine Insel, die schwimmt. Ich machte an ihr fest, schlief ein und wachte in einem anderen Meer auf. Der Hafenmeister dort wollte Liegegeld für beide Meere.',
  'Die Möwen hier lesen Zeitung. Glaubst du nicht? Leg eine aufs Bootsdeck. Nach zehn Minuten fehlt der Teil mit den Fischpreisen.',
  'Wir haben einmal einen Wal überholt, der es eilig hatte. Er hat vorher geblinkt. Links, mit der Fontäne. Ein sehr anständiger Verkehrsteilnehmer.',
  'Unsere Dampfpfeife hört man elf Meilen weit. Als ich sie zum ersten Mal zog, fiel drei Inseln weiter ein Bäcker in seinen Teig. Er schickt mir bis heute Rechnungen.',
  'Der Anker dieses Schiffes ist so schwer, dass der Meeresspiegel steigt, wenn er fällt. In kleinen Häfen fragen wir vorher höflich, ob gerade jemand am Strand sitzt.',
  'Ich bin so oft um die Welt gefahren, dass ich meinem eigenen Kielwasser begegnet bin. Wir haben uns gegrüßt. Es sah jünger aus als ich.',
  'Im Türkischen Bad saß einmal ein Pinguin. Er hatte eine Fahrkarte Erster Klasse. Wie er an die gekommen ist, hat im Zahlmeisterbüro nie jemand herausgefunden.',
  'Vor Kap Kummer kam eine Welle, so hoch, dass oben Schnee lag. Der Ausguck ist hinuntergerodelt. Wir haben ihn zwei Decks tiefer eingesammelt, mit roten Ohren.',
  'Der Klabautermann dieses Schiffes ist Frühaufsteher. Um vier klopft er die Nieten ab, um fünf kocht er Kaffee. Findest du morgens eine warme Tasse auf der Brücke: nicht fragen, trinken.',
  'Ich fischte einmal eine Flaschenpost auf. Darin stand: »Bitte zurücksenden.« Habe ich gemacht. Zwölf Jahre später kam sie wieder, mit einem Dankeschön und einem Rechtschreibfehler.',
  'Vor {island} hatten wir so glattes Wasser, dass sich das Schiff darin spiegelte. Die Passagiere im Spiegel haben sich über die Verspätung beschwert. Bei denen ging die Uhr andersherum.',
] }

const officer: CrewScript = { lines: [
  'Stell dich hinter das Steuerrad und drücke T. Dann liegt die Seekarte vor dir, mit allem, was dieser Dampfer erreicht: 2.400 Meter weit, fast viermal so weit wie ein Ruderboot.',
  'Bekannte Ozeanhäfen in Reichweite steuerst du direkt an. Zwei Häfen, die schon einmal eine Fahrt verbunden hat, bleiben verbunden, ganz gleich, wie weit sie auseinanderliegen.',
  'Setzt du den Kurs ins offene Meer, sucht die Karte einen breiten Streifen weit voraus ab. Dieses Schiff findet immer Land. Ist der Streifen belegt, halten wir den Kurs, bis ein Platz frei ist.',
  'Am Ziel liegt wieder ein Kai für uns bereit, und du stehst hier im Ruderhaus, als wärst du nie fort gewesen. Der Hafen hinter uns bleibt auf der Karte. Zurück geht es auf demselben Weg.',
  'Zum Ablegen musst du die Maschine nicht selbst anwerfen, das besorgt die Wache. Wer sie laufen sehen will, steigt hinunter aufs Tankdeck und fragt im Maschinenraum.',
  'Der Telegraf vorn auf der Brücke zeigt den Befehl an die Maschine. Merk ihn dir, bevor du nach unten gehst: Am Fahrstand will man genau diese Fahrtstufe sehen.',
  'Der Zug rechts neben dem Rad öffnet die Dampfpfeife am ersten Schornstein. Die Glocken an der Backbordseite der Brücke und im Krähennest kannst du anschlagen.',
] }

const engineer: CrewScript = { lines: [
  'Erstens: Dampf. Geh durch das Schott nach vorn in Kesselraum 1. Neben dem roten Hauptabsperrventil hängt eine Messingtafel. Sie nennt den Kessel der Hafenwache, gezählt von Backbord.',
  'Zweitens: Feuer. Dieser Kessel hat drei Feuerungen. Zünde alle drei durch Benutzen an und öffne dann das Hauptabsperrventil. Steigt Rauch aus dem dritten Schornstein, hast du Dampf.',
  'Drittens: der Befehl. Auf der Kommandobrücke zeigt der Telegraf eine Fahrtstufe. Benutze meinen Maschinentelegrafen hier am Fahrstand, bis sein Zeiger auf derselben Stufe steht.',
  'Viertens: das Manövrierventil gleich neben dem Telegrafen. Öffne es, und beide Maschinen laufen an, vier Kurbeln je Seite mit Pleuel und Kreuzkopf. Ein zweiter Griff hält sie wieder an.',
  'Rührt sich nichts, nennt dir das Ventil den Grund: Es fehlt der Dampf vom Hauptabsperrventil oder der richtige Befehl am Telegrafen. Die Schotttüren hier unten fahren auf und zu, wenn du sie benutzt.',
] }

const stoker: CrewScript = { lines: [
  'Im Hafen brennt nur einer der fünf Kessel in diesem Raum. Welcher, steht auf der Messingtafel neben dem roten Ventil. Gezählt wird von Backbord, und Backbord ist die Seite am Kai.',
  'Jeder Kessel hat drei Feuertüren. Am Hafenkessel müssen alle drei Feuerungen brennen. Benutze eine Feuerung, und sie brennt. Schaufeln musst du nicht, das erledige ich.',
  'Brennen alle drei, öffne das Hauptabsperrventil. Dann stehen 215 psi auf der Leitung. Vorher meldet es nur: kein Dampfdruck.',
  'Ob es geklappt hat, siehst du von Deck aus: Der dritte Schornstein raucht. Danach geht es durch das Schott nach achtern zum Fahrstand im Maschinenraum.',
  'Die Schotttüren fahren auf und zu, wenn du sie benutzt. Und trink etwas, {player}. Hier unten schwitzt sogar die Kohle.',
] }

const purser: CrewScript = { lines: [
  'Vor mir in der Wand sitzt die Tür zum Tresorraum. Über ihr drehen sich drei Räder, und jedes zeigt eines von vier Zeichen: Anker, Stern, Krone oder Steuerrad.',
  'Die Kombination steht auf drei Messingtafeln, damit sie niemand an einem einzigen Ort findet. Die erste hängt im Krähennest am vorderen Mast. Eine Leiter führt hinauf.',
  'Die zweite Tafel steht im Marconi-Funkraum auf dem Bootsdeck, gleich neben dem Funkgerät. Die dritte findest du ganz achtern auf dem Achterdeck.',
  'Jede Tafel nennt ihr Rad: das erste, zweite oder dritte. Dreh die Räder durch Benutzen auf die drei Zeichen und öffne dann die Tür.',
  'Was in der Kiste dahinter liegt, gehört dem, der sie öffnet: Gold- und Silberbarren, zwei Saphire und ein Diamant. Eine Quittung gibt es nicht.',
] }

const steward: CrewScript = { lines: [
  'Messingtafeln an den Wänden weisen den Weg. Die Große Treppe unter der Glaskuppel führt vom Bootsdeck bis hinunter aufs E-Deck. Ganz oben liegen Kommandobrücke und Ruderhaus.',
  'Auf die Brücke willst du, wenn du verreisen möchtest. Dort oben erklärt man dir die Seekarte. Und wer Seemannsgarn mag, fragt dort nach Geschichten. Bring Zeit mit.',
  'Die Maschine steht ganz unten auf dem Tankdeck. Im Kesselraum und am Fahrstand zeigt man dir, wie du sie in Gang bringst.',
  'Das Büro des Zahlmeisters liegt auf dem C-Deck an der Großen Treppe. Dort gibt es einen Tresor und, wie man hört, ein Rätsel dazu.',
  'Jede Kabine hat eine Tür, und jede darfst du öffnen. In die Betten kannst du dich legen, in Korbsessel und Deckstühle und auf die Bänke der Speisesäle setzen. Ein Rechtsklick genügt.',
  'Liegen nachts alle auf der Insel im Bett, ist die Nacht im Nu vorbei. Zum Aufstehen drückst du die Leertaste oder läufst einfach los.',
] }

/** What the ship's company talks about: the captain spins yarns, everybody else explains its part of the ship. */
export const crewScripts: Readonly<Record<CrewRole, CrewScript>> = { captain, officer, engineer, stoker, purser, steward }
