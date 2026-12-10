/**
 * Simula 3 conversaciones de WhatsApp (origen fundadoras / web / instagram) en estured-dev
 * para ver la bandeja de /admin/whatsapp. Números ficticios (peer «demo-…»). `--clean` las borra.
 * Uso: node --env-file=.env.local scripts/seed-whatsapp-demo.mjs [--clean]
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const now = Date.now();
const ago = (min) => new Date(now - min * 60_000).toISOString();

if (process.argv.includes("--clean")) {
  const { error } = await admin.from("whatsapp_conversations").delete().like("peer", "demo-%");
  console.log(error ? `✗ ${error.message}` : "✓ conversaciones demo borradas");
  process.exit(error ? 1 : 0);
}

const demos = [
  { peer: "demo-1", source: "fundadoras", unread: 2, msgs: [[25, "in", "Hola! Quiero que me contacten para sumar mi residencia a EstuRed. (ref. fundadoras)"], [12, "in", "Tenemos 18 habitaciones cerca de Medicina, ¿cómo sigue?"]] },
  { peer: "demo-2", source: "web_residencias", unread: 1, msgs: [[180, "in", "Hola! Vi la web y quiero sumar mi residencia a EstuRed. (ref. web)"]] },
  { peer: "demo-3", source: "instagram", unread: 0, msgs: [[1500, "in", "Hola! Me escribieron por Instagram, quiero saber cómo funciona. (ref. instagram)"], [1490, "out", "¡Hola! Gracias por escribir. Te cuento en 2 minutos cómo funciona."]] },
];

for (const d of demos) {
  const last = d.msgs.at(-1);
  const lastIn = [...d.msgs].reverse().find((m) => m[1] === "in");
  const { data, error } = await admin
    .from("whatsapp_conversations")
    .upsert({ peer: d.peer, source: d.source, unread_count: d.unread, last_inbound_at: ago(lastIn[0]), last_message_at: ago(last[0]) }, { onConflict: "peer" })
    .select("id").single();
  if (error) { console.error(`✗ ${d.peer}: ${error.message}`); process.exit(1); }
  await admin.from("whatsapp_chat_messages").delete().eq("conversation_id", data.id);
  const { error: e2 } = await admin.from("whatsapp_chat_messages").insert(d.msgs.map(([m, dir, body], i) => ({ conversation_id: data.id, direction: dir, wamid: `demo-${d.peer}-${i}`, body, created_at: ago(m) })));
  if (e2) { console.error(`✗ mensajes ${d.peer}: ${e2.message}`); process.exit(1); }
}
console.log("✓ 3 conversaciones demo creadas (borrar: --clean)");
