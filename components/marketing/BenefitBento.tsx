type Tone = "forest" | "amber" | "petrol" | "sage" | "lilac";

export type BentoItem = {
  icon: string;
  title: string;
  /** «Lo que suele pasar»: una línea. */
  before: string;
  /** Qué cambia con EstuRed. */
  yes: string;
  tone: Tone;
};

export const TONE: Record<Tone, string> = {
  forest: "bg-forest-tint text-forest-700",
  amber: "bg-amber-soft-100 text-amber-soft-700",
  petrol: "bg-petrol-50 text-petrol-600",
  sage: "bg-sage-100 text-sage-700",
  lilac: "bg-lilac text-lilac-fg",
};

/** /for-students · «Beneficios». */
export const STUDENT_BENEFITS: BentoItem[] = [
  {
    icon: "groups",
    title: "Comunidad visible",
    before: "no sabés con quién vivís hasta que llegás.",
    yes: "Con tu cuenta, podés ver perfiles antes de enviar tu solicitud de reserva.",
    tone: "sage",
  },
  {
    icon: "rule",
    title: "Reglas antes de escribir",
    before: "las reglas aparecen cuando ya pagaste.",
    yes: "Las 5 principales a la vista y el reglamento para descargar.",
    tone: "amber",
  },
  {
    icon: "family_restroom",
    title: "Tu familia te acompaña",
    before: "tu familia se entera por capturas.",
    yes: "Sigue cada paso y te propone opciones.",
    tone: "petrol",
  },
  {
    icon: "sell",
    title: "Precios claros",
    before: "costos que aparecen al final.",
    yes: "Mensualidad, matrícula y depósito, a la vista.",
    tone: "forest",
  },
  {
    icon: "qr_code_2",
    title: "Comprobante de reserva",
    before: "tu reserva depende de un mensaje.",
    yes: "Cuando validamos tu pago, recibís un comprobante con código y QR.",
    tone: "lilac",
  },
];
