# Produktspezifikation

Referenz für alle Meilensteine. Ursprung: Anhang A des Auftrags «Menüplan-App, erste Version». Abschnitt «Ergänzungen aus der Umsetzung» am Ende hält Entscheide fest, die während der Umsetzung getroffen wurden.

## Datenmodell

Alle User-Daten hängen an `auth.uid()`. Veröffentlichte Rezepte und alle Zutaten können alle eingeloggten User lesen, Entwürfe nur Admins. Schreiben dürfen nur Admins (`profiles.is_admin`) bzw. Seed und Import mit Service-Key.

| Tabelle | Kernfelder |
|---|---|
| profiles | id (= auth.users.id), display_name, is_admin |
| user_settings | user_id, default_portions, shopping_day, body_weight_kg, activity_level, protein_target_g, excluded_tags[] |
| user_reference_amounts | user_id, reference_type, grams_per_portion |
| user_pantry | user_id, ingredient_id |
| ingredients | id, name, category, default_unit, grams_per_piece, kcal/protein/carbs/fat/fiber pro 100 g, nutrition_source (`schaetzung` \| `blv`), is_pantry_default |
| recipes | id, title, description, image_url, base_portions, active_minutes, total_minutes, freshness (`frisch` \| `robust`), protein_source, cuisine, tags[], status (`entwurf` \| `veroeffentlicht`) |
| recipe_ingredients | recipe_id, ingredient_id, amount, unit, reference_type, note |
| recipe_steps | recipe_id, position, title, content, timer_seconds |
| weekly_suggestions | week_start (Montag), recipe_id, position |
| meal_plans | id, user_id, week_start |
| meal_plan_items | id, plan_id, recipe_id, day, portions |
| shopping_checks | plan_id, item_key, checked_at |
| manual_items | id, plan_id, label, quantity, category, checked |
| ratings | user_id, recipe_id, rating (`nie_wieder` \| `gut` \| `favorit`), cooked_at |
| recipe_notes | user_id, recipe_id, note |

RLS: Die User-Tabellen nutzen `user_id = auth.uid()` für alle Operationen. Tabellen, die am Plan hängen, prüfen den Besitz über `meal_plans.user_id`.

Wertebereiche:
- category (in dieser Reihenfolge angezeigt): gemuese_fruechte, fleisch_fisch, milch_eier, brot_backwaren, vorrat_trocken, tiefkuehl, sonstiges
- reference_type (nur bei Zeilen in g oder kg): pasta_hauptgang, pasta_beilage, reis, kartoffeln, couscous_quinoa, hackfleisch, fleisch, fisch
- activity_level: normal, sport
- protein_source: fisch, gefluegel, rind, schwein, huelsenfruechte, eier_milch

## Logik

**Automatische Zuteilung**
- Eingaben: gewählte Rezepte, Kochtage, Einkaufstag (optional, ohne gilt der erste Kochtag), Tage mit wenig Zeit
- Regel 1 (hart): `frisch`-Rezepte spätestens 2 Tage nach dem Einkaufstag (Konstante `FRESH_MAX_DAYS_AFTER_SHOPPING = 2`; ursprünglich 1, angepasst in M1, siehe Ergänzungen)
- Regel 2 (weich): die Rezepte mit der kürzesten aktiven Kochzeit auf Tage mit wenig Zeit
- Regel 3 (weich): gleiche Proteinquelle nicht an zwei aufeinanderfolgenden Kochtagen
- Umsetzung: alle Permutationen durchrechnen (max. 7 Rezepte), Regel 1 als Filter, Regel 2 und 3 als Score, die beste Variante nehmen. Lässt sich Regel 1 nicht erfüllen: den bestmöglichen Plan nehmen und einen Hinweis anzeigen (z.B. «Lachs einfrieren oder später kaufen»).
- Mehr Rezepte als Kochtage: «Plan erstellen» bleibt gesperrt, bis pro Rezept ein Tag gewählt ist. Bei mehr als 7 Rezepten erscheint ein Hinweis, die Auswahl zu reduzieren.

