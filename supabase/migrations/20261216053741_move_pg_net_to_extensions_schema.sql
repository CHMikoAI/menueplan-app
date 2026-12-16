-- pg_net ist nicht verschiebbar: neu im Schema extensions anlegen (Funktionen bleiben im Schema net).
drop extension if exists pg_net;
create extension pg_net with schema extensions;
