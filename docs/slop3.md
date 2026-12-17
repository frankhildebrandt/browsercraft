# Spielsysteme und Grafik in slop3.js

[slop3.js 0.30.0](https://github.com/frankhildebrandt/slop3.js/commit/9232d0d4b647d0448609a05cc07fdc2133c33d82) übernimmt 121 weitere Bausteine aus Browsercraft. Das Framework liefert die Berechnung, Browsercraft bestimmt ihre Bedeutung im Spiel. So erhält die [Wegsuche](https://frankhildebrandt.github.io/slop3.js/snippets/navigation/weighted-path/) mögliche Schritte und Kosten vom Aufrufer. Der [Bergpfad](../src/world/alpine-hike.ts) und die [Felsroute](../src/world/rock-ascent.ts) können daher dieselbe Suche mit unterschiedlichen Regeln benutzen.

## Einen Baustein auswählen

Die Tabellen nennen jeweils den Pfad hinter `slop3.js/`. Zum Beispiel kommt `AxisSweep` aus `slop3.js/physics/sweep`. Die [Spielfigur](../src/game/player.ts) übergibt eine Prüfung für den freien Raum und die erlaubte Stufenhöhe. Der [Test im Browser](https://frankhildebrandt.github.io/slop3.js/snippets/physics/sweep/) lässt sich ohne Insel starten.

```sh
npx --no-install slop3 list
npx --no-install slop3 show physics/sweep
```

Der Katalog enthält Exporte, Voraussetzungen, Vertrag und Beispielcode. Nach `npm ci` arbeitet er offline. Ein ESM-Import holt den gewünschten Einstiegspunkt. Vite kann ungenutzte Exporte entfernen. Die [Galerie und ihre Regler](werkstatt.md#spielsysteme-in-slop3js-ausprobieren) gehören zur Website.

## Grenzen der Simulation

Der gemeinsame [Simulationskern](../tsconfig.core.json) muss auch ohne DOM, Node-APIs und Three.js funktionieren. Für diese Prüfung stellen 60 öffentliche Einstiegspunkte unter der Bedingung `slop3-source` ihren TypeScript-Quelltext bereit. Die [Importprüfung](../tools/core-check/runtime-graph.ts) folgt Verweisen innerhalb des Pakets und prüft die erreichten Quellen mit denselben Regeln für Laufzeit und Typen wie den Spielcode. Direkte Zugriffe auf interne Dateien und Abhängigkeiten von Browser- oder Serveradaptern [schlagen im Test fehl](../tests/core-boundaries.test.ts).

Im regulären Build verwendet Vite die kompilierten ESM-Dateien. Der [Server-Build](../vite.config.ts) bündelt seinen Anteil, damit der Inselserver nur Produktionspakete benötigt. Browserereignisse, Web Audio und Grafikgeräte bleiben im Client. Browsercraft behält Spielinhalte, Balancing, Oberflächen, Speicherdaten, Netzwerkprotokoll und Serverbetrieb.

## Bewegung und Eingabe

| Aufgabe | Module | Aufrufer im Spiel | Was Browsercraft festlegt |
| --- | --- | --- | --- |
| Tastenstatus, Mausbewegung und Zeigerbindung | `input/buttons`, `input/canvas`, `input/look`, `input/pointer-lock` | [input](../src/game/input.ts), [player](../src/game/player.ts), [pointer](../src/game/pointer.ts) | Belegung, Empfindlichkeit, Menüwechsel und Freigabe des Zeigers |
| Haltedauer einer Aktion | `input/hold` | [meal-hold](../src/game/food/meal-hold.ts) | Essen, Abbruch und Abschluss der Mahlzeit |
| Kollision und Fortbewegung | `physics/cells`, `physics/impulse`, `physics/ladder`, `physics/ledge`, `physics/obstacles`, `physics/sweep` | [player](../src/game/player.ts), [metro-collisions](../src/game/metro-collisions.ts), [construction](../src/world/construction.ts) | Blockeigenschaften, Zugabmessungen, Schwerkraft und Sprungregeln |
| Flug und Aufwind | `physics/airflow`, `physics/cloud-streets`, `physics/glider`, `physics/thermals` | [glider](../src/game/glider.ts), [flight-air](../src/game/flight-air.ts), [volumetric-clouds](../src/render/volumetric-clouds.ts) | Wetter der Insel, Flughöhe, Wolkenbild und Werte des Gleiters |
| Kamerabewegung und Reise | `camera/step-pose`, `animation/cruise`, `animation/interpolation` | [player](../src/game/player.ts), [voyage](../src/game/voyage.ts), [avatars](../src/render/avatars.ts) | Gangart, Kameramodus, Reiseziele und Figuren |

## Navigation und Gelände

| Aufgabe | Module | Aufrufer im Spiel | Was Browsercraft festlegt |
| --- | --- | --- | --- |
| Wegsuche und begehbare Flächen | `navigation/footing`, `navigation/walk`, `navigation/weighted-path` | [npc-ground](../src/game/npcs/npc-ground.ts), [npc-path](../src/game/npcs/npc-path.ts), [trail-route-search](../src/world/trail-route-search.ts), [alpine-hike](../src/world/alpine-hike.ts) | Geländekosten, NPC-Abmessungen, Sperren und Suchbudget |
| Nachbarn und Karten | `navigation/course`, `navigation/lines`, `navigation/neighbors`, `navigation/viewport` | [sea-chart](../src/world/sea-chart.ts), [island-network](../src/world/island-network.ts), [trail-chart-lines](../src/world/trail-chart-lines.ts), [island-map](../src/ui/island-map.ts) | Inselnetz, Routen, Zoomgrenzen und Beschriftung |
| Strecken und Seile | `navigation/circuits`, `navigation/grades`, `navigation/track-profile`, `geometry/cable`, `geometry/grid-track` | [viaduct-stations](../src/world/metro/viaduct-stations.ts), [grades](../src/world/metro/grades.ts), [timetable](../src/world/metro/timetable.ts), [route](../src/world/cableway/route.ts) | Stationswahl, Trassen, Höhen und Durchhang |
| Inselform und Wasserlinie | `terrain/coast`, `terrain/islands`, `terrain/noise`, `terrain/relief` | [ocean](../src/world/ocean.ts), [rift-relief](../src/world/rift-relief.ts), [noise](../src/world/noise.ts) | Weltschlüssel, Küstenprofil und Auswahl der Landform |
| Höhenverlauf und Geländedaten | `terrain/path-table`, `terrain/ridge`, `terrain/river` | [island-survey](../src/world/island-survey.ts), [mountain-summit](../src/world/mountain-summit.ts), [river-channel](../src/world/river-channel.ts) | Vermessung der Insel, Gipfellage und Flussbett |

## Voxel und Simulation

| Aufgabe | Module | Aufrufer im Spiel | Was Browsercraft festlegt |
| --- | --- | --- | --- |
| Zellschlüssel, Bauformen und Höhlen | `voxel/brush`, `voxel/caves`, `voxel/lattice`, `voxel/runs` | [grid](../src/world/grid.ts), [construction-layout](../src/world/construction-layout.ts), [island-caves](../src/world/caves/island-caves.ts), [tree-growth](../src/world/tree-growth.ts) | Gültige Koordinaten, Baupläne, Baumarten und Höhlenmaterialien |
| Wasserfluss | `voxel/displacement`, `voxel/liquid`, `voxel/pressure` | [water-flow](../src/world/water-flow.ts) | Quellen, Blocktausch und Protokollierung von Zelländerungen |
| Sichtlinien und Trefferflächen | `voxel/sight`, `geometry/intersections` | [sight](../src/game/combat/sight.ts), [raycast](../src/world/raycast.ts), [npc-aim](../src/game/npcs/npc-aim.ts) | Durchsichtige Blöcke, auswählbare Ziele und Reichweite |
| Simulationszeit und Arbeitsvorrat | `simulation/prediction`, `simulation/step`, `simulation/work` | [island-clock](../src/game/island-clock.ts), [play-state](../src/game/play-state.ts), [lava-flow](../src/world/lava-flow.ts), [block-gravity](../src/world/block-gravity.ts) | Zeittakt, Pausen und Arbeit pro Simulationsschritt |
| Wetterablauf | `simulation/lightning`, `simulation/phase-choices`, `simulation/precipitation` | [weather](../src/world/weather.ts) | Biomprofile, Phasenlänge und Unwetterfolgen |
| Bestand, Geld und Reihenfolge | `simulation/balance`, `simulation/inventory`, `simulation/stack-order` | [wallet](../src/game/wallet/wallet.ts), [inventory](../src/game/inventory.ts), [inventory-sort](../src/game/inventory-sort.ts) | Währungen, Stapelgrenzen, Plätze und Gegenstände |
| Gesundheit, Sättigung und Bedrohung | `simulation/health`, `simulation/meter`, `simulation/threat` | [offshore](../src/game/offshore.ts), [satiation](../src/game/food/satiation.ts), [threat](../src/game/combat/threat.ts) | Schädliche Umgebungen, Mahlzeiten und Gegner |
| Aufträge, Texte und Auswahl | `simulation/quests`, `simulation/selection`, `simulation/typewriter` | [quest-log](../src/game/quests/quest-log.ts), [typewriter](../src/ui/typewriter.ts), [samples](../src/game/sound/samples.ts) | Ziele, Belohnungen, Dialogtext und Klangvarianten |
| Zustandsübernahme und Übertragungsrate | `simulation/snapshots`, `simulation/traffic` | [unicorn-snapshots](../src/game/unicorn-snapshots.ts), [network-stats](../src/multiplayer/network-stats.ts) | Figurendaten, Netzwerkprotokoll und Anzeige |

## Klang

| Aufgabe | Module | Aufrufer im Spiel | Was Browsercraft festlegt |
| --- | --- | --- | --- |
| Pegel, Position und Umgebung | `audio/ambient`, `audio/mixer`, `audio/spatial` | [audio-mixer](../src/game/sound/audio-mixer.ts), [audio](../src/game/audio.ts), [weather-audio](../src/game/weather-audio.ts) | Kanalgruppen, Lautstärkeregler, Hörerposition und Wetter |
| Laden und Abspielen | `audio/cues`, `audio/files`, `audio/samples` | [sample-bank](../src/game/sound/sample-bank.ts), [sample-files](../src/game/sound/sample-files.ts), [biome-soundtrack](../src/game/sound/biome-soundtrack.ts) | Dateipfade, Reihenfolge beim Laden, verfügbare Musik und Titelwechsel |
| Synthetische Klänge und Schritte | `audio/chimes`, `audio/footfalls`, `audio/partials`, `audio/signal`, `audio/textures` | [ice-chimes](../src/game/sound/ice-chimes.ts), [footsteps](../src/game/sound/footsteps.ts), [organ-note](../src/game/sound/organ-note.ts), [munch](../src/game/sound/munch.ts) | Tonfolgen, Untergrund, Instrumente und Geräuschmischung |

## Bildaufbau und Effekte

| Aufgabe | Module | Aufrufer im Spiel | Was Browsercraft festlegt |
| --- | --- | --- | --- |
| Bewegung und Figuren | `geometry/drape`, `three/arm-reach`, `three/pose-tracks`, `three/sculpt-batch`, `three/stride-leg`, `three/surface-paint` | [ox-profile](../src/render/characters/ox-profile.ts), [character-motion](../src/render/characters/character-motion.ts), [pixel-mesh](../src/render/characters/pixel-mesh.ts), [rowing-pose](../src/render/rowing-pose.ts), [unicorn-coat](../src/render/unicorn-coat.ts) | Profile, Skelett, Animationsphasen, Modelle und Fellfarben |
| Bildtakt und Renderer | `render/frame-times`, `render/pacing`, `three/framebuffer-fxaa`, `three/startup`, `three/render-uniforms`, `webgpu/samplers` | [diagnostics](../src/game/diagnostics.ts), [island-view](../src/render/island-view.ts), [renderer](../src/render/renderer.ts), [program](../src/render/native-terrain/program.ts), [surface](../src/render/webgpu/surface.ts) | Qualitätsprofil, Gerätewahl, Ressourcengrenzen und Texturfilter |
| Umgebungslicht und Schatten | `three/depth-occlusion`, `three/diffuse-sky`, `three/height-shadows`, `three/shadow-map` | [environment-lighting](../src/render/environment-lighting.ts), [sun](../src/render/sun.ts), [terrain-transition](../src/render/terrain-transition.ts), [post-pipeline](../src/render/post/post-pipeline.ts) | Himmelsfarben, Sonnenstand, Geländehöhen und aktive Effekte |
| Spiegelungen | `three/screen-reflections`, `three/webgl-mirror`, `three/webgpu-mirror` | [reflection](../src/render/reflection.ts), [reflection](../src/render/webgpu/reflection.ts), [renderer](../src/render/renderer.ts) | Meereshöhe, sichtbare Objekte und Aktualisierungsintervalle |
| Nebel, Flammen und Beschriftungen | `webgl/volume-fog`, `three/canvas-sprite`, `three/torch`, `three/volume-fog` | [terrain-fog](../src/render/terrain-fog.ts), [ground-mist](../src/render/ground-mist.ts), [torch-flame](../src/render/torch-flame.ts), [npc-labels](../src/render/npc-labels.ts) | Nebelprofil, Fackelmodell, Position und Beschriftung |
| Bildhistorie und Ausgabe unter WebGL 2 | `post/edge-smoothing`, `post/frame-history`, `post/frame-view`, `post/hdr-repair`, `post/motion-blur`, `post/present`, `post/temporal-aa` | [post-pipeline](../src/render/post/post-pipeline.ts) | Abmessungen, Zurücksetzen der Historie und Ausgabeziel |
| Licht und Kontrast unter WebGL 2 | `post/auto-exposure`, `post/bloom`, `post/indirect-light`, `post/light-shafts`, `post/screen-shading`, `post/volumetric-light` | [post-pipeline](../src/render/post/post-pipeline.ts) | Lichtquellen, Qualitätsstufen, Reihenfolge und Intensität |
| Objektiv und Farbe unter WebGL 2 | `post/color-grade`, `post/depth-of-field`, `post/film-looks`, `post/heat-haze`, `post/lens-flare`, `post/lens-weather` | [post-pipeline](../src/render/post/post-pipeline.ts) | Kamerafokus, Farbprofil, Wetter und Linseneffekte |
| WebGPU-Bildpässe | `post/webgpu-atmosphere`, `post/webgpu-grading`, `post/webgpu-lens`, `post/webgpu-light`, `post/webgpu-temporal` | [post](../src/render/webgpu/post.ts) | Gerät, Eingabetexturen, Szenenparameter und Reihenfolge der Pässe |

## Abhängigkeiten prüfen

Browsercraft importiert 119 dieser Einstiegspunkte direkt. `voxel/liquid` bindet `voxel/pressure` für die Druckverteilung ein. `post/color-grade` bezieht Farbprofile aus `post/film-looks`. Außerdem erweitern die bestehenden Bausteine `voxel/ray`, `three/native-pass`, `three/capture` und `three/shader-feature` die Möglichkeiten der Adapter.

Über alle Versionen hinweg finden sich im Verzeichnis `src/` 336 verschiedene öffentliche Importpfade einschließlich Typimporten. Folgt man ihren relativen ESM-Importen in `dist/` des Pakets, sind weitere 56 öffentliche Einstiegspunkte erreichbar. Die tatsächliche Größe der [gebauten Anwendung](VERIFICATION.md#spielsysteme-und-grafikadapter) hängt davon ab, welche Exporte Vite für Client, Worker und Server benötigt. Die [Grafikarchitektur](ARCHITECTURE.md#slop3js) beschreibt die Shader und die übrigen Bausteine im Detail.
