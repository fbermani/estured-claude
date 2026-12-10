import { normalizeAmenityLists } from "@/lib/residences/amenityDetails";
import "server-only";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { residenceAcceptsAge } from "@/lib/residences/age";
import { isMissingColumnError } from "@/lib/residences/changesRequest";
import { isTestAuditSlug } from "@/lib/residences/testSlug";
import { cardPriceFrom } from "@/lib/residences/cardPromotion";
import { loadPromotionsByResidence } from "@/lib/residences/promotions";
import { todayIso } from "@/lib/applications/reservationMoney";
import { getApprovedCustomAmenitiesByResidence } from "@/lib/residences/customAmenitiesDb";
import {
  buildGalleryPhotos,
  loadPhotoMeta,
  rotationUrls,
} from "@/lib/residences/photoMetaDb";
import { nearestUniversityNames } from "@/lib/residences/nearestUniversities";
import { withoutOtherUniversity } from "@/lib/data/buenosAiresUniversities";
import { getResidenceLocation } from "@/lib/residences/residenceLocation";
import {
  computeCapacity,
  residentsToDisplay,
} from "@/lib/residences/occupancy";
import type { Residence, RoomTypeName, RoomTypeOffer } from "@/types/domain";
import {
  residenceAvailabilityMode,
  catalogAvailabilityHint,
  typeAvailabilityState,
} from "@/lib/availability/typeAvailability";
import {
  genderOffers,
  offerPolicies,
} from "@/lib/availability/genderAvailability";
import { loadGenderAvailability } from "@/lib/availability/genderAvailabilityDb";
import { policyFromGender } from "@/lib/residences/roomGender";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { arsToUsdRounded, parseRateCurrency } from "@/lib/pricing/rateDisplay";
import { roundArs } from "@/lib/mock/exchange";

const CANONICAL_ROOM_TYPES: readonly string[] = [
  "Individual",
  "Doble",
  "Triple",
  "Cuádruple",
  "Compartida",
];

/**
 * Catálogo real de residencias verificadas, para `/search` y la home.
 * Reemplaza `lib/mock/residences.ts` (Ciclo 34undevicies) ahora que
 * existen residencias `verified_active` de verdad — antes de esto el
 * buscador principal del sitio mostraba datos inventados.
 */
export async function getCatalogResidences(
  options: { studentAge?: number | null } = {},
): Promise<Residence[]> {
  return (await getCatalogResidencesWithTotal(options)).residences;
}

function toCoordinate(
  value: number | string | null | undefined,
): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Género de la residencia según sus tipos: `genderPolicies` = todos los valores distintos declarados; `genderPolicy` (compat) = el único valor, o "mixto" si hay varios. */
function deriveGenderPolicy(policies: (string | null)[]): {
  genderPolicy?: "mixto" | "solo_mujeres" | "solo_hombres";
  genderPolicies?: ("mixto" | "solo_mujeres" | "solo_hombres")[];
} {
  const set = new Set(
    policies.filter(
      (p): p is "mixto" | "solo_mujeres" | "solo_hombres" =>
        p === "mixto" || p === "solo_mujeres" || p === "solo_hombres",
    ),
  );
  if (set.size === 0) return {};
  const all = [...set];
  return {
    genderPolicy: all.length === 1 ? all[0] : "mixto",
    genderPolicies: all,
  };
}

/** Segundos que el catálogo se sirve desde caché (auditoría 2026-11-19, R19-03). Un cambio de ficha o de cupo tarda hasta este tiempo en verse; `revalidateTag("catalog")` lo fuerza. */
export const CATALOG_REVALIDATE_SECONDS = 120;

type CatalogOptions = { studentAge?: number | null };
/** `reducedSlugs`: residencias con `reduced_visibility` (DR80 (l)); señal interna, `Residence` no la expone. */
type CatalogResult = {
  residences: Residence[];
  total: number;
  reducedSlugs: string[];
};

const getCatalogCached = unstable_cache(
  (options: CatalogOptions) => loadCatalogResidencesUncached(options),
  ["catalog-residences-v2"],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: ["catalog"] },
);

