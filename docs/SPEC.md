# Produktspezifikation

Referenz für alle Meilensteine. Ursprung: Anhang A des Auftrags «Menüplan-App, erste Version». Abschnitt «Ergänzungen aus der Umsetzung» am Ende hält Entscheide fest, die während der Umsetzung getroffen wurden.

## Datenmodell

Alle User-Daten hängen an `auth.uid()`. Rezepte und Zutaten können alle eingeloggten User lesen. Schreiben dürfen nur Admins (`profiles.is_admin`) bzw. Seed und Import mit Service-Key.

| Tabelle | Kernfelder |
|---|---|
| profiles | id (= auth.users.id), display_name, is_admin |
| user_settings | user_id, default_portions, shopping_day, cooking_days[], short_days[], excluded_tags[] |
| user_reference_amounts | user_id, side_type, grams_per_portion |
| user_pantry | user_id, ingredient_id |
| ingredients | id, name, category, default_unit, grams_per_piece, kcal/protein/carbs/fat/fiber pro 100 g, nutrition_source (`schaetzung` \| `blv`), is_pantry_default |
| recipes | id, title, description, image_url, base_portions, active_minutes, total_minutes, freshness (`frisch` \| `robust`), protein_source, cuisine, tags[] |
| recipe_ingredients | recipe_id, ingredient_id, amount, unit, side_type, note |
| recipe_steps | recipe_id, position, title, content, timer_seconds |
| weekly_suggestions | week_start (Montag), recipe_id, position |
| meal_plans | id, user_id, week_start |
| meal_plan_items | id, plan_id, recipe_id, day, portions |
| shopping_checks | plan_id, item_key, checked_at |
| manual_items | id, plan_id, label, category, checked |
| ratings | user_id, recipe_id, rating (`nie_wieder` \| `gut` \| `favorit`), cooked_at |
| recipe_notes | user_id, recipe_id, note |

RLS: Die User-Tabellen nutzen `user_id = auth.uid()` für alle Operationen. Tabellen, die am Plan hängen, prüfen den Besitz über `meal_plans.user_id`.

Wertebereiche:
- category (in dieser Reihenfolge angezeigt): gemuese_fruechte, fleisch_fisch, milch_eier, brot_backwaren, vorrat_trocken, tiefkuehl, sonstiges
- side_type: reis, pasta, quinoa, kartoffeln, couscous
- protein_source: fisch, gefluegel, rind, schwein, huelsenfruechte, eier_milch

## Logik

**Automatische Zuteilung**
- Eingaben: gewählte Rezepte, Kochtage, Einkaufstag, Tage mit wenig Zeit
- Regel 1 (hart): `frisch`-Rezepte spätestens 2 Tage nach dem Einkaufstag (Konstante `FRESH_MAX_DAYS_AFTER_SHOPPING = 2`; ursprünglich 1, angepasst in M1, siehe Ergänzungen)
- Regel 2 (weich): die Rezepte mit der kürzesten aktiven Kochzeit auf Tage mit wenig Zeit
- Regel 3 (weich): gleiche Proteinquelle nicht an zwei aufeinanderfolgenden Kochtagen
- Umsetzung: alle Permutationen durchrechnen (max. 7 Rezepte), Regel 1 als Filter, Regel 2 und 3 als Score, die beste Variante nehmen. Lässt sich Regel 1 nicht erfüllen: den bestmöglichen Plan nehmen und einen Hinweis anzeigen (z.B. «Lachs einfrieren oder später kaufen»).
- Mehr Rezepte als Kochtage: Hinweis anzeigen und die Auswahl reduzieren lassen

**Mengen und Nährwerte**
- Die Standard-Portionen kommen aus den Einstellungen und sind pro Gericht im Plan änderbar.
- Zutaten mit side_type: Menge = Referenzwert des Users × Portionen. Ohne Referenzwert gilt der Rezeptwert, skaliert.
- Alle übrigen Zutaten: amount × portions / base_portions. Gerundet wird g auf 5 g, Stück ganzzahlig nach oben.
- Nährwerte pro Portion werden aus den skalierten Mengen berechnet, Stück über grams_per_piece. Anzeige mit «ca.», Protein auf 1 g gerundet, kcal auf 10.