**Mengen und Nährwerte**
- Die Standard-Portionen kommen aus dem Profil und sind pro Gericht im Plan änderbar.
- Zutaten mit reference_type: Menge = Referenzwert × Portionen, in g. Referenzwert = eigener Wert des Users, sonst der Standard (siehe Ergänzungen «Referenzwerte pro Portion»). Die Rezeptmenge gilt nur, wenn der Typ unbekannt ist.
- Alle übrigen Zutaten: amount × portions / base_portions. Gerundet wird g auf 5 g, Stück ganzzahlig nach oben.
- Nährwerte pro Portion werden aus den skalierten Mengen berechnet, Stück über grams_per_piece. Anzeige mit «ca.», Protein auf 1 g gerundet, kcal auf 10.

**Einkaufsliste**
- Sie wird aus dem aktuellen Plan berechnet und nicht als Kopie gespeichert. Gespeichert werden nur der Abhak-Status und manuelle Artikel.
- Zusammenführen nach ingredient_id und Einheit. g/kg und ml/l werden umgerechnet, unvereinbare Einheiten bleiben getrennt.
- item_key = `${ingredient_id}:${unit}`
- Zutaten aus dem Vorrat des Users erscheinen eingeklappt unter «Vorrat checken».
- Antippen einer Zeile zeigt, aus welchen Rezepten sie stammt.
- Eigene Artikel (Entscheid Mirko: Menge dazu, Eingabe so einfach wie möglich): ein Feld und «+». Die Menge steht im selben Text, vorne oder hinten («Milch 2 l», «2 l Milch», «6 Eier», «2x Joghurt», «1 Bund Petersilie»); `parseManualItem` in `src/lib/manualItem.ts` trennt Name und Menge. Eine Zahl ohne Einheit zählt Stück. Erkannt werden g, kg, ml, cl, dl, l, Stück und Packungswörter (Dose, Bund, Packung …); sonst bleibt der ganze Text der Name («Pizza 4 Jahreszeiten», «Vitamin D3»). Die Menge wird als Text gespeichert (`manual_items.quantity`), nur angezeigt und nie mit berechneten Zeilen zusammengezählt.
- Den Bereich im Laden errät die App (`guessCategory`): zuerst die eigene letzte Wahl für denselben Namen (auch aus früheren Wochen), dann die Zutaten der Rezepte, dann eine kleine Wortliste mit Schweizer Begriffen (auch Wortenden: «Vollmilch» → Milch & Eier), sonst «Sonstiges». Beim Tippen zeigt eine Zeile unter dem Feld die erkannte Menge und den Bereich als Chip; ein Tippen auf den Bereich ändert ihn. Leer steht dort «Menge und Bereich erkennt die App.», damit die Karte beim Tippen nicht springt.
- Eigene Artikel sehen aus wie berechnete Zeilen (Name links, Menge rechts, abgehakt ganz gestrichen). Antippen zeigt «Von dir hinzugefügt» und «Entfernen».

**Bewertung** (Meilenstein 3): 💩 Ungeniessbar / 👌 Solid / 👑 Crème de la Crème (gespeichert als `nie_wieder` / `gut` / `favorit`). Setzt cooked_at und ersetzt damit sowohl einen Favoriten-Knopf als auch «als gekocht markieren». Wirkung auf die Vorschläge: siehe «Bewertung und Vorschläge».

## Seed-Rezepte (je 2 Basisportionen)

| Rezept | Frische | Proteinquelle | Aktiv |
|---|---|---|---|
| Ofen-Poulet mit Kichererbsen, Peperoni und Skyr-Dip | frisch | gefluegel | 12 Min |
| Tofu-Erdnuss-Pfanne mit Spitzkabis und Reis | robust | huelsenfruechte | 14 Min |
| Rindshack-Linsen-Bolognese mit Vollkornpasta | frisch | rind | 12 Min |

