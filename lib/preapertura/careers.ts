/**
 * Carreras de la preapertura (DR84). Módulo PURO. La lista pública es la fija más las que el superadmin aprobó. Un texto escrito a mano
 * no se muestra a nadie hasta que se revisa.
 */
import { CAREER_OPTIONS } from "@/lib/preapertura/options";

export type CareerReview = { typed_key: string; approved_name: string | null };

/** Clave de comparación: sin tildes, en minúsculas y con espacios simples. */
export function careerKey(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Lista que se ofrece en el formulario: las fijas y después las aprobadas, en orden alfabético. */
export function careerList(reviews: readonly CareerReview[]): string[] {
  const seen = new Set(CAREER_OPTIONS.map(careerKey));
  const added: string[] = [];
  for (const { approved_name: name } of reviews) {
    if (!name || seen.has(careerKey(name))) continue;
    seen.add(careerKey(name));
    added.push(name);
  }
  return [...CAREER_OPTIONS, ...added.sort((a, b) => a.localeCompare(b, "es"))];
}

/** Nombre público de lo que alguien guardó: de la lista, o el aprobado para ese texto; `null` si no está aprobado. */
export function resolveCareer(text: string, reviews: readonly CareerReview[]): string | null {
  const key = careerKey(text);
  const review = reviews.find((r) => r.typed_key === key);
  if (review) return review.approved_name;
  return careerList(reviews).find((name) => careerKey(name) === key) ?? null;
}

/** ¿Falta revisarla? No está en la lista ni se descartó. */
export function isPendingCareer(text: string, reviews: readonly CareerReview[]): boolean {
  const key = careerKey(text);
  return key !== "" && !reviews.some((r) => r.typed_key === key) && resolveCareer(text, reviews) === null;
}

export type PendingCareer = { key: string; text: string; count: number };

export function pendingCareers(careers: readonly (string | null)[], reviews: readonly CareerReview[]): PendingCareer[] {
  const found = new Map<string, PendingCareer>();
  for (const raw of careers) {
    const text = raw?.trim() ?? "";
    if (!isPendingCareer(text, reviews)) continue;
    const key = careerKey(text);
    const item = found.get(key);
    if (item) item.count += 1;
    else found.set(key, { key, text, count: 1 });
  }
  return [...found.values()];
}
