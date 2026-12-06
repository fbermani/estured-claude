import { describe, expect, it } from "vitest";
import { DIRECT_CONTACT_METHOD_LABEL, resolveReceivedPaymentDetails } from "@/lib/reservations/receivedPaymentDetails";

const withArs = { reservation_payment_amount_ars: 150000 };
const usdOnly = { reservation_payment_amount_ars: null };

describe("resolveReceivedPaymentDetails (DR88)", () => {
  it.each(["transfer_ars", "mercadopago", "belo", "prex", "uala", "brubank"])("%s cobra en pesos aunque el snapshot sea en dólares", (key) => {
    const r = resolveReceivedPaymentDetails({ chosenMethod: key, snapshot: usdOnly });
    expect(r).toMatchObject({ currency: "ARS", ambiguous: false });
  });

  it.each(["transfer_usd", "paypal", "airtm"])("%s cobra en dólares aunque el snapshot tenga pesos", (key) => {
    expect(resolveReceivedPaymentDetails({ chosenMethod: key, snapshot: withArs })).toMatchObject({ currency: "USD", ambiguous: false });
  });

  it.each(["cash", "western_union", "other"])("%s es ambiguo y usa la moneda del monto acordado", (key) => {
    expect(resolveReceivedPaymentDetails({ chosenMethod: key, snapshot: withArs })).toMatchObject({ currency: "ARS", ambiguous: true });
    expect(resolveReceivedPaymentDetails({ chosenMethod: key, snapshot: usdOnly })).toMatchObject({ currency: "USD", ambiguous: true });
  });

  it("contacto directo (sin medio) usa la moneda del monto y una etiqueta fija", () => {
    const r = resolveReceivedPaymentDetails({ chosenMethod: null, snapshot: withArs });
    expect(r).toEqual({ currency: "ARS", methodLabel: DIRECT_CONTACT_METHOD_LABEL, ambiguous: true });
  });

  it("una clave desconocida se trata como ambigua", () => {
    expect(resolveReceivedPaymentDetails({ chosenMethod: "zzz", snapshot: usdOnly }).ambiguous).toBe(true);
  });

  it("«Otro» usa el nombre que cargó la residencia (primera línea de los datos congelados)", () => {
    const r = resolveReceivedPaymentDetails({ chosenMethod: "other", instructionsSnapshot: "Cheque\nBanco X", snapshot: usdOnly });
    expect(r.methodLabel).toBe("Cheque");
  });

  it("sin snapshot cae en dólares", () => {
    expect(resolveReceivedPaymentDetails({ chosenMethod: "cash", snapshot: null }).currency).toBe("USD");
  });
});
