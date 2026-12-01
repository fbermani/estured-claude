/**
 * Seed SOLO DEV (estured-dev): carga ilustraciones planas como fotos de las residencias ficticias (`slug` termina en `-demo`).
 * Las usa la pieza CAP de Instagram (`marketing/instagram/produccion/CAP/`): capturas sin fotos reales ni de terceros.
 *
 * - Las imágenes salen de `marketing/instagram/produccion/CAP/fotos/png/` (generarlas antes con `node render.mjs` en esa carpeta).
 * - Residencia Norte recibe los 10 ambientes; el resto, 4 rotando. Paleta distinta por residencia.
 * - Clasifica cada foto (área, tipo de habitación), destaca 5 y elige una foto principal variada.
 * - Idempotente: salta la residencia si ya tiene fotos `ilustracion-*`. Nunca toca otras fotos ni residencias reales.
 *
 * Uso:
 *   node --env-file=.env.local scripts/seed-demo-instagram-fotos.mjs            (aplica)
 *   node --env-file=.env.local scripts/seed-demo-instagram-fotos.mjs --dry-run  (solo muestra el plan)
 *   node --env-file=.env.local scripts/seed-demo-instagram-fotos.mjs --remove   (borra solo lo que cargó este script)
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PALETAS, AMBIENTES_PRINCIPAL, AMBIENTES_RESTO } from "../marketing/instagram/produccion/CAP/fotos/escenas.mjs";

const DRY = process.argv.includes("--dry-run");
const REMOVE = process.argv.includes("--remove");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const BUCKET = "public-residence-media";
const PNG_DIR = join(process.cwd(), "marketing/instagram/produccion/CAP/fotos/png");
const PRINCIPAL = "residencia-norte-demo";
const PREFIX = "ilustracion-";

const AREA_DE = { fachada: "entrada", living: "living", cocina: "cocina", comedor: "comedor", bano: "bano", terraza: "terraza", estudio: "estudio", lavadero: "lavadero" };

const { data: residences, error } = await admin
  .from("residences")
  .select("id, slug, created_by")
  .eq("status", "verified_active")
  .like("slug", "%-demo")
  .order("slug");
if (error) {
  console.error("✗ no se pudieron leer las residencias:", error.message);
  process.exit(1);
}

for (const [i, r] of residences.entries()) {
  const { data: mine } = await admin
    .from("files")
    .select("id, bucket, storage_path")
    .eq("related_entity_type", "residences")
    .eq("related_entity_id", r.id)
    .eq("document_type", "residence_photo")
    .like("filename", `${PREFIX}%`);

  if (REMOVE) {
    if (!mine?.length) continue;
    if (DRY) {
      console.log("• borraría", mine.length, "fotos de", r.slug);
      continue;
    }
    await admin.from("residence_photo_meta").delete().in("file_id", mine.map((f) => f.id));
    await admin.storage.from(BUCKET).remove(mine.map((f) => f.storage_path));
    await admin.from("files").delete().in("id", mine.map((f) => f.id));
    console.log("✓ borradas", mine.length, "fotos de", r.slug);
    continue;
  }

  if (mine?.length) {
    console.log("• ya tiene ilustraciones, se salta:", r.slug);
    continue;
  }
  const paleta = i % PALETAS.length;
  const ambientes = r.slug === PRINCIPAL ? AMBIENTES_PRINCIPAL : AMBIENTES_RESTO[i % AMBIENTES_RESTO.length];
  if (DRY) {
    console.log("•", r.slug, `paleta ${paleta}:`, ambientes.join(", "));
    continue;
  }

  const { data: types } = await admin.from("room_types").select("id").eq("residence_id", r.id).eq("is_active", true).order("created_at");
  // Portada variada: Norte abre con el living; el resto rota entre sus ambientes interiores.
  const portada = r.slug === PRINCIPAL ? "living" : ambientes[1 + (i % (ambientes.length - 1))];
  const rows = [];
  for (const [j, amb] of ambientes.entries()) {
    const file = `${amb}-p${paleta}.png`;
    const path = join(PNG_DIR, file);
    const storagePath = `${r.id}/${PREFIX}${Date.now()}-${file}`;
    const { error: upErr } = await admin.storage.from(BUCKET).upload(storagePath, readFileSync(path), { contentType: "image/png", upsert: false });
    if (upErr) {
      console.error("✗", r.slug, file, upErr.message);
      process.exit(1);
    }
    const { data: f, error: insErr } = await admin
      .from("files")
      .insert({
        owner_user_id: r.created_by,
        related_entity_type: "residences",
        related_entity_id: r.id,
        bucket: BUCKET,
        storage_path: storagePath,
        filename: `${PREFIX}${file}`,
        mime_type: "image/png",
        size_bytes: statSync(path).size,
        visibility: "public",
        document_type: "residence_photo",
        status: "approved",
        uploaded_by_user_id: r.created_by,
      })
      .select("id")
      .single();
    if (insErr) {
      console.error("✗", r.slug, file, insErr.message);
      process.exit(1);
    }
    const esCuarto = amb === "dormitorio" || amb === "dormitorioDoble";
    const roomType = esCuarto ? (types?.[amb === "dormitorio" ? 0 : 1] ?? types?.[0])?.id ?? null : null;
    rows.push({
      file_id: f.id,
      residence_id: r.id,
      category: roomType ? "room_type" : "area",
      area: roomType ? null : (AREA_DE[amb] ?? "otra"),
      room_type_id: roomType,
      is_featured: j < 5,
      cover_order: j < 5 ? j + 1 : null,
      is_cover: amb === portada,
      section: null,
      sort_order: j,
    });
  }
  const { error: metaErr } = await admin.from("residence_photo_meta").upsert(rows, { onConflict: "file_id" });
  if (metaErr) {
    console.error("✗ meta", r.slug, metaErr.message);
    process.exit(1);
  }
  console.log("✓", r.slug, `${rows.length} ilustraciones (paleta ${paleta})`);
}
