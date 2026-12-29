import { crewIntroductions } from './lore/liner-crew'
import type { DialogueTopic } from './npc-lines'
import type { NpcRole } from './npc-roles'

/** What an NPC of each role says the first time a player talks to it. */
export const introductions: Readonly<Record<NpcRole, string>> = {
  harbormaster: 'Willkommen auf {island}! Ich bin {name}, {title}. Wer hier anlegt, meldet sich bei mir – das hast du hiermit erledigt.',
  fisher: 'Na, {player}, auch Lust auf frischen Fang? Ich bin {name}, {title} auf {island}.',
  villager: 'Hallo {player}! Ich bin {name} und wohne schon ewig auf {island}.',
  innkeeper: 'Herein, herein! Ich bin {name}, {title} hier. Auf {island} geht keiner hungrig ins Bett.',
  baker: 'Riechst du das? Frisches Brot! Ich bin {name}, {title} von {island}.',
  farmer: 'Grüß dich, {player}. {name} mein Name, {title} auf {island}.',
  potter: 'Vorsicht, der Ofen ist heiß! Ich bin {name}, {title}. Jeder Krug auf {island} ging einmal durch meine Hände.',
  gardener: 'Tritt nicht auf die Beete, {player}! Ich bin {name}, {title} auf {island}.',
  forester: 'Leise, {player}, das Wild hört alles. Ich bin {name}, {title} und kenne jeden Baum auf {island}.',
  miner: 'Glück auf, {player}! {name}, {title}. Unter {island} liegt mehr, als du ahnst.',
  warden: 'Halt, wer da? Ach, {player}. Ich bin {name}, {title}. Solange ich wache, ist {island} sicher.',
  stargazer: 'Sieh nach oben, {player}. Ich bin {name}, {title}, und die Sterne über {island} erzählen mir viel.',
  merchant: 'Hereinspaziert, {player}! Ich bin {name}, {title} von {island}. Fackeln, Werkzeug und Proviant – sieh dich ruhig um.',
  grocer: 'Frisch vom Feld und aus dem Wald! Ich bin {name}, {title} auf {island}. Früchte, Nüsse und Saatgut, alles da.',
  builder: 'Du baust etwas? Dann bist du bei mir richtig. {name}, {title} – Stein, Bretter und Ziegel von {island}.',
  curio: 'Ah, ein Kenner! Ich bin {name}, {title}. Was ich anbiete, findest du auf {island} sonst nirgends.',
  ...crewIntroductions,
}

const role = (id: NpcRole, lines: readonly string[]): DialogueTopic => ({ id, weight: 3, when: context => context.role === id, lines })