**Einkaufsliste**
- Sie wird aus dem aktuellen Plan berechnet und nicht als Kopie gespeichert. Gespeichert werden nur der Abhak-Status und manuelle Artikel.
- Zusammenführen nach ingredient_id und Einheit. g/kg und ml/l werden umgerechnet, unvereinbare Einheiten bleiben getrennt.
- item_key = `${ingredient_id}:${unit}`
- Zutaten aus dem Vorrat des Users erscheinen eingeklappt unter «Vorrat checken».
- Antippen einer Zeile zeigt, aus welchen Rezepten sie stammt.

**Bewertung** (Meilenstein 3): nie wieder / gut / Favorit. Setzt cooked_at und ersetzt damit sowohl einen Favoriten-Knopf als auch «als gekocht markieren».

## Seed-Rezepte (je 2 Basisportionen)

| Rezept | Frische | Proteinquelle | Aktiv |
|---|---|---|---|
| Ofenlachs mit Rosenkohl und Süsskartoffeln | frisch | fisch | 15 Min |
| Poulet-Teriyaki-Bowl mit Reis, Brokkoli und Edamame | frisch | gefluegel | 25 Min |
| Chili con Carne mit Kidneybohnen und Reis | frisch | rind | 20 Min |
| Rote-Linsen-Dal mit Spinat und Skyr | robust | huelsenfruechte | 15 Min |
| Shakshuka mit Kichererbsen und Feta | robust | eier_milch | 20 Min |
| Vollkornpasta mit Crevetten (TK), Zucchetti und Cherrytomaten | robust | fisch | 20 Min |

Ziel: mind. ca. 30 g Protein pro Portion, alle Zutaten bei Coop oder Migros erhältlich. Die Nährwerte sind vorerst Schätzungen (`nutrition_source = 'schaetzung'`).

## Spätere Meilensteine

- **M3 Kochen:** Kochmodus (Vollbild, ein Schritt pro Ansicht, vorbelegte und verstellbare Timer, mehrere parallel, Timer über den Endzeitpunkt berechnet, Bildschirm bleibt an via Screen Wake Lock, Vorschau auf den nächsten Schritt), Bewertung am Ende, Notizen pro Rezept
- **M4 Komfort:** ~~Einstellungs-UI (Portionen, Referenzwerte, Einkaufstag, Kochtage, Tage mit wenig Zeit, Vorrat)~~ vorgezogen als Seite «Küche»; offen: Ausschlüsse, Rezeptbuch mit Tab «Favoriten», Filter, Drag & Drop zwischen Tagen mit Hinweis, wenn die Haltbarkeitsregel verletzt wird
- **M5 Betrieb:** PWA mit Offline-Einkaufsliste (Abhaken offline in eine Warteschlange, Sync bei Verbindung; ~~App-Icon und Manifest~~ vorgezogen), ~~Import der Schweizer Nährwertdatenbank des BLV (Quellenhinweis in der App ist Pflicht)~~ vorgezogen, Import-Skript für die Sonntagsrezepte (JSON → Supabase)
- **Später:** Logins für Freunde (Registrierung öffnen), geteilte Einkaufsliste, Rezept-Import, Bewertungen automatisch in die Vorschläge einbeziehen

## Ergänzungen aus der Umsetzung

Entscheide aus M1/M2, mit Mirko abgestimmt.

**Woche und Tage**
- Eine Woche beginnt am Montag (`week_start`). Ab Sonntag plant die App die kommende Woche, weil die Rezepte sonntags erscheinen.
- Gibt es für die Planungswoche noch keine Vorschläge, zeigt die App die neusten vorhandenen (bis der Sonntags-Import in M5 steht).
- Wochentage sind ISO-Nummern 1 (Montag) bis 7 (Sonntag), in `shopping_day`, `cooking_days`, `short_days` und `meal_plan_items.day`.
- «Tage nach dem Einkauf» wird im Wochenkreis gezählt: (Kochtag − Einkaufstag + 7) mod 7.
- Die für eine Woche angepassten Kochtage und Tage mit wenig Zeit werden nicht separat gespeichert. Die Kochtage ergeben sich aus den Plan-Einträgen.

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
- Referenzwerte (side_type) sind Gramm pro Portion. Die Menge wird in g ausgegeben.

