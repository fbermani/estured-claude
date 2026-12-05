/** Estados de un mensaje (webhook de Meta). Puro: Meta reintenta hasta 7 días y puede llegar desordenado. */
export type MessageStatus = "accepted" | "sent" | "delivered" | "read" | "failed";

const PREVIOUS: Record<Exclude<MessageStatus, "accepted">, MessageStatus[]> = {
  sent: ["accepted"],
  delivered: ["accepted", "sent"],
  read: ["accepted", "sent", "delivered"],
  failed: ["accepted", "sent"],
};

export function isReportedStatus(value: string): value is Exclude<MessageStatus, "accepted"> {
  return Object.prototype.hasOwnProperty.call(PREVIOUS, value);
}

/** Estados desde los que se puede pasar a `next`: un estado nunca retrocede. */
export function statusesBefore(next: Exclude<MessageStatus, "accepted">): MessageStatus[] {
  return PREVIOUS[next];
}

/** «Baja», «BAJA.», « stop » → true. Solo el mensaje entero: una frase que contiene «baja» no da de baja. */
export function isOptOutText(text: string): boolean {
  const word = text.normalize("NFD").replace(/[^a-zA-Z ]/g, "").trim().toUpperCase();
  return word === "BAJA" || word === "STOP";
}
