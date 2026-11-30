-- Daily protein target per user, used to show the share of a portion ("% vom Tagesbedarf").
alter table public.user_settings
  add column protein_target_g smallint not null default 80
    check (protein_target_g between 20 and 300);