**Datenbank**
- Zusätzlich zu den Kernfeldern: `created_at`/`updated_at`, `recipe_ingredients.position` für die Reihenfolge, Unique-Constraints (ein Plan pro User und Woche, eine Position pro Schritt).
- Neue User erhalten per Trigger `profiles`, `user_settings` (2 Portionen, Einkauf Mo, Kochtage Mo/Mi/Fr) und den Standard-Vorrat (`is_pantry_default`).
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
- Icon pro Schritt: `recipe_steps.action` (`ofen`, `schneiden`, `braten`, `kochen`, `mischen`, `wuerzen`, `auftauen`, `anrichten`), dargestellt als eigenes Linien-Icon in einer Lime-Kachel mit der Schrittnummer. Import-JSON (M5) muss `action` und die Zutaten pro Schritt mitliefern.
- Bewertung: Die gespeicherten Werte bleiben gleich, die Texte zeigen, wie oft das Gericht wiederkommen soll: `nie_wieder` = «Einmal reicht» 🙅 (nicht wiederholen), `gut` = «Gerne wieder» 👍 (ab und zu), `favorit` = «Auf Dauerschleife» 🔥 (regelmässig). Bewertet wird am Ende des Kochmodus und im Rezept.
- Wochenansicht als Kalender, radikal einfach: oben ein Wochenstreifen Mo–So im Stil des Logos (dunkelgrüne Fläche, gefüllter Lime-Kreis = Tag mit Gericht, leerer Kreis = freier Tag, Lime-Strich unter heute). Darunter eine Box pro Tag mit demselben Logo-Motiv als Markierung. Tage mit Gericht zeigen nur die kompakte Rezeptzeile (Titel, Zeit, Protein), «Kochen» und die Portionen; nach dem Bewerten steht dort «Gekocht». Freie Tage sind leise Boxen ohne Fläche; ab heute haben sie ein «+», das ein Rezept hinzufügt (zuerst die Vorschläge der Woche, dann weitere Rezepte, jeweils noch nicht eingeplante, mit den Standard-Portionen). «Heute» zeigt der dunkle Rahmen. Die Einkaufsliste steht als eigener Block unter den Tagen, «Auswahl ändern» als dezenter Textlink. Mit ‹ › lassen sich vergangene Wochen ansehen (nur lesen und kochen); geplant wird immer die Planungswoche.
- Die Bewertungsfrage «Wie war’s?» steht nicht mehr in der Woche (zu viel); bewertet wird am Ende des Kochmodus und im Rezept.
- Seite «Küche» (vorher Einstellungen, Route `/kueche`): Portionen, Proteinbedarf pro Tag, Einkaufstag, Kochtage, Tage mit wenig Zeit, Beilagen pro Portion (Startwerte Reis 75 g, Pasta 90 g, Quinoa 70 g, Kartoffeln 250 g, Couscous 70 g, ungekocht) und Vorrat. Änderungen werden sofort gespeichert. Mindestens ein Kochtag bleibt immer gesetzt.

