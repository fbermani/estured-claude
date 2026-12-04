import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CareerReview } from "@/lib/preapertura/careers";

/** Revisiones de carreras. Con error (o sin la migración 0119) devuelve vacío: queda la lista fija y lo escrito a mano sale «Otra». */
export async function loadCareerReviews(admin: SupabaseClient): Promise<CareerReview[]> {
  const { data, error } = await admin.from("preapertura_careers").select("typed_key, approved_name").limit(2000);
  return error || !data ? [] : (data as CareerReview[]);
}
