-- Seed data: ingredients, the recipe catalogue (3 recipes with photos) and the suggestions for the
-- planning week. Idempotent: can be run repeatedly (fixed UUIDs, upserts, child rows replaced).
-- Nutrition values per 100 g are starting estimates (nutrition_source = 'schaetzung');
-- supabase/nutrition.sql overwrites them with the BLV values, so run it after this file.
-- Recipe amounts are for base_portions = 2. Step texts and notes avoid absolute amounts,
-- because amounts are scaled in the app.
-- Photos live in the storage bucket recipe-images (imported with private.import_recipe_image,
-- see CLAUDE.md); the seed only stores their URLs.

begin;

-- ---------------------------------------------------------------------------
-- Ingredients
-- ---------------------------------------------------------------------------

insert into public.ingredients
  (id, name, category, default_unit, grams_per_piece,
   kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g,
   nutrition_source, is_pantry_default)
values
  -- Fleisch & Fisch
  ('a0000000-0000-4000-8000-000000000001', 'Lachsfilet', 'fleisch_fisch', 'g', null, 200, 20, 0, 13, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000002', 'Pouletbrust', 'fleisch_fisch', 'g', null, 105, 23, 0, 1.2, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000003', 'Rindshackfleisch', 'fleisch_fisch', 'g', null, 200, 20, 0, 13, 0, 'schaetzung', false),
  -- Tiefkühl
  ('a0000000-0000-4000-8000-000000000004', 'Crevetten, geschält (TK)', 'tiefkuehl', 'g', null, 75, 17, 0.5, 0.8, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000005', 'Edamame, geschält (TK)', 'tiefkuehl', 'g', null, 121, 11.9, 8.9, 5.2, 5.2, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000006', 'Blattspinat (TK)', 'tiefkuehl', 'g', null, 23, 2.9, 1.4, 0.4, 2.2, 'schaetzung', false),
  -- Gemüse & Früchte
  ('a0000000-0000-4000-8000-000000000007', 'Rosenkohl', 'gemuese_fruechte', 'g', null, 43, 3.4, 5, 0.3, 3.8, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000008', 'Süsskartoffeln', 'gemuese_fruechte', 'g', 300, 86, 1.6, 20, 0.1, 3, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000009', 'Zitronen', 'gemuese_fruechte', 'stk', 100, 29, 1.1, 3.2, 0.3, 2.8, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000010', 'Knoblauchzehen', 'gemuese_fruechte', 'stk', 4, 149, 6.4, 33, 0.5, 2.1, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000011', 'Brokkoli', 'gemuese_fruechte', 'g', 400, 34, 2.8, 4, 0.4, 2.6, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000012', 'Frühlingszwiebeln', 'gemuese_fruechte', 'stk', 15, 32, 1.8, 4.7, 0.2, 2.6, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000013', 'Ingwer', 'gemuese_fruechte', 'g', null, 80, 1.8, 15.8, 0.8, 2, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000014', 'Zwiebeln', 'gemuese_fruechte', 'stk', 150, 40, 1.1, 8, 0.1, 1.7, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000015', 'Peperoni, rot', 'gemuese_fruechte', 'stk', 180, 31, 1, 6, 0.3, 2.1, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000016', 'Zucchetti', 'gemuese_fruechte', 'stk', 250, 17, 1.2, 2.2, 0.3, 1.1, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000017', 'Cherrytomaten', 'gemuese_fruechte', 'g', null, 20, 0.9, 3, 0.2, 1.2, 'schaetzung', false),
  ('d45b3218-c33a-408f-9dab-4090e09ab3e3', 'Limetten', 'gemuese_fruechte', 'stk', 65, 24, 0.8, 2.9, 0.6, 2, 'schaetzung', false),
  ('0d3700f7-d271-432d-8761-89687b2aa655', 'Rote Zwiebeln', 'gemuese_fruechte', 'stk', 150, 39, 1.1, 6.3, 0.6, 1.9, 'schaetzung', false),
  ('771dfb50-9ce2-40db-b71d-bd48ad4297c5', 'Rüebli', 'gemuese_fruechte', 'stk', 100, 42, 0.6, 7.6, 0.4, 2.7, 'schaetzung', false),
  ('4be45407-e7da-487f-81a8-b86475a47bb1', 'Spitzkabis', 'gemuese_fruechte', 'g', null, 36, 1.4, 4.6, 0.6, 3.5, 'schaetzung', false),
  -- Milch & Eier
  ('a0000000-0000-4000-8000-000000000018', 'Skyr nature', 'milch_eier', 'g', null, 63, 11, 4, 0.2, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000019', 'Eier', 'milch_eier', 'stk', 55, 140, 12.5, 0.7, 9.7, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000020', 'Feta', 'milch_eier', 'g', null, 260, 17, 0.7, 21, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000021', 'Parmesan', 'milch_eier', 'g', null, 400, 35, 0, 29, 0, 'schaetzung', false),
  ('323f4a97-602a-41ff-beb7-28568494ea27', 'Tofu nature', 'milch_eier', 'g', null, 148, 14.7, 2.9, 8.5, 0.5, 'schaetzung', false),
  -- Brot & Backwaren
  ('a0000000-0000-4000-8000-000000000022', 'Ruchbrot', 'brot_backwaren', 'g', null, 240, 8.5, 46, 1.5, 5, 'schaetzung', false),
  -- Vorrat & Trocken
  ('a0000000-0000-4000-8000-000000000023', 'Basmatireis', 'vorrat_trocken', 'g', null, 350, 7.5, 78, 0.6, 1.3, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000024', 'Vollkornpasta', 'vorrat_trocken', 'g', null, 350, 13, 64, 2.5, 8, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000025', 'Rote Linsen', 'vorrat_trocken', 'g', null, 340, 25, 49, 1.5, 11, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000026', 'Kidneybohnen (Dose)', 'vorrat_trocken', 'g', null, 100, 7, 13, 0.5, 6.5, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000027', 'Kichererbsen (Dose)', 'vorrat_trocken', 'g', null, 120, 7, 15, 2.5, 6, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000028', 'Gehackte Tomaten (Dose)', 'vorrat_trocken', 'g', null, 22, 1.2, 3.5, 0.2, 1, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000029', 'Tomatenpüree', 'vorrat_trocken', 'el', null, 85, 4.5, 14, 0.5, 3, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000030', 'Sojasauce', 'vorrat_trocken', 'el', null, 60, 8, 6, 0, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000031', 'Honig', 'vorrat_trocken', 'el', null, 305, 0.4, 82, 0, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000032', 'Maizena', 'vorrat_trocken', 'tl', null, 350, 0.3, 86, 0.1, 0.9, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000033', 'Gemüsebouillon', 'vorrat_trocken', 'tl', null, 200, 10, 20, 9, 0, 'schaetzung', false),
  ('4c4cb581-3769-49ba-8f46-ca55bcb8352e', 'Erdnussmus', 'vorrat_trocken', 'el', null, 637, 26.8, 11.3, 51.9, 8.7, 'schaetzung', false),
  ('5accbeab-7775-4761-bf5e-e28af4ae3d5b', 'Passata', 'vorrat_trocken', 'g', null, 22, 1.1, 3.8, 0.1, 0.8, 'schaetzung', false),
  -- Default pantry (Öl, Salz, Pfeffer, Gewürze)
  ('a0000000-0000-4000-8000-000000000034', 'Olivenöl', 'vorrat_trocken', 'el', null, 884, 0, 0, 100, 0, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000035', 'Salz', 'vorrat_trocken', 'prise', null, 0, 0, 0, 0, 0, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000036', 'Pfeffer', 'vorrat_trocken', 'prise', null, 251, 10, 39, 3.3, 25, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000037', 'Paprikapulver', 'vorrat_trocken', 'tl', null, 282, 14, 18, 13, 35, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000038', 'Kreuzkümmel, gemahlen', 'vorrat_trocken', 'tl', null, 375, 18, 34, 22, 10.5, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000039', 'Currypulver', 'vorrat_trocken', 'tl', null, 325, 14, 25, 14, 53, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000040', 'Chiliflocken', 'vorrat_trocken', 'tl', null, 282, 13, 25, 14, 35, 'schaetzung', true),
  ('c986ff8c-4fd0-4684-9de1-5118f5f409f6', 'Oregano, getrocknet', 'vorrat_trocken', 'tl', null, 265, 9, 26.4, 4.3, 42.5, 'schaetzung', true)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  default_unit = excluded.default_unit,
  grams_per_piece = excluded.grams_per_piece,
  kcal_per_100g = excluded.kcal_per_100g,
  protein_per_100g = excluded.protein_per_100g,
  carbs_per_100g = excluded.carbs_per_100g,
  fat_per_100g = excluded.fat_per_100g,
  fiber_per_100g = excluded.fiber_per_100g,
  nutrition_source = excluded.nutrition_source,
  is_pantry_default = excluded.is_pantry_default;

-- ---------------------------------------------------------------------------
-- Recipes
-- status is set on insert only: re-running the seed never publishes a draft or
-- unpublishes a recipe (publishing is the admin's decision, see CLAUDE.md).
-- ---------------------------------------------------------------------------

insert into public.recipes
  (id, title, description, image_url, base_portions, active_minutes, total_minutes,
   freshness, protein_source, cuisine, tags, status)
values
  ('3a503104-153f-4aa2-b800-53319871264d',
   'Ofen-Poulet mit Kichererbsen, Peperoni und Skyr-Dip',
   'Alles auf ein Blech, der Ofen macht den Rest. Warm oder kalt gut fürs Mittagessen am Folgetag.',
   'https://hpmjfbpxtllzrdkakaiw.supabase.co/storage/v1/object/public/recipe-images/3a503104-153f-4aa2-b800-53319871264d.jpg?v=1797399376303',
   2, 12, 35, 'frisch', 'gefluegel', 'Orientalisch', '{ofen,meal-prep}', 'veroeffentlicht'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f',
   'Tofu-Erdnuss-Pfanne mit Spitzkabis und Reis',
   'Goldbraun gebratener Tofu mit Spitzkabis, Edamame und schneller Erdnusssauce. Alle Zutaten halten sich gut eine Woche.',
   'https://hpmjfbpxtllzrdkakaiw.supabase.co/storage/v1/object/public/recipe-images/ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f.jpg?v=1797399403344',
   2, 14, 25, 'robust', 'huelsenfruechte', 'Asiatisch inspiriert', '{vegetarisch,pfanne}', 'veroeffentlicht'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854',
   'Rindshack-Linsen-Bolognese mit Vollkornpasta',
   'Klassische Bolognese, mit roten Linsen gestreckt: mehr Protein und Ballaststoffe, lässt sich gut aufwärmen und einfrieren.',
   'https://hpmjfbpxtllzrdkakaiw.supabase.co/storage/v1/object/public/recipe-images/1f38d1c3-efb3-4ede-8519-d9864aa45854.jpg?v=1797399403511',
   2, 12, 30, 'frisch', 'rind', 'Italienisch', '{pasta,einfrierbar,meal-prep}', 'veroeffentlicht')
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  image_url = excluded.image_url,
  base_portions = excluded.base_portions,
  active_minutes = excluded.active_minutes,
  total_minutes = excluded.total_minutes,
  freshness = excluded.freshness,
  protein_source = excluded.protein_source,
  cuisine = excluded.cuisine,
  tags = excluded.tags;

-- Replace child rows of the seed recipes.
delete from public.recipe_ingredients
where recipe_id in ('3a503104-153f-4aa2-b800-53319871264d', 'ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', '1f38d1c3-efb3-4ede-8519-d9864aa45854');

delete from public.recipe_steps
where recipe_id in ('3a503104-153f-4aa2-b800-53319871264d', 'ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', '1f38d1c3-efb3-4ede-8519-d9864aa45854');

-- ---------------------------------------------------------------------------
-- Recipe ingredients (amounts for 2 portions)
-- Lines with a reference_type take their amount from the reference (g per portion,
-- standard or the user's value, docs/SPEC.md «Referenzwerte»); amount is only a fallback.
-- ---------------------------------------------------------------------------

insert into public.recipe_ingredients (recipe_id, ingredient_id, position, amount, unit, reference_type, note)
values
  -- Ofen-Poulet
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000002', 1, 300, 'g', 'fleisch', null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000027', 2, 250, 'g', null, 'abgetropft'),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000015', 3, 2, 'stk', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', '0d3700f7-d271-432d-8761-89687b2aa655', 4, 1, 'stk', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000034', 5, 2, 'el', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000037', 6, 2, 'tl', null, 'geräuchert'),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000038', 7, 1, 'tl', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000018', 8, 150, 'g', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000010', 9, 1, 'stk', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000009', 10, 0.5, 'stk', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000035', 11, 2, 'prise', null, null),
  ('3a503104-153f-4aa2-b800-53319871264d', 'a0000000-0000-4000-8000-000000000036', 12, 1, 'prise', null, null),
  -- Tofu-Erdnuss-Pfanne
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', '323f4a97-602a-41ff-beb7-28568494ea27', 1, 400, 'g', null, 'fest'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000005', 2, 150, 'g', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', '4be45407-e7da-487f-81a8-b86475a47bb1', 3, 300, 'g', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000015', 4, 1, 'stk', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000023', 5, 150, 'g', 'reis', null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000034', 6, 1, 'el', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', '4c4cb581-3769-49ba-8f46-ca55bcb8352e', 7, 2, 'el', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000030', 8, 3, 'el', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'd45b3218-c33a-408f-9dab-4090e09ab3e3', 9, 1, 'stk', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000031', 10, 1, 'tl', null, null),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 'a0000000-0000-4000-8000-000000000035', 11, 1, 'prise', null, null),
  -- Rindshack-Linsen-Bolognese
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000003', 1, 250, 'g', 'hackfleisch', null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000025', 2, 80, 'g', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', '5accbeab-7775-4761-bf5e-e28af4ae3d5b', 3, 500, 'g', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000024', 4, 160, 'g', 'pasta_hauptgang', null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000014', 5, 1, 'stk', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000010', 6, 1, 'stk', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', '771dfb50-9ce2-40db-b71d-bd48ad4297c5', 7, 1, 'stk', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000034', 8, 1, 'tl', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'c986ff8c-4fd0-4684-9de1-5118f5f409f6', 9, 1, 'tl', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000021', 10, 20, 'g', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000035', 11, 2, 'prise', null, null),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 'a0000000-0000-4000-8000-000000000036', 12, 1, 'prise', null, null);

