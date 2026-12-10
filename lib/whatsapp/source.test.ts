import { describe, expect, it } from "vitest";
import { detectSource, whatsappContactUrl } from "@/lib/whatsapp/source";

describe("origen de WhatsApp", () => {
  it("detecta la referencia de cada botón", () => {
    for (const s of ["fundadoras", "web_residencias", "instagram"] as const) {
      const text = decodeURIComponent(whatsappContactUrl(s).split("text=")[1]);
      expect(detectSource(text, false)).toBe(s);
    }
  });
  it("usuario con cuenta es registro; sin pistas es null", () => {
    expect(detectSource("hola", true)).toBe("registro");
    expect(detectSource("hola", false)).toBeNull();
  });
});
