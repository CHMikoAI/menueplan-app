-- Seed data: ingredients, the first 6 recipes and the suggestions for the planning week.
-- Idempotent: can be run repeatedly (fixed UUIDs, upserts, child rows replaced).
-- Nutrition values per 100 g are estimates (nutrition_source = 'schaetzung').
-- Recipe amounts are for base_portions = 2. Step texts avoid absolute amounts,
-- because amounts are scaled in the app.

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
  -- Milch & Eier
  ('a0000000-0000-4000-8000-000000000018', 'Skyr nature', 'milch_eier', 'g', null, 63, 11, 4, 0.2, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000019', 'Eier', 'milch_eier', 'stk', 55, 140, 12.5, 0.7, 9.7, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000020', 'Feta', 'milch_eier', 'g', null, 260, 17, 0.7, 21, 0, 'schaetzung', false),
  ('a0000000-0000-4000-8000-000000000021', 'Parmesan', 'milch_eier', 'g', null, 400, 35, 0, 29, 0, 'schaetzung', false),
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
  -- Default pantry (Öl, Salz, Pfeffer, Gewürze)
  ('a0000000-0000-4000-8000-000000000034', 'Olivenöl', 'vorrat_trocken', 'el', null, 884, 0, 0, 100, 0, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000035', 'Salz', 'vorrat_trocken', 'prise', null, 0, 0, 0, 0, 0, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000036', 'Pfeffer', 'vorrat_trocken', 'prise', null, 251, 10, 39, 3.3, 25, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000037', 'Paprikapulver', 'vorrat_trocken', 'tl', null, 282, 14, 18, 13, 35, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000038', 'Kreuzkümmel, gemahlen', 'vorrat_trocken', 'tl', null, 375, 18, 34, 22, 10.5, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000039', 'Currypulver', 'vorrat_trocken', 'tl', null, 325, 14, 25, 14, 53, 'schaetzung', true),
  ('a0000000-0000-4000-8000-000000000040', 'Chiliflocken', 'vorrat_trocken', 'tl', null, 282, 13, 25, 14, 35, 'schaetzung', true)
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
-- ---------------------------------------------------------------------------

insert into public.recipes
  (id, title, description, image_url, base_portions, active_minutes, total_minutes,
   freshness, protein_source, cuisine, tags)
values
  ('b0000000-0000-4000-8000-000000000001',
   'Ofenlachs mit Rosenkohl und Süsskartoffeln',
   'Alles auf einem Blech: Der Lachs gart auf dem Gemüse, während du nichts tun musst.',
   null, 2, 15, 40, 'frisch', 'fisch', 'Europäisch', '{ofen,glutenfrei}'),
  ('b0000000-0000-4000-8000-000000000002',
   'Poulet-Teriyaki-Bowl mit Reis, Brokkoli und Edamame',
   'Glänzendes Teriyaki-Poulet mit knackigem Gemüse und viel Protein aus Poulet und Edamame.',
   null, 2, 25, 30, 'frisch', 'gefluegel', 'Japanisch inspiriert', '{bowl}'),
  ('b0000000-0000-4000-8000-000000000003',
   'Chili con Carne mit Kidneybohnen und Reis',
   'Der Klassiker aus einer Pfanne. Schmeckt aufgewärmt am nächsten Tag noch besser.',
   null, 2, 20, 40, 'frisch', 'rind', 'Tex-Mex', '{scharf,glutenfrei}'),
  ('b0000000-0000-4000-8000-000000000004',
   'Rote-Linsen-Dal mit Spinat und Skyr',
   'Cremiges Dal aus dem Vorrat, mit TK-Spinat und einem Klecks Skyr für extra Protein.',
   null, 2, 15, 35, 'robust', 'huelsenfruechte', 'Indisch', '{vegetarisch,glutenfrei}'),
  ('b0000000-0000-4000-8000-000000000005',
   'Shakshuka mit Kichererbsen und Feta',
   'In würziger Tomatensauce gestockte Eier, mit Kichererbsen und Feta. Dazu Brot zum Auftunken.',
   null, 2, 20, 30, 'robust', 'eier_milch', 'Nordafrikanisch', '{vegetarisch,pfanne}'),
  ('b0000000-0000-4000-8000-000000000006',
   'Vollkornpasta mit Crevetten (TK), Zucchetti und Cherrytomaten',
   'Schnelle Pasta mit Crevetten aus dem Tiefkühler, Zitrone und etwas Chili.',
   null, 2, 20, 25, 'robust', 'fisch', 'Italienisch', '{pasta,scharf}')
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
where recipe_id in (
  'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002',
  'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004',
  'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000006'
);

delete from public.recipe_steps
where recipe_id in (
  'b0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002',
  'b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004',
  'b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000006'
);

-- ---------------------------------------------------------------------------
-- Recipe ingredients (amounts for 2 portions)
-- Lines with a reference_type take their amount from the reference (g per portion,
-- standard or the user's value, docs/SPEC.md «Referenzwerte»); amount is only a fallback.
-- ---------------------------------------------------------------------------

insert into public.recipe_ingredients (recipe_id, ingredient_id, position, amount, unit, reference_type, note)
values
  -- 1 Ofenlachs
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 1, 260, 'g', 'fisch', 'mit oder ohne Haut'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000008', 2, 400, 'g', 'kartoffeln', null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000007', 3, 400, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000009', 4, 1, 'stk', null, 'Schale und Saft'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000010', 5, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000034', 6, 2, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000037', 7, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000035', 8, 2, 'prise', null, null),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000036', 9, 1, 'prise', null, null),
  -- 2 Poulet-Teriyaki-Bowl
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 1, 250, 'g', 'fleisch', null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000023', 2, 150, 'g', 'reis', null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000011', 3, 300, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000005', 4, 150, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000012', 5, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000030', 6, 4, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000031', 7, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000013', 8, 10, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000010', 9, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000032', 10, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000034', 11, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000035', 12, 1, 'prise', null, null),
  -- 3 Chili con Carne
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 1, 250, 'g', 'hackfleisch', null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000026', 2, 250, 'g', null, 'abgetropft'),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000028', 3, 400, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000023', 4, 120, 'g', 'reis', null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000014', 5, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000015', 6, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000010', 7, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000029', 8, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000038', 9, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000037', 10, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000040', 11, 0.5, 'tl', null, 'nach Geschmack'),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000034', 12, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000035', 13, 2, 'prise', null, null),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000036', 14, 1, 'prise', null, null),
  -- 4 Rote-Linsen-Dal
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000025', 1, 200, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000028', 2, 400, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000006', 3, 200, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000018', 4, 200, 'g', null, 'zum Servieren'),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000014', 5, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000010', 6, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000013', 7, 10, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000033', 8, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000039', 9, 2, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000038', 10, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000034', 11, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000035', 12, 2, 'prise', null, null),
  -- 5 Shakshuka
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000019', 1, 4, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000027', 2, 240, 'g', null, 'abgetropft'),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000028', 3, 400, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000020', 4, 100, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000015', 5, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000014', 6, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000010', 7, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000022', 8, 100, 'g', null, 'zum Auftunken'),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000038', 9, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000037', 10, 1, 'tl', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000034', 11, 1, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000035', 12, 2, 'prise', null, null),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000036', 13, 1, 'prise', null, null),
  -- 6 Vollkornpasta mit Crevetten
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000024', 1, 180, 'g', 'pasta_hauptgang', null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000004', 2, 250, 'g', 'fisch', null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000016', 3, 1, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000017', 4, 250, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000021', 5, 30, 'g', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000009', 6, 1, 'stk', null, 'Saft'),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000010', 7, 2, 'stk', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000040', 8, 0.5, 'tl', null, 'nach Geschmack'),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000034', 9, 2, 'el', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000035', 10, 2, 'prise', null, null),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000036', 11, 1, 'prise', null, null);