Ziel: mind. ca. 30 g Protein pro Portion, alle Zutaten bei Coop oder Migros erhältlich. Jedes Rezept hat ein Foto (siehe «Rezeptfotos»). Die ersten sechs Seed-Rezepte ohne Fotos sind ersetzt (Entscheid Mirko); ihre Zutaten bleiben als Katalog. Der Seed enthält nur Startwerte für die Nährwerte, `nutrition.sql` setzt die BLV-Werte.

## Spätere Meilensteine

- **M3 Kochen:** Kochmodus (Vollbild, ein Schritt pro Ansicht, vorbelegte und verstellbare Timer, mehrere parallel, Timer über den Endzeitpunkt berechnet, Bildschirm bleibt an via Screen Wake Lock, Vorschau auf den nächsten Schritt), Bewertung am Ende, Notizen pro Rezept
- **M4 Komfort:** ~~Einstellungs-UI (Portionen, Referenzwerte, Einkaufstag, Kochtage, Tage mit wenig Zeit, Vorrat)~~ vorgezogen als Tab «Profil» (Kochtage und Tage mit wenig Zeit wählt man pro Woche, der Vorrat ist vorerst die Standardliste); offen: Ausschlüsse, Rezeptbuch mit Tab «Favoriten», Filter, Drag & Drop zwischen Tagen mit Hinweis, wenn die Haltbarkeitsregel verletzt wird
- **M5 Betrieb:** PWA mit Offline-Einkaufsliste (Abhaken offline in eine Warteschlange, Sync bei Verbindung; ~~App-Icon und Manifest~~ vorgezogen), ~~Import der Schweizer Nährwertdatenbank des BLV (Quellenhinweis in der App ist Pflicht)~~ vorgezogen, Import-Skript für die Sonntagsrezepte (JSON → Supabase)
- **Später:** Logins für Freunde (Registrierung öffnen), geteilte Einkaufsliste, Rezept-Import, feinere Gewichtung der Bewertungen in den Vorschlägen (die Grundregeln stehen unter «Bewertung und Vorschläge»)

## Ergänzungen aus der Umsetzung

Entscheide aus M1/M2, mit Mirko abgestimmt.

**Woche und Tage**
- Eine Woche beginnt am Montag (`week_start`). Ab Sonntag plant die App die kommende Woche, weil die Rezepte sonntags erscheinen.
- Gibt es für die Planungswoche noch keine Vorschläge, zeigt die App die neusten vorhandenen (bis der Sonntags-Import in M5 steht).
- Wochentage sind ISO-Nummern 1 (Montag) bis 7 (Sonntag), in `shopping_day` und `meal_plan_items.day`.
- «Tage nach dem Einkauf» wird im Wochenkreis gezählt: (Kochtag − Einkaufstag + 7) mod 7.
- Der Einkaufstag ist optional (Entscheid Mirko): `shopping_day` null = «Flexibel». Dann rechnet Regel 1 ab dem ersten Kochtag der Woche (`effectiveShoppingDay` in `src/lib/allocation.ts`), weil man spätestens dann einkauft. Woche, Planungsschritt und Einkaufsliste zeigen «Einkauf am …» nur mit festem Tag, sonst die Kalenderwoche.
- Kochtage und Tage mit wenig Zeit wählt man jede Woche im Planungsschritt (Entscheid Mirko), es gibt keine Standard-Kochtage. Ohne Plan ist kein Tag vorausgewählt, bei «Auswahl ändern» die Tage des bestehenden Plans. Gespeichert werden sie nicht separat: Die Kochtage ergeben sich aus den Plan-Einträgen.

**Zuteilung**
- `FRESH_MAX_DAYS_AFTER_SHOPPING = 2`: Mit Einkauf Mo und Kochtagen Mo/Mi/Fr wäre mit 1 nur der Montag für `frisch` zulässig, die Warnung käme fast jede Woche. Poulet und Fisch halten 2 Tage im Kühlschrank, Hackfleisch ist grenzwertig.
- Der Hinweis zur Haltbarkeit wird nicht mehr angezeigt (Entscheid Mirko). Regel 1 wirkt weiterhin in der Zuteilung.
- Kosten pro Variante, lexikografisch verglichen: (1) Summe der Tage über dem Frische-Limit, (2) Score aus Regel 2 und 3, (3) frische Rezepte möglichst früh, (4) frühe Kochtage zuerst füllen.
- Score: Regel 2 = Summe der aktiven Minuten auf Tagen mit wenig Zeit (ein leerer Tag mit wenig Zeit kostet 0). Regel 3 = 30 Punkte pro Paar aufeinanderfolgender belegter Kochtage mit gleicher Proteinquelle.
- Weniger Rezepte als Kochtage: Die übrigen Tage bleiben leer.