-- ---------------------------------------------------------------------------
-- Recipe steps (timer_seconds prefilled for the cooking mode)
-- ---------------------------------------------------------------------------

insert into public.recipe_steps (recipe_id, position, title, content, timer_seconds, action)
values
  -- Ofen-Poulet
  ('3a503104-153f-4aa2-b800-53319871264d', 1, 'Ofen vorheizen',
   'Ofen auf 220 °C Ober-/Unterhitze (Umluft 200 °C) vorheizen.', null, 'ofen'),
  ('3a503104-153f-4aa2-b800-53319871264d', 2, 'Schneiden',
   'Peperoni in 3-cm-Stücke, Zwiebel in Spalten und Poulet in 3-cm-Würfel schneiden. Kichererbsen abspülen und abtropfen lassen.', null, 'schneiden'),
  ('3a503104-153f-4aa2-b800-53319871264d', 3, 'Blech belegen',
   'Alles auf einem mit Backpapier belegten Blech mit Olivenöl, Paprika, Kreuzkümmel, Salz und Pfeffer mischen und verteilen.', null, 'wuerzen'),
  ('3a503104-153f-4aa2-b800-53319871264d', 4, 'Backen',
   'In der Ofenmitte backen, bis das Poulet durchgegart ist.', 1260, 'ofen'),
  ('3a503104-153f-4aa2-b800-53319871264d', 5, 'Dip rühren',
   'Skyr mit gepresstem Knoblauch, Zitronensaft und Salz verrühren.', null, 'mischen'),
  ('3a503104-153f-4aa2-b800-53319871264d', 6, 'Anrichten',
   'Mit dem Dip anrichten. Reste in eine Box füllen und den Dip separat aufbewahren, sie schmecken auch kalt.', null, 'anrichten'),
  -- Tofu-Erdnuss-Pfanne
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 1, 'Reis kochen',
   'Reis mit der 1.5-fachen Menge Wasser und etwas Salz aufkochen. Zugedeckt bei kleiner Hitze garen.', 720, 'kochen'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 2, 'Tofu vorbereiten',
   'Tofu abtropfen, mit Küchenpapier trocken tupfen und in 2-cm-Würfel schneiden.', null, 'schneiden'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 3, 'Tofu braten',
   'Öl in einer grossen Bratpfanne stark erhitzen, Tofu rundum goldbraun braten.', 480, 'braten'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 4, 'Gemüse und Sauce',
   'Währenddessen Spitzkabis und Peperoni in feine Streifen schneiden. Erdnussmus, Sojasauce, Limettensaft und Honig mit einem Schuss Wasser glatt rühren.', null, 'schneiden'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 5, 'Gemüse braten',
   'Kabis, Peperoni und die gefrorenen Edamame zum Tofu geben und unter Rühren mitbraten.', 240, 'braten'),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f', 6, 'Fertigstellen',
   'Sauce dazugeben, kurz ziehen lassen und abschmecken. Mit dem Reis servieren.', 60, 'anrichten'),
  -- Rindshack-Linsen-Bolognese
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 1, 'Wasser aufsetzen',
   'Salzwasser für die Pasta aufsetzen.', null, 'kochen'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 2, 'Vorbereiten',
   'Zwiebel und Knoblauch fein hacken, Rüebli grob raffeln. Linsen in einem Sieb abspülen.', null, 'schneiden'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 3, 'Hack anbraten',
   'Öl in einer weiten Pfanne erhitzen, Hackfleisch darin krümelig anbraten.', 300, 'braten'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 4, 'Gemüse dünsten',
   'Zwiebel, Knoblauch und Rüebli dazugeben und mitdünsten.', 120, 'braten'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 5, 'Köcheln',
   'Linsen, Passata, Oregano, Salz, Pfeffer und etwa 1 dl Wasser pro Portion dazugeben. Zugedeckt köcheln, ab und zu rühren und bei Bedarf Wasser nachgiessen.', 900, 'kochen'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 6, 'Pasta kochen',
   'In der Zwischenzeit die Pasta nach Packungsangabe im Salzwasser kochen und abgiessen.', 600, 'kochen'),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854', 7, 'Anrichten',
   'Sauce abschmecken und mit der Pasta und geriebenem Parmesan servieren. Reste der Sauce lassen sich gut einfrieren.', null, 'anrichten');