-- ---------------------------------------------------------------------------
-- Recipe steps (timer_seconds prefilled for the cooking mode in M3)
-- ---------------------------------------------------------------------------

insert into public.recipe_steps (recipe_id, position, title, content, timer_seconds, action)
values
  -- 1 Ofenlachs
  ('b0000000-0000-4000-8000-000000000001', 1, 'Ofen vorheizen',
   'Ofen auf 200 °C Umluft vorheizen. Süsskartoffeln schälen und in etwa 2 cm grosse Würfel schneiden.', null, 'ofen'),
  ('b0000000-0000-4000-8000-000000000001', 2, 'Gemüse vorbereiten',
   'Rosenkohl rüsten und halbieren. Mit den Süsskartoffeln, drei Vierteln des Öls, Paprika, Salz und Pfeffer auf einem Blech mischen.', null, 'schneiden'),
  ('b0000000-0000-4000-8000-000000000001', 3, 'Gemüse backen',
   'Blech in die Ofenmitte schieben und das Gemüse backen.', 900, 'ofen'),
  ('b0000000-0000-4000-8000-000000000001', 4, 'Lachs würzen',
   'Knoblauch pressen und mit dem restlichen Öl, abgeriebener Zitronenschale und etwas Salz mischen. Lachs damit bestreichen.', null, 'wuerzen'),
  ('b0000000-0000-4000-8000-000000000001', 5, 'Lachs dazugeben',
   'Gemüse wenden, Lachs auf das Blech legen und alles fertig backen, bis der Lachs innen glasig ist.', 720, 'ofen'),
  ('b0000000-0000-4000-8000-000000000001', 6, 'Anrichten',
   'Mit Zitronensaft beträufeln und sofort servieren.', null, 'anrichten'),
  -- 2 Poulet-Teriyaki-Bowl
  ('b0000000-0000-4000-8000-000000000002', 1, 'Reis kochen',
   'Reis mit der 1.5-fachen Menge Wasser und etwas Salz aufkochen. Zugedeckt bei kleiner Hitze garen.', 720, 'kochen'),
  ('b0000000-0000-4000-8000-000000000002', 2, 'Sauce anrühren',
   'Ingwer reiben und Knoblauch pressen. Mit Sojasauce, Honig, Maizena und einem Schuss Wasser glatt rühren.', null, 'mischen'),
  ('b0000000-0000-4000-8000-000000000002', 3, 'Gemüse garen',
   'Brokkoli in Röschen teilen. Mit den Edamame in wenig Salzwasser garen und abgiessen.', 240, 'kochen'),
  ('b0000000-0000-4000-8000-000000000002', 4, 'Poulet anbraten',
   'Poulet in mundgerechte Stücke schneiden. Im heissen Öl bei mittlerer bis hoher Hitze rundum goldbraun anbraten.', 360, 'braten'),
  ('b0000000-0000-4000-8000-000000000002', 5, 'Glasieren',
   'Sauce dazugiessen und unter Rühren einköcheln lassen, bis sie glänzt und am Poulet haftet.', 120, 'braten'),
  ('b0000000-0000-4000-8000-000000000002', 6, 'Anrichten',
   'Reis, Gemüse und Poulet in Schalen anrichten. Frühlingszwiebeln in Ringe schneiden und darüberstreuen.', null, 'anrichten'),
  -- 3 Chili con Carne
  ('b0000000-0000-4000-8000-000000000003', 1, 'Vorbereiten',
   'Zwiebel und Knoblauch fein hacken, Peperoni in Würfel schneiden. Kidneybohnen abspülen und abtropfen lassen.', null, 'schneiden'),
  ('b0000000-0000-4000-8000-000000000003', 2, 'Hackfleisch anbraten',
   'Öl in einer weiten Pfanne erhitzen. Hackfleisch darin krümelig anbraten.', 300, 'braten'),
  ('b0000000-0000-4000-8000-000000000003', 3, 'Gemüse und Gewürze',
   'Zwiebel, Knoblauch und Peperoni dazugeben und mitbraten. Tomatenpüree, Kreuzkümmel, Paprika und Chili kurz mitrösten.', 180, 'braten'),
  ('b0000000-0000-4000-8000-000000000003', 4, 'Köcheln',
   'Tomaten und Kidneybohnen dazugeben, mit Salz und Pfeffer würzen und zugedeckt köcheln lassen.', 1200, 'kochen'),
  ('b0000000-0000-4000-8000-000000000003', 5, 'Reis kochen',
   'In der Zwischenzeit Reis mit der 1.5-fachen Menge Wasser und etwas Salz aufkochen. Zugedeckt bei kleiner Hitze garen.', 720, 'kochen'),
  ('b0000000-0000-4000-8000-000000000003', 6, 'Anrichten',
   'Chili abschmecken und mit dem Reis servieren.', null, 'anrichten'),
  -- 4 Rote-Linsen-Dal
  ('b0000000-0000-4000-8000-000000000004', 1, 'Vorbereiten',
   'Zwiebel fein hacken, Knoblauch pressen und Ingwer reiben. Linsen in einem Sieb spülen, bis das Wasser klar ist.', null, 'schneiden'),
  ('b0000000-0000-4000-8000-000000000004', 2, 'Anschwitzen',
   'Öl in einer Pfanne erhitzen. Zwiebel andünsten, dann Knoblauch, Ingwer, Curry und Kreuzkümmel kurz mitdünsten.', 240, 'braten'),
  ('b0000000-0000-4000-8000-000000000004', 3, 'Köcheln',
   'Linsen, Tomaten und Bouillon dazugeben und knapp mit Wasser bedecken (etwa 2.5 dl pro Portion). Aufkochen und offen köcheln lassen, ab und zu rühren.', 900, 'kochen'),
  ('b0000000-0000-4000-8000-000000000004', 4, 'Spinat dazugeben',
   'Gefrorenen Spinat dazugeben und mitköcheln, bis er aufgetaut ist. Mit Salz abschmecken.', 300, 'kochen'),
  ('b0000000-0000-4000-8000-000000000004', 5, 'Anrichten',
   'Dal in Schalen anrichten und mit je einem grossen Löffel Skyr servieren.', null, 'anrichten'),
  -- 5 Shakshuka
  ('b0000000-0000-4000-8000-000000000005', 1, 'Vorbereiten',
   'Zwiebel und Peperoni in feine Streifen schneiden, Knoblauch hacken. Kichererbsen abspülen und abtropfen lassen.', null, 'schneiden'),
  ('b0000000-0000-4000-8000-000000000005', 2, 'Sauce ansetzen',
   'Öl in einer Bratpfanne erhitzen. Zwiebel und Peperoni andünsten, dann Knoblauch, Kreuzkümmel und Paprika kurz mitdünsten.', 300, 'braten'),
  ('b0000000-0000-4000-8000-000000000005', 3, 'Einköcheln',
   'Tomaten und Kichererbsen dazugeben, mit Salz und Pfeffer würzen und offen einköcheln lassen.', 600, 'kochen'),
  ('b0000000-0000-4000-8000-000000000005', 4, 'Eier stocken lassen',
   'Mit einem Löffel Mulden in die Sauce drücken und die Eier hineingleiten lassen. Zugedeckt bei kleiner Hitze stocken lassen, bis das Eiweiss fest ist.', 420, 'kochen'),
  ('b0000000-0000-4000-8000-000000000005', 5, 'Anrichten',
   'Feta darüberbröckeln und mit dem Brot servieren.', null, 'anrichten'),
  -- 6 Vollkornpasta mit Crevetten
  ('b0000000-0000-4000-8000-000000000006', 1, 'Crevetten auftauen',
   'Crevetten in eine Schüssel mit kaltem Wasser legen und auftauen lassen.', 600, 'auftauen'),
  ('b0000000-0000-4000-8000-000000000006', 2, 'Pasta kochen',
   'Pasta in reichlich Salzwasser al dente kochen (Packungsangabe beachten).', 600, 'kochen'),
  ('b0000000-0000-4000-8000-000000000006', 3, 'Gemüse anbraten',
   'Zucchetti in Würfel schneiden, Cherrytomaten halbieren, Knoblauch in Scheiben schneiden. Zucchetti in der Hälfte des Öls anbraten.', 240, 'braten'),
  ('b0000000-0000-4000-8000-000000000006', 4, 'Crevetten braten',
   'Crevetten trocken tupfen. Mit Knoblauch, Chili und dem restlichen Öl dazugeben und braten, bis sie rosa sind. Tomaten kurz mitbraten.', 180, 'braten'),
  ('b0000000-0000-4000-8000-000000000006', 5, 'Mischen',
   'Pasta abgiessen, dabei eine Tasse Kochwasser auffangen. Pasta mit dem Gemüse, etwas Kochwasser und Zitronensaft mischen. Mit Salz und Pfeffer abschmecken und Parmesan darüberreiben.', null, 'mischen');