**Mengen und Einheiten**
- Einheiten: g, kg, ml, l, stk, el, tl, prise. Intern wird kg in g und l in ml umgerechnet.
- Rundung: g und ml auf 5 (mindestens 5), EL und TL auf 0.5 (mindestens 0.5), Stück und Prise ganzzahlig nach oben.
- Nährwerte: 1 ml ≈ 1 g, 1 EL ≈ 15 g, 1 TL ≈ 5 g, 1 Prise ≈ 0.5 g. Stück über `grams_per_piece`.
- Referenzwerte (reference_type) sind Gramm pro Portion, ungekocht. Die Menge wird in g ausgegeben.

**Datenbank**
- Zusätzlich zu den Kernfeldern: `created_at`/`updated_at`, `recipe_ingredients.position` für die Reihenfolge, Unique-Constraints (ein Plan pro User und Woche, eine Position pro Schritt).
- Neue User erhalten per Trigger `profiles`, `user_settings` (2 Portionen, kein fester Einkaufstag, Aktivität normal) und den Standard-Vorrat (`is_pantry_default`).
- `profiles.is_admin` kann ein User nicht selbst ändern.
- Der Plan wird über die Funktion `save_meal_plan` atomar gespeichert (Plan anlegen bzw. Einträge ersetzen).

**Kochmodus (M3)**
- Route `/kochen/:id?portionen=N`, ohne Tab-Leiste. Einstieg über «Kochen» in der Woche und «Jetzt kochen» im Rezeptdetail.
- Ansicht 0 ist die Übersicht «Bereitlegen» mit skalierten Zutaten und deiner Notiz. Danach folgt ein Schritt pro Ansicht und am Schluss die Bewertung. Die Zutaten sind jederzeit über «Zutaten» erreichbar.
- Timer: vorbelegt aus `timer_seconds`, mit ±1 Min verstellbar (auch während sie laufen). Ein klingelnder Timer lässt sich mit +1 Min schlummern. Mehrere laufen parallel und sind in einer Leiste oben auf jedem Schritt sichtbar.
- Die Restzeit wird immer aus dem Endzeitpunkt berechnet. Schritt, Portionen und Timer liegen in `localStorage` (12 h gültig), damit ein Reload oder ein von Safari verworfener Tab nichts verliert.
- Alarm per Web Audio (Ton, auf Android auch Vibration), nur solange der Kochmodus offen ist. Am iPhone schaltet der Stummschalter den Ton ab.
- Der Bildschirm bleibt per Screen Wake Lock an. Ohne Unterstützung erscheint ein Hinweis.

**Bewertung und Notizen (M3)**
- Bewertung am Ende des Kochmodus und im Rezeptdetail. Sie setzt `cooked_at`. In der Woche erscheint «Gekocht», wenn `cooked_at` in der Planungswoche liegt.
- Eine Notiz pro Rezept und User, bearbeitbar im Rezeptdetail und am Ende des Kochmodus. Sie wird in der Übersicht des Kochmodus angezeigt. Eine leere Notiz löscht den Eintrag.

