-- Manual shopping items get an optional quantity, kept as shown («2 l», «6 Stk.», «1 Bund»).
-- Shopping units are broader than recipe units (dl, Bund, Dose …) and the quantity is only
-- shown, never added up, so text is enough. Nullable: the deployed app does not send it yet.
alter table public.manual_items
  add column quantity text check (quantity is null or char_length(quantity) between 1 and 40);

comment on column public.manual_items.quantity is
  'Optional quantity as shown, e.g. «2 l» or «1 Bund»; the app reads it from the input («Milch 2 l»).';