-- ---------------------------------------------------------------------------
-- Ingredients per step (share = part of the recipe line used in this step).
-- Rule: an ingredient is listed at the step where it is first measured or used.
-- ---------------------------------------------------------------------------

insert into public.recipe_step_ingredients (step_id, recipe_ingredient_id, share)
select s.id, ri.id, m.share
from (values
  -- 1
  ('b0000000-0000-4000-8000-000000000001'::uuid, 1, 'a0000000-0000-4000-8000-000000000008'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 2, 'a0000000-0000-4000-8000-000000000007'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 2, 'a0000000-0000-4000-8000-000000000034'::uuid, 0.75),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 2, 'a0000000-0000-4000-8000-000000000037'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 2, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 2, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 4, 'a0000000-0000-4000-8000-000000000001'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 4, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 4, 'a0000000-0000-4000-8000-000000000034'::uuid, 0.25),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 4, 'a0000000-0000-4000-8000-000000000009'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000001'::uuid, 4, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  -- 2
  ('b0000000-0000-4000-8000-000000000002'::uuid, 1, 'a0000000-0000-4000-8000-000000000023'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 1, 'a0000000-0000-4000-8000-000000000035'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 'a0000000-0000-4000-8000-000000000013'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 'a0000000-0000-4000-8000-000000000030'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 'a0000000-0000-4000-8000-000000000031'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2, 'a0000000-0000-4000-8000-000000000032'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 3, 'a0000000-0000-4000-8000-000000000011'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 3, 'a0000000-0000-4000-8000-000000000005'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 4, 'a0000000-0000-4000-8000-000000000002'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 4, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 6, 'a0000000-0000-4000-8000-000000000012'::uuid, 1),
  -- 3
  ('b0000000-0000-4000-8000-000000000003'::uuid, 1, 'a0000000-0000-4000-8000-000000000014'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 1, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 1, 'a0000000-0000-4000-8000-000000000015'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 1, 'a0000000-0000-4000-8000-000000000026'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 2, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 2, 'a0000000-0000-4000-8000-000000000003'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 3, 'a0000000-0000-4000-8000-000000000029'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 3, 'a0000000-0000-4000-8000-000000000038'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 3, 'a0000000-0000-4000-8000-000000000037'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 3, 'a0000000-0000-4000-8000-000000000040'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 4, 'a0000000-0000-4000-8000-000000000028'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 4, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 4, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 5, 'a0000000-0000-4000-8000-000000000023'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 5, 'a0000000-0000-4000-8000-000000000035'::uuid, 0.5),
  -- 4
  ('b0000000-0000-4000-8000-000000000004'::uuid, 1, 'a0000000-0000-4000-8000-000000000014'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 1, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 1, 'a0000000-0000-4000-8000-000000000013'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 1, 'a0000000-0000-4000-8000-000000000025'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 2, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 2, 'a0000000-0000-4000-8000-000000000039'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 2, 'a0000000-0000-4000-8000-000000000038'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 3, 'a0000000-0000-4000-8000-000000000028'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 3, 'a0000000-0000-4000-8000-000000000033'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 4, 'a0000000-0000-4000-8000-000000000006'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 4, 'a0000000-0000-4000-8000-000000000035'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 5, 'a0000000-0000-4000-8000-000000000018'::uuid, 1),
  -- 5
  ('b0000000-0000-4000-8000-000000000005'::uuid, 1, 'a0000000-0000-4000-8000-000000000014'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 1, 'a0000000-0000-4000-8000-000000000015'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 1, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 1, 'a0000000-0000-4000-8000-000000000027'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 2, 'a0000000-0000-4000-8000-000000000034'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 2, 'a0000000-0000-4000-8000-000000000038'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 2, 'a0000000-0000-4000-8000-000000000037'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 3, 'a0000000-0000-4000-8000-000000000028'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 3, 'a0000000-0000-4000-8000-000000000035'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 3, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 4, 'a0000000-0000-4000-8000-000000000019'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 5, 'a0000000-0000-4000-8000-000000000020'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 5, 'a0000000-0000-4000-8000-000000000022'::uuid, 1),
  -- 6
  ('b0000000-0000-4000-8000-000000000006'::uuid, 1, 'a0000000-0000-4000-8000-000000000004'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 2, 'a0000000-0000-4000-8000-000000000024'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 2, 'a0000000-0000-4000-8000-000000000035'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 3, 'a0000000-0000-4000-8000-000000000016'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 3, 'a0000000-0000-4000-8000-000000000017'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 3, 'a0000000-0000-4000-8000-000000000010'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 3, 'a0000000-0000-4000-8000-000000000034'::uuid, 0.5),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 4, 'a0000000-0000-4000-8000-000000000040'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 4, 'a0000000-0000-4000-8000-000000000034'::uuid, 0.5),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 5, 'a0000000-0000-4000-8000-000000000009'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 5, 'a0000000-0000-4000-8000-000000000036'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 5, 'a0000000-0000-4000-8000-000000000021'::uuid, 1)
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
  ('b0000000-0000-4000-8000-000000000001'::uuid, 1),
  ('b0000000-0000-4000-8000-000000000002'::uuid, 2),
  ('b0000000-0000-4000-8000-000000000003'::uuid, 3),
  ('b0000000-0000-4000-8000-000000000004'::uuid, 4),
  ('b0000000-0000-4000-8000-000000000005'::uuid, 5),
  ('b0000000-0000-4000-8000-000000000006'::uuid, 6)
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