**Optimierungen nach M3**
- Zutaten pro Schritt: Tabelle `recipe_step_ingredients` (Schritt, Rezeptzeile, `share` = Anteil der Menge, z.B. 0.75 des Öls). Eine Zutat steht beim Schritt, in dem sie zuerst abgemessen oder verwendet wird. Die Anteile einer Zeile ergeben zusammen 1. Mengen werden wie die Rezeptzeile skaliert und erst nach dem Anteil gerundet.
- Icon pro Schritt: `recipe_steps.action` (`ofen`, `schneiden`, `braten`, `kochen`, `mischen`, `wuerzen`, `auftauen`, `anrichten`), dargestellt als Emoji in einer Lime-Kachel mit der Schrittnummer, wie die Protein-Emoji, die für ein Rezept ohne Foto stehen (Entscheid Mirko): Ofen 🔥, Schneiden 🔪, Braten 🍳, Kochen 🍲, Mischen 🥣, Würzen 🧂, Auftauen ❄️, Anrichten 🍽️ (`STEP_ACTION_EMOJI`). Gilt im Kochmodus und in den Schritten des Rezepts. Import-JSON (M5) muss `action` und die Zutaten pro Schritt mitliefern.
- Bewertung: siehe «Bewertung und Vorschläge». Bewertet wird am Ende des Kochmodus («Und, wie war’s?») und im Rezept («Wie war’s?»).
- Wochenansicht als Kalender, radikal einfach: Titel mit der Kalenderwoche nach ISO 8601 («Woche 51», die Woche gehört zum Jahr ihres Donnerstags), darunter das Datum. Oben ein Wochenstreifen Mo–So im Stil des Logos (dunkelgrüne Fläche, gefüllter Lime-Kreis = Tag mit Gericht, leerer Kreis = freier Tag, Lime-Strich unter heute). Darunter eine Box pro Tag mit demselben Logo-Motiv als Markierung. Tage mit Gericht zeigen nur das Foto mit Titel, Zeit und Protein; «Kochen» steht rechts neben dem Tag, wo freie Tage ihr «+» haben, nach dem Bewerten steht dort «Gekocht» (siehe «Rezeptfotos»). Die Portionen sind in der Woche nicht verstellbar: Ein Plan übernimmt die Standard-Portionen aus dem Profil, das Rezeptdetail und der Kochmodus lassen sie pro Kochen anpassen. Freie Tage sind leise Boxen ohne Fläche; ab heute haben sie ein «+», das ein Rezept hinzufügt (zuerst die Vorschläge der Woche, dann weitere Rezepte, jeweils noch nicht eingeplante, mit den Standard-Portionen). «Heute» zeigt der dunkle Rahmen. Die Einkaufsliste steht als eigener Block unter den Tagen, «Auswahl ändern» als dezenter Textlink. Mit ‹ › lassen sich vergangene Wochen ansehen (nur lesen und kochen); geplant wird immer die Planungswoche.
- Die Bewertungsfrage «Wie war’s?» steht nicht mehr in der Woche (zu viel); bewertet wird am Ende des Kochmodus und im Rezept.
- Tab «Profil» (Route `/profil`, vorher «Küche» bzw. Einstellungen; `/kueche` und `/einstellungen` leiten um): Portionen, Proteinbedarf, Einkaufstag («Flexibel» oder Mo–So; ein zweites Tippen auf den gewählten Tag hebt ihn auf), Referenzwerte pro Portion, Nährwertquelle und Konto. Änderungen werden sofort gespeichert. Kochtage und Tage mit wenig Zeit stehen nicht mehr dort, sondern nur im Planungsschritt. Der Vorrat ist nicht mehr bearbeitbar; er bleibt auf der Einkaufsliste unter «Vorrat checken» (vorerst die Standardliste).

**Bewertung und Vorschläge**
- Drei Stufen, die gespeicherten Werte bleiben gleich: `nie_wieder` = 💩 «Ungeniessbar», `gut` = 👌 «Solid», `favorit` = 👑 «Crème de la Crème». Unter jedem Knopf steht klein die Wirkung: «Kommt nicht mehr», «Kommt ab und zu», «Kommt oft». Labels umbrechen ab 320 px Breite sauber.
- Wirkung (`weeklyOffer` und `isNeverSuggested` in `src/lib/suggestions.ts`):
  - 💩 wird nie mehr vorgeschlagen: nicht beim Planen und nicht im «+» der Woche. Im Tab «Rezepte» bleibt es sichtbar, dort lässt es sich umbewerten.
  - 👑 erscheint beim Planen jede Woche zusätzlich unter «Crème de la Crème» (im «+» der Woche unter «Diese Woche»), aber nie zwei Wochen hintereinander: War es im Plan der Vorwoche, setzt es eine Woche aus, auch wenn es unter den Wochenvorschlägen ist.
  - 👌 und unbewertete Rezepte kommen, wenn sie unter den Wochenvorschlägen sind. Sie werden nicht zusätzlich angeboten.
