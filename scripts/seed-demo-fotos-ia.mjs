/**
 * Seed SOLO DEV (estured-dev): suma fotos generadas con IA a residencias ficticias (`slug` termina en `-demo`).
 * Regla del dueño (2026-11-29): nunca fotos de residencias reales. Origen y prompts: `marketing/fotos-ia/README.md`.
 *
 * - Las fotos salen de `marketing/fotos-ia/canva/ia-*.jpg`. Las de `higgsfield-solo-prueba/` no se cargan (sin uso comercial).
 * - Qué foto va a qué residencia y sección: `PLAN`, más abajo. Para sumar una tanda, agregá líneas y volvé a correr.
 * - Se agregan al final de la galería.
 * - Oculta la ilustración (`ilustracion-*`, estado `rejected`) de la misma sección y la foto nueva hereda su portada o destacada.
 *   Si no reemplaza a ninguna, queda sin destacar y la portada no cambia. `--remove` repone todo.
 * - Idempotente: salta la foto que la residencia ya tiene (mismo nombre de archivo).
 *
 * Uso:
 *   node --env-file=.env.local scripts/seed-demo-fotos-ia.mjs            (aplica)
 *   node --env-file=.env.local scripts/seed-demo-fotos-ia.mjs --dry-run  (solo muestra el plan)
 *   node --env-file=.env.local scripts/seed-demo-fotos-ia.mjs --remove   (borra lo cargado)
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// `area`: sección de área común («entrada» = foto principal o de presentación). `roomType`: nombre del tipo de habitación.
const PLAN = {
  "residencia-norte-demo": [
    { file: "ia-fachada.jpg", area: "entrada" },
    { file: "ia-sala-de-estar.jpg", area: "living" },
    { file: "ia-zona-de-estudio.jpg", area: "estudio" },
    { file: "ia-habitacion-doble.jpg", roomType: "Doble" },
    { file: "ia-habitacion-triple.jpg", roomType: "Triple" },
    { file: "ia-patio.jpg", area: "patio" },
  ],
  "residencia-palermo-soho-demo": [{ file: "ia-cocina.jpg", area: "cocina" }],
  "residencia-recoleta-plaza-demo": [{ file: "ia-comedor.jpg", area: "comedor" }],
  "casa-colegiales-demo": [{ file: "ia-bano.jpg", area: "bano" }],
};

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
const DIR = join(process.cwd(), "marketing/fotos-ia/canva");

function check(error, label) {
  if (!error) return;
  console.error("✗", label, error.message);
  process.exit(1);
}

for (const [slug, fotos] of Object.entries(PLAN)) {
  if (!slug.endsWith("-demo")) check({ message: "no es una residencia ficticia" }, slug);
  const { data: r, error } = await admin.from("residences").select("id, created_by").eq("slug", slug).single();
  check(error, slug);

  const { data: files, error: filesErr } = await admin
    .from("files")
    .select("id, filename, status, storage_path")
    .eq("related_entity_type", "residences")
    .eq("related_entity_id", r.id)
    .eq("document_type", "residence_photo");
  check(filesErr, slug);
  const { data: metas, error: metaErr } = await admin
    .from("residence_photo_meta")
    .select("file_id, area, room_type_id, sort_order, is_cover, is_featured, cover_order")
    .eq("residence_id", r.id);
  check(metaErr, slug);
  const { data: types, error: typesErr } = await admin.from("room_types").select("id, name").eq("residence_id", r.id).eq("is_active", true);
  check(typesErr, `${slug} tipos`);

  const destino = fotos.map((foto) => {
    const roomTypeId = foto.roomType ? types.find((t) => t.name === foto.roomType)?.id : null;
    if (foto.roomType && !roomTypeId) check({ message: `no tiene el tipo «${foto.roomType}»` }, slug);
    return { ...foto, roomTypeId, area: foto.roomType ? null : foto.area };
  });
  // Ilustraciones que comparten sección con alguna foto del plan.
  const metaDe = (id) => metas.find((x) => x.file_id === id);
  const comparte = (m, d) => Boolean(m) && (d.roomTypeId ? m.room_type_id === d.roomTypeId : m.area === d.area);
  const mismas = files.filter((f) => f.filename.startsWith("ilustracion-") && destino.some((d) => comparte(metaDe(f.id), d)));
  const cargadas = files.filter((f) => destino.some((d) => d.file === f.filename));
  const faltan = destino.filter((d) => !files.some((f) => f.filename === d.file));

  if (DRY) {
    console.log("•", slug, REMOVE ? `borraría ${cargadas.length}` : `cargaría ${faltan.length}, ocultaría ${mismas.filter((f) => f.status === "approved").length} ilustraciones`);
    continue;
  }

  // Pasa portada y destacada de una foto a otra: primero las quita, porque la portada es única por residencia.
  async function pasarLugar(deId, aId) {
    const m = (await admin.from("residence_photo_meta").select("is_cover, is_featured, cover_order").eq("file_id", deId).single()).data;
    if (!m || (!m.is_cover && !m.is_featured)) return;
    check((await admin.from("residence_photo_meta").update({ is_cover: false, is_featured: false, cover_order: null }).eq("file_id", deId)).error, `${slug} quitar lugar`);
    check((await admin.from("residence_photo_meta").update(m).eq("file_id", aId)).error, `${slug} pasar lugar`);
  }

  if (REMOVE) {
    // Con fotos de stock activas, las ilustraciones las ocultó el otro seed: no se tocan.
    const conStock = files.some((f) => f.filename.startsWith("stock-") && f.status === "approved");
    const ocultas = conStock ? [] : mismas.filter((f) => f.status === "rejected");
    for (const vieja of ocultas) {
      const nueva = cargadas.find((f) => comparte(metaDe(vieja.id), destino.find((d) => d.file === f.filename)));
      if (nueva) await pasarLugar(nueva.id, vieja.id);
    }
    if (cargadas.length) {
      const ids = cargadas.map((f) => f.id);
      check((await admin.from("residence_photo_meta").delete().in("file_id", ids)).error, `${slug} meta`);
      check((await admin.storage.from(BUCKET).remove(cargadas.map((f) => f.storage_path))).error, `${slug} storage`);
      check((await admin.from("files").delete().in("id", ids)).error, `${slug} files`);
    }
    if (ocultas.length) check((await admin.from("files").update({ status: "approved" }).in("id", ocultas.map((f) => f.id))).error, `${slug} reponer`);
    console.log("✓", slug, `borradas ${cargadas.length}, repuestas ${ocultas.length}`);
    continue;
  }

  const nuevas = [];
  let orden = Math.max(-1, ...metas.map((m) => m.sort_order ?? 0));
  for (const foto of faltan) {
    const path = join(DIR, foto.file);
    if (!existsSync(path)) check({ message: "no está el archivo" }, foto.file);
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
    const meta = await admin.from("residence_photo_meta").upsert(
      {
        file_id: f.id,
        residence_id: r.id,
        category: foto.roomTypeId ? "room_type" : "area",
        area: foto.area,
        room_type_id: foto.roomTypeId,
        is_featured: false,
        cover_order: null,
        is_cover: false,
        section: null,
        sort_order: ++orden,
      },
      { onConflict: "file_id" },
    );
    check(meta.error, `${slug} meta ${foto.file}`);
    nuevas.push({ ...foto, id: f.id });
  }
  const ocultar = mismas.filter((f) => f.status === "approved");
  // También las ya cargadas: si otro seed repuso una ilustración, su lugar vuelve a pasar a la foto.
  const previas = destino.flatMap((d) => cargadas.filter((f) => f.filename === d.file && f.status === "approved").map((f) => ({ ...d, id: f.id })));
  for (const vieja of ocultar) {
    const nueva = [...nuevas, ...previas].find((d) => comparte(metaDe(vieja.id), d));
    if (nueva) await pasarLugar(vieja.id, nueva.id);
  }
  if (ocultar.length) check((await admin.from("files").update({ status: "rejected" }).in("id", ocultar.map((f) => f.id))).error, `${slug} ocultar`);
  console.log("✓", slug, `cargadas ${faltan.length}, ocultas ${ocultar.length}`);
}
