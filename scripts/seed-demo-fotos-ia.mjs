/**
 * Seed SOLO DEV (estured-dev): completa las galerías de las residencias ficticias (`slug` termina en `-demo`) con fotos generadas con IA.
 * Regla del dueño (2026-11-29): nunca fotos de residencias reales. Origen y prompts: `marketing/fotos-ia/README.md`.
 *
 * - Las fotos salen de `marketing/fotos-ia/canva/ia-*.jpg`. Las de `higgsfield-solo-prueba/` no se cargan (sin uso comercial).
 * - Cada demo recibe: foto de presentación, sus áreas comunes, sus tipos de habitación, baño y lavadero. Las fotos se repiten entre demos.
 * - Oculta las ilustraciones (`ilustracion-*`, estado `rejected`): todas si no falta ningún archivo; si falta alguno, solo las reemplazadas.
 * - Con fotos de stock activas (Norte y Río de la Plata): solo agrega, sin tocar portada ni destacadas.
 * - En el resto fija portada (`PORTADA`) y hasta cinco destacadas.
 * - Idempotente: no vuelve a subir lo cargado.
 * - `--remove` borra las fotos `ia-*`. Sin stock, repone las ilustraciones: portada la primera y destacadas las primeras cinco.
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

const FOTOS = {
  fachada: { file: "ia-fachada.jpg", area: "entrada" },
  living: { file: "ia-sala-de-estar.jpg", area: "living" },
  estudio: { file: "ia-zona-de-estudio.jpg", area: "estudio" },
  comedor: { file: "ia-comedor.jpg", area: "comedor" },
  patio: { file: "ia-patio.jpg", area: "patio" },
  terraza: { file: "ia-terraza.jpg", area: "terraza" },
  gimnasio: { file: "ia-gimnasio.jpg", area: "gimnasio" },
  cocina: { file: "ia-cocina.jpg", area: "cocina" },
  bano: { file: "ia-bano.jpg", area: "bano" },
  lavadero: { file: "ia-lavadero.jpg", area: "lavadero" },
};
// Área común declarada por la residencia → foto. «Sala de Juegos» queda sin foto: la generación se cortó el 2026-11-30.
const AREA_COMUN = {
  "Sala de Estar": "living",
  "Sala de Estudio": "estudio",
  "Área de Estudio": "estudio",
  Comedor: "comedor",
  Patio: "patio",
  Terraza: "terraza",
  Gimnasio: "gimnasio",
  "Cocina compartida": "cocina",
};
const HABITACIONES = {
  Individual: "ia-habitacion-individual.jpg",
  Doble: "ia-habitacion-doble.jpg",
  Triple: "ia-habitacion-triple.jpg",
  Cuádruple: "ia-habitacion-cuadruple.jpg",
  Compartida: "ia-habitacion-cuadruple.jpg",
};
// Portada distinta en cada demo, para que el buscador no repita tarjetas. Clave de FOTOS o nombre del tipo de habitación.
const PORTADA = {
  "casa-almagro-demo": "fachada",
  "casa-almagro-estudiantes-demo": "patio",
  "casa-colegiales-demo": "comedor",
  "casa-san-telmo-demo": "cocina",
  "residencia-balvanera-centro-demo": "living",
  "residencia-belgrano-r-demo": "terraza",
  "residencia-caballito-parque-demo": "estudio",
  "residencia-nunez-rio-demo": "Triple",
  "residencia-palermo-soho-demo": "Individual",
  "residencia-recoleta-plaza-demo": "Doble",
  "residencia-villa-crespo-demo": "fachada",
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

// Una tanda puede estar incompleta: se carga lo que hay y se avisa lo que falta.
const archivos = [...Object.values(FOTOS).map((f) => f.file), ...Object.values(HABITACIONES)];
const ausentes = [...new Set(archivos)].filter((f) => !existsSync(join(DIR, f)));
if (ausentes.length && !REMOVE) console.warn("Faltan archivos (se saltan):", ausentes.join(", "));

const { data: residencias, error: resErr } = await admin.from("residences").select("id, slug, created_by").like("slug", "%-demo").order("slug");
check(resErr, "residencias");

for (const r of residencias) {
  const { slug } = r;
  const { data: types, error: typesErr } = await admin
    .from("room_types")
    .select("id, name")
    .eq("residence_id", r.id)
    .eq("is_active", true)
    .order("name");
  check(typesErr, `${slug} tipos`);
  const { data: secciones, error: secErr } = await admin
    .from("residence_profile_sections")
    .select("content")
    .eq("residence_id", r.id)
    .eq("section_type", "common_areas");
  check(secErr, `${slug} áreas`);
  const areas = secciones.flatMap((s) => s.content?.items ?? []);

  const claves = [...new Set(["fachada", ...areas.map((a) => AREA_COMUN[a]).filter(Boolean), "bano", "lavadero"])];
  const completo = [
    ...claves.map((k) => ({ clave: k, ...FOTOS[k], roomTypeId: null })),
    ...types.filter((t) => HABITACIONES[t.name]).map((t) => ({ clave: t.name, file: HABITACIONES[t.name], area: null, roomTypeId: t.id })),
  ];
  const plan = completo.filter((p) => !ausentes.includes(p.file));

  const { data: files, error: filesErr } = await admin
    .from("files")
    .select("id, filename, status, storage_path")
    .eq("related_entity_type", "residences")
    .eq("related_entity_id", r.id)
    .eq("document_type", "residence_photo");
  check(filesErr, slug);
  const { data: metas, error: metaErr } = await admin
    .from("residence_photo_meta")
    .select("file_id, sort_order, area, room_type_id")
    .eq("residence_id", r.id);
  check(metaErr, slug);

  const mias = files.filter((f) => f.filename.startsWith("ia-"));
  const ilustraciones = files.filter((f) => f.filename.startsWith("ilustracion-"));
  const conStock = files.some((f) => f.filename.startsWith("stock-") && f.status === "approved");
  // Dos tipos pueden compartir archivo (Compartida y Cuádruple): se distingue por tipo.
  const yaEsta = (p) => mias.find((f) => f.filename === p.file && (metas.find((m) => m.file_id === f.id)?.room_type_id ?? null) === p.roomTypeId);
  const faltan = plan.filter((p) => !yaEsta(p));

  if (DRY) {
    const ocultaria = ilustraciones.filter((f) => f.status === "approved").length;
    console.log("•", slug, REMOVE ? `borraría ${mias.length}` : `cargaría ${faltan.length} de ${plan.length}, ocultaría ${ocultaria}${conStock ? " (con stock)" : ""}`);
    continue;
  }

  // La portada es única por residencia: primero se limpia todo.
  const destacar = async (ids) => {
    const limpio = await admin.from("residence_photo_meta").update({ is_cover: false, is_featured: false, cover_order: null }).eq("residence_id", r.id);
    check(limpio.error, `${slug} limpiar`);
    for (const [i, id] of ids.entries()) {
      const res = await admin.from("residence_photo_meta").update({ is_featured: true, cover_order: i + 1, is_cover: i === 0 }).eq("file_id", id);
      check(res.error, `${slug} destacar`);
    }
  };

  if (REMOVE) {
    if (mias.length) {
      const ids = mias.map((f) => f.id);
      check((await admin.from("residence_photo_meta").delete().in("file_id", ids)).error, `${slug} meta`);
      check((await admin.storage.from(BUCKET).remove(mias.map((f) => f.storage_path))).error, `${slug} storage`);
      check((await admin.from("files").delete().in("id", ids)).error, `${slug} files`);
    }
    // Con fotos de stock activas, las ilustraciones las ocultó el otro seed: no se tocan.
    if (!conStock && ilustraciones.length) {
      check((await admin.from("files").update({ status: "approved" }).in("id", ilustraciones.map((f) => f.id))).error, `${slug} reponer`);
      const orden = new Map(metas.map((m) => [m.file_id, m.sort_order ?? 0]));
      await destacar([...ilustraciones].sort((a, b) => orden.get(a.id) - orden.get(b.id)).slice(0, 5).map((f) => f.id));
    }
    console.log("✓", slug, `borradas ${mias.length}`);
    continue;
  }

  let ultimo = Math.max(-1, ...metas.map((m) => m.sort_order ?? 0));
  const idDe = new Map();
  for (const p of plan) {
    const previa = yaEsta(p);
    if (previa) {
      idDe.set(p.clave, previa.id);
      continue;
    }
    const path = join(DIR, p.file);
    const storagePath = `${r.id}/${Date.now()}-${p.file}`;
    const up = await admin.storage.from(BUCKET).upload(storagePath, readFileSync(path), { contentType: "image/jpeg", upsert: false });
    check(up.error, `${slug} ${p.file}`);
    const { data: f, error: insErr } = await admin
      .from("files")
      .insert({
        owner_user_id: r.created_by,
        related_entity_type: "residences",
        related_entity_id: r.id,
        bucket: BUCKET,
        storage_path: storagePath,
        filename: p.file,
        mime_type: "image/jpeg",
        size_bytes: statSync(path).size,
        visibility: "public",
        document_type: "residence_photo",
        status: "approved",
        uploaded_by_user_id: r.created_by,
      })
      .select("id")
      .single();
    check(insErr, `${slug} ${p.file}`);
    const meta = await admin.from("residence_photo_meta").upsert(
      {
        file_id: f.id,
        residence_id: r.id,
        category: p.roomTypeId ? "room_type" : "area",
        area: p.area,
        room_type_id: p.roomTypeId,
        is_featured: false,
        cover_order: null,
        is_cover: false,
        section: null,
        sort_order: ++ultimo,
      },
      { onConflict: "file_id" },
    );
    check(meta.error, `${slug} meta ${p.file}`);
    idDe.set(p.clave, f.id);
  }

  const reemplazada = (f) => {
    const m = metas.find((x) => x.file_id === f.id);
    return plan.some((p) => (p.roomTypeId ? m?.room_type_id === p.roomTypeId : m?.area === p.area));
  };
  const ocultar = ilustraciones.filter((f) => f.status === "approved" && (plan.length === completo.length || reemplazada(f)));
  if (ocultar.length) check((await admin.from("files").update({ status: "rejected" }).in("id", ocultar.map((f) => f.id))).error, `${slug} ocultar`);

  if (!conStock) {
    const portada = idDe.has(PORTADA[slug]) ? PORTADA[slug] : "fachada";
    const habitaciones = plan.filter((p) => p.roomTypeId).map((p) => p.clave);
    const comunes = claves.filter((k) => !["fachada", "bano", "lavadero"].includes(k));
    const orden = [portada, "fachada", habitaciones[0], comunes[0], habitaciones[1], comunes[1], habitaciones[2]];
    await destacar([...new Set(orden.filter((k) => idDe.has(k)))].slice(0, 5).map((k) => idDe.get(k)));
  }
  console.log("✓", slug, `cargadas ${faltan.length}, ocultas ${ocultar.length}${conStock ? " (con stock: portada sin cambios)" : ""}`);
}