- Rezepte, die schon im Plan der Woche stehen, bleiben beim Ändern der Auswahl sichtbar und gewählt, auch wenn eine Regel sie sonst ausblenden würde.
- Unter «Weitere Rezepte» im «+» lässt sich jedes Rezept ausser 💩 von Hand einplanen.

**Referenzwerte pro Portion**
- Rezeptzeilen mit `reference_type` (nur g oder kg) nehmen die Menge nicht aus dem Rezept, sondern rechnen (eigener Wert oder Standard) × Portionen in g. Das gilt auch für die Zutaten pro Schritt (Anteil wie bisher). Die Rezeptmenge ist nur der Rückfall für einen unbekannten Typ.
- Im Profil steht pro Typ ein konkretes Beispiel mit einem Stepper direkt in der Zeile, damit sichtbar ist, dass sich jeder Wert anpassen lässt. Ein eigener Wert ist als Lime-Pille markiert, darunter steht klein der Standard. Standards in g pro Portion, ungekocht: Pasta für eine Carbonara (`pasta_hauptgang`) 100, Pasta als Beilage (`pasta_beilage`) 60, Reis für ein Thai Curry (`reis`) 75, Kartoffeln als Beilage (`kartoffeln`, auch Süsskartoffeln, in 25-g-Schritten) 250, Couscous für eine Bowl (`couscous_quinoa`, auch Quinoa und Bulgur) 70, Hackfleisch für eine Bolognese (`hackfleisch`) 125, Poulet für ein Geschnetzeltes (`fleisch`, auch Rind und Schwein) 125, Lachs für ein Ofengericht (`fisch`, auch anderer Fisch und Crevetten) 125. Alle übrigen in 5-g-Schritten.
- Herleitung: Schweizer Ernährungsempfehlungen (SGE/BLV 2024) nennen pro Hauptmahlzeit 45–75 g Getreide trocken, 200–300 g Kartoffeln und 100–120 g Fleisch oder Fisch. Die Standards liegen bewusst am oberen Rand; wer mehr isst, stellt den eigenen Wert ein (Entscheid Mirko).
- Der Wert gilt für jede Portion am Tisch, also den Durchschnitt des Haushalts einstellen.
- `user_reference_amounts` speichert nur eigene Werte (10 bis 600 g). Wer auf den Standard zurückstellt, löscht die Zeile.
- Das Import-JSON (M5) muss `reference_type` pro Zutat mitliefern.

