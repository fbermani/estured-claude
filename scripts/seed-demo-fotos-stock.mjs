/**
 * Seed SOLO DEV (estured-dev): carga fotos de stock en residencias ficticias (`slug` termina en `-demo`).
 * Sirven para capturas y piezas públicas. Regla del dueño (2026-11-29): nunca fotos de residencias reales.
 *
 * - Las fotos salen de `video/public/photos/stock-*.jpg`. Origen y licencia: `marketing/CREDITOS_FOTOS.md`.
 * - Quedan primeras en la galería, destacadas, y la habitación compartida queda como portada.
 * - Oculta las ilustraciones (`ilustracion-*`, estado `rejected`) para que la galería muestre solo fotos de stock. `--remove` las repone.
 *   Los tipos de habitación sin foto de stock quedan con el marcador de la app.
 * - No borra otras fotos. Idempotente: salta la residencia que ya tiene fotos `stock-*`.
 *
 * Uso:
 *   node --env-file=.env.local scripts/seed-demo-fotos-stock.mjs residencia-norte-demo            (aplica)
 *   node --env-file=.env.local scripts/seed-demo-fotos-stock.mjs residencia-norte-demo --dry-run  (solo muestra el plan)
 *   node --env-file=.env.local scripts/seed-demo-fotos-stock.mjs residencia-norte-demo --remove   (borra lo cargado)
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const REMOVE = args.includes("--remove");
const slugs = args.filter((a) => !a.startsWith("--"));
if (!slugs.length || slugs.some((s) => !s.endsWith("-demo"))) {
  console.error("✗ Pasá uno o más slugs de residencias ficticias (terminan en -demo).");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const BUCKET = "public-residence-media";
const DIR = join(process.cwd(), "video/public/photos");
const PREFIX = "stock-";

// El orden define galería y destacadas. La primera es la portada.
const FOTOS = [
  { file: "stock-habitacion-compartida.jpg", roomType: "Cuádruple", area: "otra" },
  { file: "stock-mesas-compartidas.jpg", roomType: null, area: "entrada" }, // foto principal o de presentación
  { file: "stock-sala-lectura.jpg", roomType: null, area: "estudio" },
  { file: "stock-cuarto-escritorio.jpg", roomType: "Individual", area: "otra" },
];

function check(error, label) {
  if (!error) return;
  console.error("✗", label, error.message);
  process.exit(1);
}

for (const slug of slugs) {
  const { data: r, error } = await admin.from("residences").select("id, created_by").eq("slug", slug).single();
  check(error, slug);

  if (REMOVE && !DRY) {
    const back = await admin
      .from("files")
      .update({ status: "approved" })
      .eq("related_entity_type", "residences")
      .eq("related_entity_id", r.id)
      .eq("document_type", "residence_photo")
      .eq("status", "rejected")
      .like("filename", "ilustracion-%");
    check(back.error, `${slug} reponer ilustraciones`);
  }

  const { data: files, error: filesErr } = await admin
    .from("files")
    .select("id, filename, bucket, storage_path")
    .eq("related_entity_type", "residences")
    .eq("related_entity_id", r.id)
    .eq("document_type", "residence_photo")
    .eq("status", "approved");
  check(filesErr, slug);
  const mine = files.filter((f) => f.filename.startsWith(PREFIX));
  let others = files.filter((f) => !f.filename.startsWith(PREFIX));

  const { data: metas, error: metaReadErr } = await admin.from("residence_photo_meta").select("file_id, sort_order").eq("residence_id", r.id);
  check(metaReadErr, slug);
  const orderOf = new Map(metas.map((m) => [m.file_id, m.sort_order]));
  others.sort((a, b) => (orderOf.get(a.id) ?? 0) - (orderOf.get(b.id) ?? 0));
  const living = others.find((f) => f.filename.startsWith("ilustracion-living"));

  const todas = [...others];

  if (DRY) {
    console.log("•", slug, REMOVE ? `borraría ${mine.length} fotos` : mine.length ? "ya tiene stock" : `cargaría ${FOTOS.length} fotos (hoy ${others.length})`);
    continue;
  }

  // Deja las otras fotos detrás de las de stock, o las devuelve al frente al borrar.
  async function reordenar(offset, destacadas, portadaId) {
    const clear = await admin.from("residence_photo_meta").update({ is_cover: false, is_featured: false, cover_order: null }).eq("residence_id", r.id);
    check(clear.error, `${slug} limpiar portada`);
    for (const [posicion, f] of todas.entries()) {
      const j = others.indexOf(f); // -1 = oculta: conserva su lugar para poder reponerla
      const featured = j >= 0 && j < destacadas;
      const patch = {
        sort_order: offset + posicion,
        is_featured: featured,
        cover_order: featured ? 5 - destacadas + j + 1 : null,
        is_cover: f.id === portadaId,
      };
      const res = await admin.from("residence_photo_meta").update(patch).eq("file_id", f.id);
      check(res.error, `${slug} ${f.filename}`);
    }
  }

  if (REMOVE) {
    if (!mine.length) continue;
    const ids = mine.map((f) => f.id);
    check((await admin.from("residence_photo_meta").delete().in("file_id", ids)).error, `${slug} meta`);
    check((await admin.storage.from(BUCKET).remove(mine.map((f) => f.storage_path))).error, `${slug} storage`);
    check((await admin.from("files").delete().in("id", ids)).error, `${slug} files`);
    await reordenar(0, Math.min(5, others.length), (living ?? others[0])?.id);
    console.log("✓ borradas", mine.length, "fotos de", slug);
    continue;
  }

  if (mine.length) {
    console.log("• ya tiene fotos de stock, se salta:", slug);
    continue;
  }

  const ocultas = others.filter((f) => f.filename.startsWith("ilustracion-"));
  others = others.filter((f) => !ocultas.includes(f));
  if (ocultas.length) {
    const hide = await admin.from("files").update({ status: "rejected" }).in("id", ocultas.map((f) => f.id));
    check(hide.error, `${slug} ocultar ilustraciones`);
  }
  // Una sola destacada previa: completa las cinco.
  await reordenar(FOTOS.length, Math.min(1, others.length), null);

  const { data: types, error: typesErr } = await admin.from("room_types").select("id, name").eq("residence_id", r.id).eq("is_active", true);
  check(typesErr, `${slug} tipos`);

  for (const [j, foto] of FOTOS.entries()) {
    const path = join(DIR, foto.file);
    const storagePath = `${r.id}/${Date.now()}-${foto.file}`;
    const up = await admin.storage.from(BUCKET).upload(storagePath, readFileSync(path), { contentType: "image/jpeg", upsert: false });
    check(up.error, `${slug} ${foto.file}`);
    const { data: f, error: insErr } = await admin
      .from("files")
      .insert({
        owner_user_id: r.created_by,
        related_entity_type: "residences",
        related_entity_id: r.id,
        bucket: BUCKET,
        storage_path: storagePath,
        filename: foto.file,
        mime_type: "image/jpeg",
        size_bytes: statSync(path).size,
        visibility: "public",
        document_type: "residence_photo",
        status: "approved",
        uploaded_by_user_id: r.created_by,
      })
      .select("id")
      .single();
    check(insErr, `${slug} ${foto.file}`);
    const roomTypeId = types.find((t) => t.name === foto.roomType)?.id ?? null;
    const meta = await admin.from("residence_photo_meta").upsert(
      {
        file_id: f.id,
        residence_id: r.id,
        category: roomTypeId ? "room_type" : "area",
        area: roomTypeId ? null : foto.area,
        room_type_id: roomTypeId,
        is_featured: true,
        cover_order: j + 1,
        is_cover: j === 0,
        section: null,
        sort_order: j,
      },
      { onConflict: "file_id" },
    );
    check(meta.error, `${slug} meta ${foto.file}`);
  }
  console.log("✓", slug, `${FOTOS.length} fotos de stock`);
}