**Nährwerte aus der Schweizer Nährwertdatenbank (BLV)**
- Quelle: Schweizer Nährwertdatenbank, BLV, Version 7.1 (naehrwertdaten.ch). Nutzung kostenlos und auch kommerziell erlaubt, mit Quellenvermerk. Der Vermerk steht in jeder Nährwertkarte und in «Küche».
- Pro Zutat und 100 g gespeichert: kcal, kJ, Protein, Fett, davon gesättigte Fettsäuren, Kohlenhydrate (verfügbar), davon Zucker, Ballaststoffe (`fiber_per_100g`), Salz. Dazu `blv_id` und `blv_name`.
- Zuordnung in `supabase/nutrition/mapping.json`: Zutat → BLV-Lebensmittel. Fehlt eine Zutat im BLV, steht dort das nächste passende Lebensmittel (z.B. Skyr → Magerquark, Frühlingszwiebeln → Lauch, Dosen-Kidneybohnen → gekochte Bohnen) mit Begründung, oder eine Schätzung (Bouillonpulver, Pfeffer, Kreuzkümmel, Curry, Chiliflocken).
- `npm run nutrition:import` holt die Werte über die BLV-API, speichert sie in `supabase/nutrition/blv-snapshot.json` und erzeugt `supabase/nutrition.sql` (läuft nach `seed.sql`). `npm run nutrition:sql` erzeugt das SQL ohne Netz aus dem Snapshot. Fehlende BLV-Werte (z.B. Zucker bei Parmesan) werden 0 und als Warnung ausgegeben.
- Anzeige pro Portion, radikal einfach: Kachel Protein (hervorgehoben) mit «X % Tagesbedarf», Kachel Energie (kcal) mit «Y g pro Portion» (Summe der rohen Zutaten, auf 10 g gerundet), darunter nur Fett und Kohlenhydrate. Die Unterzeilen der Kacheln bleiben einzeilig (geprüft ab 320 px Breite). Ein dezenter Textbutton «Details anzeigen» blendet die volle Tabelle (Energie in kJ, Fett, davon gesättigte Fettsäuren, Kohlenhydrate, davon Zucker, Ballaststoffe, Salz) und den Quellenvermerk ein. Jedes Rezept startet in der einfachen Ansicht. Rundung wie auf Etiketten: Energie auf 10, Gramm ab 10 g ganzzahlig, darunter auf 0.1 g, Salz auf 0.1 g.
- Quellenvermerk BLV: in der Detailansicht jeder Nährwertkarte und dauerhaft in «Küche → Nährwerte».
- Proteinbedarf pro Tag: `user_settings.protein_target_g` (Standard 80 g, 20 bis 300 g), in «Küche» einstellbar. Hinweis dort: 0.8 g pro kg Körpergewicht, bei viel Sport 1.2 bis 1.6 g.

**Login und App auf dem iPhone**
- Login in zwei Schritten: E-Mail, dann der 6-stellige Code aus der Mail. Die Mail enthält zusätzlich den Link, der am Laptop weiterhin funktioniert. Grund: Die App auf dem Home-Bildschirm teilt ihren Speicher nicht mit Safari, ein Link würde dort einloggen und nicht in der App.
- Das Codefeld nimmt nur Ziffern an (auch eingefügt als «123 456»), schlägt den Code aus der Mail per iOS-Autofill vor und sendet nicht automatisch ab. «Neuen Code senden» und «Andere E-Mail» stehen als dezente Textbuttons darunter.
- Vorlage der Mail: `supabase/templates/magic_link.html`, im Supabase-Dashboard unter Authentication → Emails → Magic Link hinterlegt (Betreff «Dein Login-Code für Menüplan»). Code und Link sind 1 Stunde gültig.
- Testphase ohne Login (Entscheid Mirko): Sind `VITE_AUTO_LOGIN_EMAIL` und `VITE_AUTO_LOGIN_PASSWORD` gesetzt, meldet sich die App selbst mit diesem Testkonto an, auf allen Geräten dasselbe Konto. «Küche → Konto» zeigt das statt «Abmelden». Klappt die Anmeldung nicht (offline, Datenbank pausiert), erscheint «Keine Verbindung zur Datenbank» mit «Nochmals versuchen», nie die Login-Seite. Wieder einschalten: beide Variablen in Vercel löschen, neu deployen, Testkonto löschen. Das Passwort steht im App-Code, deshalb nur ein eigenes Testkonto ohne Admin-Rechte. Wer den Link kennt, landet während der Testphase in diesem Konto.
- App-Icon und Manifest vorgezogen aus M5: Das Logo ist das Icon auf dem Home-Bildschirm (PNG, iOS rundet die Ecken selbst). Die App öffnet sich ohne Safari-Leiste und startet in der Woche. Offline-Funktionen bleiben in M5.