**Nährwerte aus der Schweizer Nährwertdatenbank (BLV)**
- Quelle: Schweizer Nährwertdatenbank, BLV, Version 7.1 (naehrwertdaten.ch). Nutzung kostenlos und auch kommerziell erlaubt, mit Quellenvermerk. Der Vermerk steht in jeder Box «Nährwerte pro Portion» und im «Profil».
- Pro Zutat und 100 g gespeichert: kcal, kJ, Protein, Fett, davon gesättigte Fettsäuren, Kohlenhydrate (verfügbar), davon Zucker, Ballaststoffe (`fiber_per_100g`), Salz. Dazu `blv_id` und `blv_name`.
- Zuordnung in `supabase/nutrition/mapping.json`: Zutat → BLV-Lebensmittel. Fehlt eine Zutat im BLV, steht dort das nächste passende Lebensmittel (z.B. Skyr → Magerquark, Frühlingszwiebeln → Lauch, Dosen-Kidneybohnen → gekochte Bohnen) mit Begründung, oder eine Schätzung (Bouillonpulver, Pfeffer, Kreuzkümmel, Curry, Chiliflocken).
- `npm run nutrition:import` holt die Werte über die BLV-API, speichert sie in `supabase/nutrition/blv-snapshot.json` und erzeugt `supabase/nutrition.sql` (läuft nach `seed.sql`). `npm run nutrition:sql` erzeugt das SQL ohne Netz aus dem Snapshot. Fehlende BLV-Werte (z.B. Zucker bei Parmesan) werden 0 und als Warnung ausgegeben.
- Rezeptdetail, radikal einfach: Unter Foto, Titel und Beschreibung eine Kachel mit Protein pro Portion (hervorgehoben, «X % Tagesbedarf») und Zeit (aktive Minuten wie in den Listen, darunter «Y Min total»), darunter genau drei Merkmale: Proteinquelle, Küche, dann die Tags des Rezepts (ohne Doppelte, `recipeTagLabels` in `src/lib/recipeTags.ts`). Die Haltbarkeit steht nicht mehr dort, sie zählt nur für die Verteilung. «Details» in der Protein-Kachel (die ganze Kachel ist tippbar) öffnet darunter die Box «Nährwerte pro Portion»: Portionsgewicht (Summe der rohen Zutaten, auf 10 g gerundet), die volle Tabelle in der Reihenfolge einer Schweizer Etikette (Energie in kcal, darunter kJ, Fett, davon gesättigte Fettsäuren, Kohlenhydrate, davon Zucker, Ballaststoffe, Protein, Salz) und der Quellenvermerk. Jedes Rezept startet zugeklappt. Die Unterzeilen der Kacheln bleiben einzeilig (geprüft ab 320 px Breite). Rundung wie auf Etiketten: Energie auf 10, Gramm ab 10 g ganzzahlig, darunter auf 0.1 g, Salz auf 0.1 g.
- Quellenvermerk BLV: in der Box «Nährwerte pro Portion» und dauerhaft in «Profil → Nährwerte».
- Proteinbedarf pro Tag (Entscheid Mirko): der eigene Wert `protein_target_g` (20 bis 300 g), sonst Körpergewicht × Faktor, gerundet (`body_weight_kg` 30 bis 250 kg; `activity_level` normal = 1.0 g/kg, Sport = 1.6 g/kg), ohne Gewicht 80 g. Im Profil, so einfach wie möglich: oben gross der Wert pro Tag mit seiner Herleitung («78 kg × 1.6 g pro kg»), darunter Gewicht und «Normal» oder «Sport». Einen eigenen Wert gibt es erst nach «Wert selbst festlegen»; dann ersetzt ein Stepper (5-g-Schritte) Gewicht und Aktivität. Landet er auf dem berechneten Wert, wird der eigene Wert gelöscht, ebenso mit «Zurück auf berechnete X g».