/** Small talk about the trade of each role. */
export const roleTopics: readonly DialogueTopic[] = [
  role('harbormaster', [
    'Der Bootssteg ist das Herz jeder Insel. Von hier aus segelst du überallhin.',
    'Mit der Seekarte am Anleger findest du neue Inseln. Ich trage jede Ankunft ins Logbuch ein.',
    'Ein Boot braucht keinen Hafen, aber jeder Hafen braucht ein gutes Boot.',
  ]),
  role('fisher', [
    'Die Fische beißen am besten, wenn es leicht regnet.',
    'Gestern hatte ich einen Fang so lang wie mein Arm. Ehrlich!',
    'Wer geduldig ist, dem gibt das Meer alles. Na ja, fast alles.',
  ]),
  role('villager', [
    'Hier kennt jeder jeden. Und jeder weiß, wer wieder Blöcke vor fremden Türen abgebaut hat.',
    'Ich liebe die Gassen hier. Jede Ecke erzählt eine Geschichte.',
    'Wenn du etwas baust, bau es schön. Wir müssen es ja alle ansehen.',
  ]),
  role('innkeeper', [
    'Mein Eintopf ist auf drei Inseln berühmt. Auf zweien davon berüchtigt.',
    'Wer hier einkehrt, erzählt Geschichten. Die besten sind meistens erfunden.',
    'Ein warmes Feuer, ein voller Teller – mehr braucht man nicht.',
  ]),
  role('baker', [
    'Der Ofen brennt seit Sonnenaufgang. Ohne Brot läuft hier gar nichts.',
    'Das Geheimnis guten Brotes? Zeit. Und ein bisschen Inselsalz.',
    'Krümel auf dem Boden? Die gehören den Spatzen.',
  ]),
  role('farmer', [
    'Mit einer Hacke machst du aus Wiesenboden ein Beet. So fängt alles an.',
    'Die Erde hier ist gut. Man muss ihr nur zuhören.',
    'Vor dem Regen säen, nach dem Regen ernten – so einfach und doch so schwer.',
  ]),
  role('merchant', [
    'Ohne Fackel in die Höhle? Bei mir bekommst du welche für einen Taler.',
    'Eine gute Axt spart dir den halben Tag. Schau dir mein Werkzeug an.',
    'Erz und Barren kaufe ich gern. Bring mir, was du in den Stollen findest.',
  ]),
  role('grocer', [
    'Iss bunt, sagt meine Mutter. Bei mir gibt es Früchte von vielen Inseln.',
    'Saatgut für deinen Garten? Aus einem einzigen Samen wird ein ganzer Baum.',
    'Hast du Nüsse oder Pilze gesammelt? Die kaufe ich dir gern ab.',
  ]),
  role('builder', [
    'Gutes Mauerwerk beginnt mit gutem Stein. Und den habe ich.',
    'Glas, Ziegel, Bretter – was deinem Haus noch fehlt, bekommst du hier.',
    'Übrige Bausteine nehme ich zurück, wenn du dich verplant hast. Billiger, versteht sich.',
  ]),
  role('curio', [
    'Dieses Stück stammt von einer Insel, die kaum jemand je gesehen hat.',
    'Edelsteine, Muscheln, seltsame Ornamente – ich sammle alles, was glitzert.',
    'Bringst du mir etwas Seltenes, zahle ich gut. Mehr oder weniger gut.',
  ]),
  role('potter', [
    'Ton will geduldig behandelt werden. Zu schnell getrocknet, und er springt.',
    'Rauch und Ruß gehören zum Handwerk. Waschen kann ich mich am Abend.',
    'Roter Ton aus dem Flussbett brennt am schönsten. Bring mir welchen, wenn du ihn findest.',
  ]),
  role('gardener', [
    'Ein Beet ist nie fertig. Heute Unkraut, morgen Schnecken, übermorgen Dürre.',
    'Gieß am Morgen, nicht in der Mittagssonne. Das merken sich die Pflanzen.',
    'Aus jedem Samen kann etwas werden. Man muss ihm nur einen Platz geben.',
  ]),
  role('forester', [
    'Ich fälle nur, was der Wald entbehren kann. Für jeden Stamm pflanze ich einen Setzling.',
    'Siehst du die Kratzspuren an der Rinde? Hier war heute Nacht jemand unterwegs.',
    'Im Wald verirrt man sich schnell. Achte auf Moos und Sonnenstand.',
  ]),
  role('miner', [
    'Kohle oben, Erz unten – und ganz unten das, wovon die Alten nur flüstern.',
    'Nimm immer genug Fackeln mit. Dunkelheit ist im Stollen der schlimmste Feind.',
    'Hörst du das Knacken? Das ist der Berg, der sich streckt. Meistens harmlos.',
  ]),
  role('warden', [
    'Von hier oben sehe ich jedes Segel, lange bevor es anlegt.',
    'Nachts zünde ich die Feuer an. Kein Boot soll an unseren Klippen zerschellen.',
    'Ruhige Wache heute. Das ist die beste Sorte.',
  ]),
  role('stargazer', [
    'Die Sterne wandern jede Nacht ein winziges Stück. Ich schreibe es auf.',
    'Wenn der Mond rot aufgeht, bleibe ich lieber drinnen. Man weiß ja nie.',
    'Aus den Sternbildern lese ich Wetter und Glück. Mit dem Wetter liege ich öfter richtig.',
  ]),
]
