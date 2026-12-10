/** Origen de una conversación de WhatsApp. Se deduce de la referencia que lleva el texto prellenado de cada botón. */
export const WHATSAPP_NUMBER = "5491162130940";

export const WHATSAPP_SOURCES = ["registro", "fundadoras", "web_residencias", "instagram"] as const;
export type WhatsAppSource = (typeof WHATSAPP_SOURCES)[number];

export const SOURCE_LABEL: Record<WhatsAppSource, string> = {
  registro: "Registro",
  fundadoras: "Fundadoras",
  web_residencias: "Web residencias",
  instagram: "Instagram",
};

/** Etiqueta que cada origen agrega al final del texto prellenado. */
const REF_TAG: Record<Exclude<WhatsAppSource, "registro">, string> = {
  fundadoras: "ref. fundadoras",
  web_residencias: "ref. web",
  instagram: "ref. instagram",
};

const REF_TEXT = "Hola! Tengo una residencia y quiero sumarla a EstuRed.";

/** Link `wa.me` al número de EstuRed con el texto prellenado y la referencia del origen. */
export function whatsappContactUrl(source: Exclude<WhatsAppSource, "registro">): string {
  const text = `${REF_TEXT} (${REF_TAG[source]})`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Deduce el origen del primer mensaje. Quien ya tiene cuenta es «registro»; si no, se busca la referencia en el texto. */
export function detectSource(body: string, hasUser: boolean): WhatsAppSource | null {
  if (hasUser) return "registro";
  const m = /\(ref\.\s*(fundadoras|web|instagram)\)/i.exec(body);
  if (!m) return null;
  const k = m[1].toLowerCase();
  return k === "fundadoras" ? "fundadoras" : k === "web" ? "web_residencias" : "instagram";
}