**Rezeptfotos** (Entscheid Mirko: Rezepte mit Fotos, damit man schnell einen Überblick hat und sich das Gericht vorstellen kann)
- Jedes Rezept hat ein Foto (`recipes.image_url`): JPEG 1200 px breit im Format 4:3, öffentlicher Bucket `recipe-images`, ein Jahr im Cache, `?v=` wechselt bei jedem Import. Importiert wird per SQL mit `private.import_recipe_image` (siehe CLAUDE.md).
- Tab «Rezepte» und «Rezepte wählen»: Karten mit dem Foto oben über die ganze Breite (16:9), darunter der Titel (höchstens 3 Zeilen) und eine Zeile «12 Min · 52 g Protein» (aktive Minuten, Protein pro Portion). Keine Chips auf der Karte, das Foto zeigt das Gericht. Beim Planen sitzt der Haken oben rechts auf dem Foto; gewählt heisst Lime-Haken und dunkler Rahmen. Ab 640 px Breite zwei Spalten.
- Woche: das Foto quadratisch (88 px, unter 360 px Breite 72 px) neben Titel und derselben Zeile. «Kochen» steht rechts neben dem Tag, nach dem Bewerten ein leiser Haken mit «Gekocht» und dem Emoji der Bewertung. Ist die Zeile für einen langen Tag («Donnerstag») und das Wort zu schmal, bleiben nur Topf bzw. Haken (Screenreader hören das Wort trotzdem). Das «+» der freien Tage zeigt Zeilen mit 64-px-Fotos.
- Rezeptdetail: das Foto zuoberst, auf dem Handy über die ganze Breite (3:2, unten abgerundet), am Laptop in der Spalte (16:9). «Zurück» ist ein runder Knopf auf dem Foto. 3:2 statt 4:3, damit Protein und Zeit beim Öffnen über «Jetzt kochen» sichtbar sind. Dieses Foto lädt sofort und mit Vorrang.
- Kochmodus: das Foto (80 px) neben dem Titel der Übersicht.
- Laden: Bis ein Foto da ist, steht eine ruhige Fläche; dann blendet es kurz ein. Ein Foto, das die App schon geladen hat, erscheint sofort. Fotos weiter unten laden erst beim Scrollen. Fehlt das Foto oder lädt es nicht, steht die Emoji-Kachel der Proteinquelle da. Fotos sind dekorativ (leerer Alt-Text), der Titel steht immer daneben.
- Alle Ansichten laden dasselbe 1200-px-Bild (ca. 240 KB, einmal pro Rezept). Kleinere Vorschaubilder erst, wenn der Katalog gross wird.
- Speicher: Die Originale (PNG, ca. 7 MB pro Rezept) liegen unter `originals/`. Das Gratis-Kontingent von 1 GB reicht damit für etwa 140 Rezepte.

**Login und App auf dem iPhone**
- Login in zwei Schritten: E-Mail, dann der 6-stellige Code aus der Mail. Die Mail enthält zusätzlich den Link, der am Laptop weiterhin funktioniert. Grund: Die App auf dem Home-Bildschirm teilt ihren Speicher nicht mit Safari, ein Link würde dort einloggen und nicht in der App.
- Das Codefeld nimmt nur Ziffern an (auch eingefügt als «123 456»), schlägt den Code aus der Mail per iOS-Autofill vor und sendet nicht automatisch ab. «Neuen Code senden» und «Andere E-Mail» stehen als dezente Textbuttons darunter.
- Vorlage der Mail: `supabase/templates/magic_link.html`, im Supabase-Dashboard unter Authentication → Emails → Magic Link hinterlegt (Betreff «Dein Login-Code für Menüplan»). Code und Link sind 1 Stunde gültig.
- Testphase ohne Login (Entscheid Mirko): Sind `VITE_AUTO_LOGIN_EMAIL` und `VITE_AUTO_LOGIN_PASSWORD` gesetzt, meldet sich die App selbst mit diesem Testkonto an, auf allen Geräten dasselbe Konto. «Profil → Konto» zeigt das statt «Abmelden». Klappt die Anmeldung nicht (offline, Datenbank pausiert), erscheint «Keine Verbindung zur Datenbank» mit «Nochmals versuchen», nie die Login-Seite. Wieder einschalten: beide Variablen in Vercel löschen, neu deployen, Testkonto löschen. Das Passwort steht im App-Code, deshalb nur ein eigenes Testkonto ohne Admin-Rechte. Wer den Link kennt, landet während der Testphase in diesem Konto.
- App-Icon und Manifest vorgezogen aus M5: Das Logo ist das Icon auf dem Home-Bildschirm (PNG, iOS rundet die Ecken selbst). Die App öffnet sich ohne Safari-Leiste und startet in der Woche. Offline-Funktionen bleiben in M5.

**Betrieb**
- Die Gratis-Datenbank von Supabase pausiert nach 7 Tagen ohne Anfrage. Ein täglicher Vercel-Cron (`/api/keep-alive`, 04:17 UTC) ruft mit dem öffentlichen Key die Funktion `keep_alive()` auf und hält sie wach. Sie liest keine Daten; `anon` darf nur sie ausführen. Eine bereits pausierte Datenbank weckt der Cron nicht, sie wird im Supabase-Dashboard wiederhergestellt.
