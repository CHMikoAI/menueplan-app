// Importiert ein generiertes Rezeptbild in den Bucket recipe-images.
// Aufruf nur aus der Datenbank (private.import_recipe_image) mit Token aus dem Vault.
// Speichert das Original (PNG) und eine verkleinerte JPEG-Version fuer die App
// und setzt recipes.image_url auf die JPEG-Version.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";

const ALLOWED_HOSTS = new Set(["d8j0ntlcm91z4.cloudfront.net"]);
const BUCKET = "recipe-images";
const DISPLAY_WIDTH = 1200;
const JPEG_QUALITY = 82;
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const token = req.headers.get("x-import-token") ?? "";
  if (token.length < 32) return json({ error: "unauthorized" }, 401);
  const { data: tokenOk, error: tokenErr } = await supabase.rpc("verify_image_import_token", { token });
  if (tokenErr || tokenOk !== true) return json({ error: "unauthorized" }, 401);

  let payload: { recipe_id?: unknown; source_url?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid json" }, 400);
  }
  const recipeId = payload.recipe_id;
  if (typeof recipeId !== "string" || !UUID_RE.test(recipeId)) return json({ error: "invalid recipe_id" }, 400);

  let source: URL;
  try {
    source = new URL(String(payload.source_url));
  } catch {
    return json({ error: "invalid source_url" }, 400);
  }
  if (source.protocol !== "https:" || !ALLOWED_HOSTS.has(source.hostname)) {
    return json({ error: "source host not allowed" }, 400);
  }

  const { data: recipe, error: recipeErr } = await supabase
    .from("recipes").select("id").eq("id", recipeId).maybeSingle();
  if (recipeErr) return json({ error: recipeErr.message }, 500);
  if (!recipe) return json({ error: "recipe not found" }, 404);

  const download = await fetch(source);
  if (!download.ok) return json({ error: `download failed: ${download.status}` }, 502);
  const original = new Uint8Array(await download.arrayBuffer());
  if (original.length > MAX_SOURCE_BYTES) return json({ error: "source too large" }, 413);
  const originalType = download.headers.get("content-type")?.split(";")[0] ?? "image/png";
  const originalExt = originalType === "image/jpeg" ? "jpg" : originalType === "image/webp" ? "webp" : "png";

  const image = await Image.decode(original);
  if (!(image instanceof Image)) return json({ error: "unsupported image" }, 415);
  const sourceWidth = image.width;
  const sourceHeight = image.height;
  if (image.width > DISPLAY_WIDTH) image.resize(DISPLAY_WIDTH, Image.RESIZE_AUTO);
  const display = await image.encodeJPEG(JPEG_QUALITY);

  const originalPath = `originals/${recipeId}.${originalExt}`;
  const displayPath = `${recipeId}.jpg`;

  const upOriginal = await supabase.storage.from(BUCKET)
    .upload(originalPath, original, { contentType: originalType, upsert: true });
  if (upOriginal.error) return json({ error: `upload original: ${upOriginal.error.message}` }, 500);

  const upDisplay = await supabase.storage.from(BUCKET)
    .upload(displayPath, display, { contentType: "image/jpeg", upsert: true, cacheControl: "31536000" });
  if (upDisplay.error) return json({ error: `upload display: ${upDisplay.error.message}` }, 500);

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(displayPath);
  const imageUrl = `${pub.publicUrl}?v=${Date.now()}`;

  const { error: updateErr } = await supabase.from("recipes").update({ image_url: imageUrl }).eq("id", recipeId);
  if (updateErr) return json({ error: `update recipe: ${updateErr.message}` }, 500);

  return json({
    image_url: imageUrl,
    source: { width: sourceWidth, height: sourceHeight, bytes: original.length },
    display: { width: image.width, height: image.height, bytes: display.length },
  });
});