/**
 * Igual que `getCatalogResidences`, pero además devuelve el total publicado antes del filtro por edad (una sola consulta).
 * Cacheado ~2 min por edad: la home, `/search` y el fondo de la preapertura lo repetían en cada request (9 consultas en 3 rondas).
 * En tests (`NODE_ENV=test`) no hay caché de Next: se lee directo de la base.
 */
export async function getCatalogResidencesWithTotal(
  options: CatalogOptions = {},
): Promise<CatalogResult> {
  if (process.env.NODE_ENV === "test")
    return loadCatalogResidencesUncached(options);
  return getCatalogCached({ studentAge: options.studentAge ?? null });
}

async function loadCatalogResidencesUncached(
  options: CatalogOptions = {},
): Promise<CatalogResult> {
  const admin = getSupabaseAdmin();
  if (!admin) return { residences: [], total: 0, reducedSlugs: [] };

  // DR14 (migración 0052): las columnas de edad pueden no existir todavía; en ese caso se reintenta sin ellas (sin filtro por edad).
  type CatalogRow = {
    id: string;
    slug: string;
    name: string;
    public_area: string | null;
    description: string | null;
    min_resident_age?: number | null;
    max_resident_age?: number | null;
    accepts_minors?: boolean | null;
    latitude?: number | string | null;
    longitude?: number | string | null;
    rate_currency?: string | null;
    rate_next_adjustment_on?: string | null;
    rate_adjustment_index?: string | null;
    adjustment_policy?: string | null;
  };
  let residences: CatalogRow[] | null = null;
  const baseCols = "id, slug, name, public_area, description, min_resident_age, max_resident_age, accepts_minors, latitude, longitude, rate_currency, rate_next_adjustment_on, adjustment_policy";
  let withAge = await admin
    .from("residences")
    .select(`${baseCols}, rate_adjustment_index`)
    .eq("status", "verified_active")
    .order("created_at", { ascending: false });
  if (withAge.error && isMissingColumnError(withAge.error)) {
    // Sin la migración 0125 (DR92): se reintenta sin el índice de ajuste (se asume IPC).
    withAge = (await admin
      .from("residences")
      .select(baseCols)
      .eq("status", "verified_active")
      .order("created_at", { ascending: false })) as typeof withAge;
  }
  if (!withAge.error) {
    residences = withAge.data as CatalogRow[];
  } else if (!isMissingColumnError(withAge.error)) {
    console.error(
      "[catalog] error al leer residencias:",
      withAge.error.message,
    );
    return { residences: [], total: 0, reducedSlugs: [] };
  } else {
    // Sin la migración 0122 (DR89) o la 0052 (edad): primero se reintenta sin las columnas de tarifa para no perder coordenadas ni edad.
    const withoutRate = await admin
      .from("residences")
      .select(
        "id, slug, name, public_area, description, min_resident_age, max_resident_age, accepts_minors, latitude, longitude, adjustment_policy",
      )
      .eq("status", "verified_active")
      .order("created_at", { ascending: false });
    if (!withoutRate.error)
      residences = withoutRate.data as CatalogRow[] | null;
    else {
      const legacy = await admin
        .from("residences")
        .select("id, slug, name, public_area, description")
        .eq("status", "verified_active")
        .order("created_at", { ascending: false });
      if (legacy.error) {
        console.error(
          "[catalog] error al leer residencias (sin columnas de edad):",
          legacy.error.message,
        );
        return { residences: [], total: 0, reducedSlugs: [] };
      }
      residences = legacy.data as CatalogRow[] | null;
    }
  }
  // Datos de prueba de auditorías: fuera de toda superficie pública (y del total publicado).
  if (residences) residences = residences.filter((r) => !isTestAuditSlug(r.slug));
  const total = residences?.length ?? 0;
  if (residences && options.studentAge != null) {
    const age = options.studentAge;
    residences = residences.filter((r) =>
      residenceAcceptsAge(
        {
          minResidentAge: r.min_resident_age,
          maxResidentAge: r.max_resident_age,
          acceptsMinors: r.accepts_minors,
        },
        age,
      ),
    );
  }
  if (!residences || residences.length === 0)
    return { residences: [], total, reducedSlugs: [] };

  const ids = residences.map((r) => r.id);
  // DR89: la cotización solo se consulta si alguna residencia anuncia en pesos (para derivar el USD comparable).
  const arsPerUsd = residences.some((r) => r.rate_currency === "ARS")
    ? (await getCurrentExchangeRate()).arsPerUsd
    : 0;

  const [
    { data: roomTypes },
    { data: sections },
    { data: photos },
    { data: stays },
    { data: rooms },
    accessRes,
    photoMeta,
    customByResidence,
    promotionsByResidence,
  ] = await Promise.all([
    admin
      .from("room_types")
      .select(
        "id, residence_id, name, gender_policy, monthly_price_usd, monthly_price_ars, capacity_per_room, profile_availability(status, available_count, hidden_from_search_at)",
      )
      .in("residence_id", ids)
      .eq("is_active", true),
    admin
      .from("residence_profile_sections")
      .select("residence_id, section_type, content")
      .in("residence_id", ids),
    admin
      .from("files")
      .select("id, related_entity_id, storage_path")
      .eq("related_entity_type", "residences")
      .in("related_entity_id", ids)
      .eq("document_type", "residence_photo")
      .eq("status", "approved")
      .order("created_at", { ascending: true }),
    admin
      .from("resident_stays")
      .select("residence_id")
      .in("residence_id", ids)
      .eq("is_current", true)
      .neq("status", "hidden_by_user")
      .neq("status", "inactive"),
    // DR18 (tanda 2): capacidad declarada = habitaciones activas × plazas por habitación.
    // Ojo: PostgREST corta en 1000 filas por defecto; alcanza para el catálogo actual (habitaciones activas de todas las residencias publicadas).
    admin
      .from("rooms")
      .select("residence_id, room_type_id")
      .in("residence_id", ids)
      .eq("is_active", true)
      .limit(1000),
    // Los residentes solo se muestran con Gestión Operativa (Premium); si no se puede leer el plan, no se muestran (fail-closed).
    admin
      .from("residences")
      .select("id, has_operational_management_access")
      .in("id", ids),
    loadPhotoMeta(admin, ids, { reconcile: false }),
    // DR18 t4: ítems «Otro» aprobados (pendientes y rechazados nunca llegan acá).
    getApprovedCustomAmenitiesByResidence(admin, ids),
    // DR18 t4: promociones vigentes por tipo para el «antes/ahora» de la tarjeta (sin la 0060 queda la tarifa de lista).
    loadPromotionsByResidence(admin, ids),
  ]);
  // Disponibilidad por género (migración 0075): sin ella queda el detalle por tipo de siempre.
  const genderRows = await loadGenderAvailability(
    admin,
    (roomTypes ?? []).map((rt) => rt.id as string),
  );
  const { data: qualityRows, error: qualityError } = await admin
    .from("residence_private_details")
    .select("residence_id, quality_visibility_status")
    .in("residence_id", ids);
  if (qualityError)
    console.error(
      "[catalog] no se pudo leer la visibilidad de las residencias:",
      qualityError.message,
    );
  const reducedIds = new Set(
    (qualityError ? [] : (qualityRows ?? []))
      .filter((q) => q.quality_visibility_status === "reduced_visibility")
      .map((q) => q.residence_id as string),
  );
  if (accessRes.error)
    console.error(
      "[catalog] no se pudo leer el plan de las residencias:",
      accessRes.error.message,
    );
  const premiumById = new Map(
    (accessRes.error ? [] : (accessRes.data ?? [])).map((a) => [
      a.id as string,
      a.has_operational_management_access as boolean | null,
    ]),
  );

  const residentsCountById = new Map<string, number>();
  for (const stay of stays ?? []) {
    residentsCountById.set(
      stay.residence_id,
      (residentsCountById.get(stay.residence_id) ?? 0) + 1,
    );
  }

  // DR81 (n): una residencia con tipos pero TODOS ocultos por datos vencidos no se muestra (no aparece con precio 0). Sin ningún tipo se mantiene como hoy.
  const isHiddenType = (rt: { profile_availability: unknown }) =>
    !!(
      rt.profile_availability as {
        hidden_from_search_at?: string | null;
      } | null
    )?.hidden_from_search_at;
  const allTypesHidden = new Set(
    ids.filter((id) => {
      const types = (roomTypes ?? []).filter((rt) => rt.residence_id === id);
      return types.length > 0 && types.every(isHiddenType);
    }),
  );
  if (allTypesHidden.size > 0)
    residences = residences.filter((r) => !allTypesHidden.has(r.id));

  const result = residences.map((r): Residence => {
    const rts = (roomTypes ?? [])
      .filter((rt) => rt.residence_id === r.id)
      .map((rt) => ({
        ...rt,
        profile_availability: rt.profile_availability as unknown as {
          status: string;
          available_count: number | null;
          hidden_from_search_at: string | null;
        } | null,
      }))
      // G1 (DR81 (n)): los tipos con datos vencidos (`hidden_from_search_at`) no se muestran en el catálogo.
      .filter((rt) => !rt.profile_availability?.hidden_from_search_at);

    // DR18 (tanda 2): la tarjeta pasa de a una las fotos destacadas (o las primeras 5), sin rotación automática; la primera es la portada.
    const typeNames = new Map(
      rts.map((rt) => [rt.id as string, rt.name as string]),
    );
    const photoUrls = rotationUrls(
      buildGalleryPhotos(
        (photos ?? [])
          .filter((p) => p.related_entity_id === r.id)
          .map((p) => ({
            id: p.id as string,
            storage_path: p.storage_path as string,
          })),
        photoMeta.byFileId,
        (path) =>
          admin.storage.from("public-residence-media").getPublicUrl(path).data
            .publicUrl,
        typeNames,
      ),
    );
    const capacityPlaces = computeCapacity(
      rts.map((rt) => ({
        id: rt.id as string,
        capacity_per_room: rt.capacity_per_room as number | null,
      })),
      (rooms ?? [])
        .filter((rm) => rm.residence_id === r.id)
        .map((rm) => ({ room_type_id: rm.room_type_id as string })),
    );
    const residentsRaw = residentsCountById.get(r.id) ?? 0;
    const residentsVisible =
      residentsToDisplay(premiumById.get(r.id), residentsRaw) ?? 0;

    const sectionMap = Object.fromEntries(
      (sections ?? [])
        .filter((s) => s.residence_id === r.id)
        .map((s) => [s.section_type, s.content]),
    );
    const custom = customByResidence.get(r.id);
    const { services, commonAreas } = normalizeAmenityLists({
      services: [
        ...new Set([
          ...((sectionMap.services?.items as string[]) ?? []),
          ...(custom?.services ?? []),
        ]),
      ],
      commonAreas: [
        ...new Set([
          ...((sectionMap.common_areas?.items as string[]) ?? []),
          ...(custom?.areas ?? []),
        ]),
      ],
    });
    const nearUniversities = withoutOtherUniversity(
      (sectionMap.near_universities?.items as string[]) ?? [],
    );
    // La tarjeta muestra solo las 3 sedes más cercanas; la ficha las lista todas (y el filtro usa la lista completa).
    const cardUniversities = nearestUniversityNames(
      nearUniversities,
      getResidenceLocation(r),
    );

    // D3/H03: la disponibilidad la manda el tipo de habitación (`profile_availability`),
    // siempre vía el helper único. El precio "desde" excluye los tipos completos.
    const typeStates = rts.map((rt) =>
      typeAvailabilityState(rt.profile_availability?.status),
    );
    // DR89: la tarifa nativa manda. En pesos, `cardPriceFrom` trabaja en ARS (es agnóstico a la unidad) y después se deriva el USD comparable.
    const rateCurrency = parseRateCurrency(r.rate_currency);
    const isArs = rateCurrency === "ARS";
    const nativeOf = (rt: {
      monthly_price_usd: unknown;
      monthly_price_ars?: unknown;
    }) => (isArs ? Number(rt.monthly_price_ars) : Number(rt.monthly_price_usd));
    const usdOf = (native: number) =>
      isArs ? arsToUsdRounded(native, arsPerUsd) : native;
    const cardPrice = cardPriceFrom(
      rts.map((rt, i) => ({
        id: rt.id as string,
        listUsd: nativeOf(rt),
        state: typeStates[i],
      })),
      promotionsByResidence.get(r.id) ?? [],
      todayIso(),
    );
    const priceFromUsd = usdOf(cardPrice.fromUsd ?? 0);
    const priceFromListUsd =
      cardPrice.listFromUsd != null ? usdOf(cardPrice.listFromUsd) : null;
    const availabilityMode = residenceAvailabilityMode(typeStates);

    // Una oferta por tipo; si el tipo tiene VARIOS géneros declarados (0075), una por género («Doble femenina» / «Doble masculina»),
    // cada una con su propio estado. El estado del tipo manda cuando es más restrictivo (`effectiveGenderState`).
    const offersByType = new Map(
      rts.map((rt) => [
        rt.id as string,
        genderOffers(
          rt.profile_availability?.status,
          genderRows.byType.get(rt.id as string) ?? [],
        ),
      ]),
    );
    const roomTypeOffers: RoomTypeOffer[] = rts
      .filter((rt) => CANONICAL_ROOM_TYPES.includes(rt.name))
      .flatMap((rt): RoomTypeOffer[] => {
        const base = {
          type: rt.name as RoomTypeName,
          priceUsd: usdOf(nativeOf(rt)),
          ...(isArs ? { priceArs: roundArs(nativeOf(rt)) } : {}),
        };
        const offers = offersByType.get(rt.id as string) ?? [];
        const specified = offers.filter((o) => o.gender !== "sin_especificar");
        if (specified.length < 2)
          return [
            {
              ...base,
              available:
                typeAvailabilityState(rt.profile_availability?.status) ===
                "available",
            },
          ];
        return offers.map((o) => {
          const policy = policyFromGender(o.gender);
          return {
            ...base,
            available: o.state === "available",
            ...(policy
              ? { gender: policy as NonNullable<RoomTypeOffer["gender"]> }
              : {}),
          };
        });
      });
    // Género de la residencia: si el tipo declara géneros por habitación (0075) se usan esos; si no, el `gender_policy` del tipo.
    const genderSources = rts.flatMap((rt) => {
      const fromOffers = offerPolicies(offersByType.get(rt.id as string) ?? []);
      return fromOffers.length > 0
        ? fromOffers
        : [rt.gender_policy as string | null];
    });

    return {
      slug: r.slug,
      name: r.name,
      zone: r.public_area ?? "CABA",
      city: "CABA",
      mode: "perfil_verificado",
      verificationStatus: "verified_active",
      availabilityMode,
      published: true,
      priceFromUsd,
      ...(isArs
        ? {
            rateCurrency: "ARS" as const,
            priceFromArs: roundArs(cardPrice.fromUsd ?? 0),
            ...(cardPrice.listFromUsd != null
              ? { priceFromListArs: roundArs(cardPrice.listFromUsd) }
              : {}),
            adjustmentPolicy: r.adjustment_policy ?? null,
            rateNextAdjustmentOn: r.rate_next_adjustment_on ?? null,
            rateAdjustmentIndex: r.rate_adjustment_index ?? null,
          }
        : {}),
      ...(priceFromListUsd != null && cardPrice.promotionPercent != null
        ? { priceFromListUsd, promotionPercent: cardPrice.promotionPercent }
        : {}),
      matriculaUsd: null,
      depositoUsd: null,
      roomTypes: roomTypeOffers,
      services,
      commonAreas,
      highlightedRules: [],
      ...(r.min_resident_age != null
        ? {
            minResidentAge: r.min_resident_age,
            maxResidentAge: r.max_resident_age ?? null,
            acceptsMinors: r.accepts_minors === true,
          }
        : {}),
      nearUniversities,
      cardUniversities,
      idealFor: "",
      description: r.description ?? "",
      photos: photoUrls,
      hasWaitlist: availabilityMode === "full",
      availabilityHint: catalogAvailabilityHint(typeStates),
      residentsCount: residentsVisible,
      capacityPlaces: capacityPlaces > 0 ? capacityPlaces : undefined,
      latitude: toCoordinate(r.latitude),
      longitude: toCoordinate(r.longitude),
      ...deriveGenderPolicy(genderSources),
    };
  });
  const reducedSlugs = result
    .filter((_, i) => reducedIds.has(residences![i].id))
    .map((r) => r.slug);
  // Las reducidas van al final también para quienes consumen el catálogo sin filtrar (for-students, panel del estudiante).
  const reduced = new Set(reducedSlugs);
  const ordered = [
    ...result.filter((r) => !reduced.has(r.slug)),
    ...result.filter((r) => reduced.has(r.slug)),
  ];
  return { residences: ordered, total, reducedSlugs };
}
