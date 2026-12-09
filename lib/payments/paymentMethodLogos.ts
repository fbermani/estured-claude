/** Logos de marca en `public/payment-methods/<clave>.<ext>`. Mapa fijo: en Vercel no se puede consultar el disco en runtime. */
const LOGO_EXT: Record<string, "svg" | "png"> = {
  mercadopago: "svg",
  paypal: "svg",
  western_union: "svg",
  uala: "png",
  belo: "png",
  prex: "png",
  brubank: "png",
  airtm: "png",
};

/** Ruta pública del logo del medio, o null si no tiene logo de marca (transferencia, efectivo, otro). */
export function paymentMethodLogoSrc(key: string): string | null {
  const ext = LOGO_EXT[key];
  return ext ? `/payment-methods/${key}.${ext}` : null;
}