-- ---------------------------------------------------------------------------
-- Ingredients per step (share = part of the recipe line used in this step).
-- Rule: an ingredient is listed at the step where it is first measured or used.
-- ---------------------------------------------------------------------------

insert into public.recipe_step_ingredients (step_id, recipe_ingredient_id, share)
select s.id, ri.id, m.share
from (values
  -- Ofen-Poulet
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 2, 'a0000000-0000-4000-8000-000000000002'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 2, 'a0000000-0000-4000-8000-000000000027'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 2, 'a0000000-0000-4000-8000-000000000015'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 2, '0d3700f7-d271-432d-8761-89687b2aa655'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 3, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 3, 'a0000000-0000-4000-8000-000000000037'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 3, 'a0000000-0000-4000-8000-000000000038'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 3, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 3, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 5, 'a0000000-0000-4000-8000-000000000018'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 5, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 5, 'a0000000-0000-4000-8000-000000000009'::uuid, 1),
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 5, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  -- Tofu-Erdnuss-Pfanne
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 1, 'a0000000-0000-4000-8000-000000000023'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 1, 'a0000000-0000-4000-8000-000000000035'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 2, '323f4a97-602a-41ff-beb7-28568494ea27'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 3, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, '4be45407-e7da-487f-81a8-b86475a47bb1'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, 'a0000000-0000-4000-8000-000000000015'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, '4c4cb581-3769-49ba-8f46-ca55bcb8352e'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, 'a0000000-0000-4000-8000-000000000030'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, 'd45b3218-c33a-408f-9dab-4090e09ab3e3'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 4, 'a0000000-0000-4000-8000-000000000031'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 5, 'a0000000-0000-4000-8000-000000000005'::uuid, 1),
  -- Rindshack-Linsen-Bolognese
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 1, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 2, 'a0000000-0000-4000-8000-000000000025'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 2, 'a0000000-0000-4000-8000-000000000014'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 2, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 2, '771dfb50-9ce2-40db-b71d-bd48ad4297c5'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 3, 'a0000000-0000-4000-8000-000000000003'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 3, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 5, '5accbeab-7775-4761-bf5e-e28af4ae3d5b'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 5, 'c986ff8c-4fd0-4684-9de1-5118f5f409f6'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 5, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 5, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 6, 'a0000000-0000-4000-8000-000000000024'::uuid, 1),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 7, 'a0000000-0000-4000-8000-000000000021'::uuid, 1)
) as m (recipe_id, step_position, ingredient_id, share)
join public.recipe_steps s on s.recipe_id = m.recipe_id and s.position = m.step_position
join public.recipe_ingredients ri on ri.recipe_id = m.recipe_id and ri.ingredient_id = m.ingredient_id;

-- ---------------------------------------------------------------------------
-- Weekly suggestions for the planning week
-- (Monday of the current week; from Sunday on, the coming week)
-- ---------------------------------------------------------------------------

insert into public.weekly_suggestions (week_start, recipe_id, position)
select
  date_trunc('week', ((now() at time zone 'Europe/Zurich')::date + 1)::timestamp)::date,
  r.id,
  r.position
from (values
  ('3a503104-153f-4aa2-b800-53319871264d'::uuid, 1),
  ('ae31d5b5-1df4-41c4-8d38-2cec84cbaf3f'::uuid, 2),
  ('1f38d1c3-efb3-4ede-8519-d9864aa45854'::uuid, 3)
) as r (id, position)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Default pantry for existing users that have none yet
-- ---------------------------------------------------------------------------

insert into public.user_pantry (user_id, ingredient_id)
select u.id, i.id
from auth.users u
cross join public.ingredients i
where i.is_pantry_default
  and not exists (select 1 from public.user_pantry p where p.user_id = u.id)
on conflict do nothing;

commit;
