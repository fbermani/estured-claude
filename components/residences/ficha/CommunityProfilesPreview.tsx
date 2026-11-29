"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { PreviewProfile, PreviewSlot } from "@/lib/residents/communityPreview";

/**
 * Vista previa de la comunidad en la ficha (propuesta C): tarjetas de perfil con filtro por tipo de habitación.
 * Recibe solo lo mínimo para dibujar cada tarjeta (nombre de pila, edad, país, carrera, ciudad de origen) y solo
 * para quien ya puede verlo. Al visitante anónimo no le llega ningún dato individual: `guest` dibuja tarjetas
 * genéricas difuminadas (barras, no texto) con una invitación explícita a crear la cuenta.
 */
export type { PreviewProfile, PreviewSlot };

const TINTS = [
  "bg-forest-tint text-forest-700",
  "bg-orange-tint text-orange-700",
  "bg-mint text-forest-700",
  "bg-sky text-sky-fg",
  "bg-lilac text-lilac-fg",
  "bg-butter text-butter-fg",
];

/** Móvil (< 768 px): una sola caja con renglones separados por filetes. Escritorio: tarjetas sueltas en grilla. */
const LIST =
  "grid max-md:overflow-hidden max-md:rounded-card max-md:border-[1.5px] max-md:border-line max-md:bg-paper max-md:divide-y-[1.5px] max-md:divide-line md:grid-cols-2 md:gap-2.5";
const ROW = "flex items-center gap-3 max-md:min-h-14 max-md:px-3 max-md:py-2 md:rounded-card md:border-line md:bg-paper md:p-3 md:shadow-card md:border";

/** Cuántas tarjetas se muestran a la vez; el resto vive en la página completa de la comunidad. */
const MAX_VISIBLE = 6;

/** Orden habitual de los tipos de habitación en los filtros; los que no figuran van al final. */
const TYPE_ORDER = ["Individual", "Doble", "Triple", "Cuádruple", "Compartida"];
const typeRank = (name: string) => {
  const i = TYPE_ORDER.indexOf(name);
  return i === -1 ? TYPE_ORDER.length : i;
};

function ProfileCard({ profile, index }: { profile: PreviewProfile; index: number }) {
  const place = profile.originCity ?? profile.nationality;
  const origin = [profile.flag, place].filter(Boolean).join(" ");
  const shortLine = [place, profile.career].filter(Boolean).join(", ");
  return (
    <li className={`${ROW} md:transition-transform md:duration-200 md:ease-out-fresh md:hover:-translate-y-0.5`}>
      <span aria-hidden="true" className="relative shrink-0">
        <span className={`flex size-10 items-center justify-center rounded-full text-[15px] font-bold md:size-11 md:text-[17px] ${TINTS[index % TINTS.length]}`}>
          {profile.firstName[0]?.toUpperCase()}
        </span>
        {profile.flag && (
          <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-paper text-sm ring-2 ring-paper md:hidden">{profile.flag}</span>
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold text-ink md:text-sm">
          {profile.firstName}
          {profile.age != null && <span className="font-normal text-ink-faint">, {profile.age}</span>}
        </p>
        {shortLine && <p className="truncate text-[13px] text-ink-soft md:hidden">{shortLine}</p>}
        {origin && <p className="truncate text-[12.5px] text-ink-faint max-md:hidden">{origin}</p>}
        {profile.career && <p className="truncate text-[12.5px] font-semibold text-ink-soft max-md:hidden">{profile.career}</p>}
      </div>
    </li>
  );
}

function GhostCard({ index }: { index: number }) {
  return (
    <li className={ROW} aria-hidden="true">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full md:size-11 ${TINTS[index % TINTS.length]}`}>
        <Icon name="person" className="text-2xl" />
      </span>
      <div className="min-w-0 flex-1 space-y-1.5 blur-[3px]">
        <span className="block h-3 w-1/2 rounded bg-ink/70" />
        <span className="block h-2.5 w-2/3 rounded bg-ink-faint/60" />
        <span className="block h-2.5 w-3/5 rounded bg-ink-soft/60 max-md:hidden" />
      </div>
    </li>
  );
}

export function CommunityProfilesPreview({
  slug,
  isGuest,
  profiles,
  slots,
  totalProfiles,
  scrollFilters = false,
  preview = false,
}: {
  slug: string;
  isGuest: boolean;
  /** Registrados: perfiles visibles. Vacío para el visitante. */
  profiles: PreviewProfile[];
  /** Visitante: un lugar por perfil visible (solo tipo de habitación, sin datos de la persona). */
  slots: PreviewSlot[];
  totalProfiles: number;
  /** En el modal móvil los filtros van en una sola fila con scroll horizontal. */
  scrollFilters?: boolean;
  /** Vista previa del equipo: el visitante ve lugares sin datos y NO se ofrecen los enlaces de crear cuenta / ingresar. */
  preview?: boolean;
}) {
  const [filter, setFilter] = useState<string>("all");
  const source: { id: string; roomTypeName: string | null }[] = isGuest ? slots : profiles;
  const typeNames = Array.from(new Set(source.map((s) => s.roomTypeName).filter((n): n is string => !!n))).sort(
    (a, b) => typeRank(a) - typeRank(b),
  );
  const matches = <T extends { roomTypeName: string | null }>(items: T[]) =>
    filter === "all" ? items : items.filter((i) => i.roomTypeName === filter);
  const shownProfiles = matches(profiles).slice(0, MAX_VISIBLE);
  const shownSlots = matches(slots).slice(0, MAX_VISIBLE);

  return (
    <div className="space-y-3">
      {typeNames.length > 1 && (
        <div role="group" aria-label="Filtrar por tipo de habitación" className={scrollFilters ? "relative -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" : "flex gap-2 max-md:-mr-4 max-md:overflow-x-auto max-md:py-1 max-md:pr-4 md:flex-wrap"}>
          {[
            { value: "all", label: "Todos", count: source.length },
            ...typeNames.map((n) => ({ value: n, label: n, count: source.filter((s) => s.roomTypeName === n).length })),
          ].map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                filter === f.value
                  ? "border-forest bg-forest text-white"
                  : "border-line-2 bg-paper text-ink-soft hover:bg-cream-2"
              }`}
            >
              {f.label}
              {f.value === "all" && <span className="max-md:hidden"> · {f.count}</span>}
              <b className={`ml-1.5 rounded-full px-1.5 text-xs font-bold leading-5 md:hidden ${filter === f.value ? "bg-white/25" : "bg-black/[0.08]"}`}>
                {f.count}
              </b>
            </button>
          ))}
        </div>
      )}

      {isGuest ? (
        <div className="relative">
          <ul className={LIST}>
            {shownSlots.map((s, i) => (
              <GhostCard key={s.id} index={i} />
            ))}
          </ul>
          <div className="relative -mt-32 grid justify-items-center gap-1.5 rounded-b-card bg-gradient-to-b from-transparent to-cream/95 to-35% px-4 pb-4 pt-10 text-center">
            <Icon name="lock" className="text-3xl text-forest" />
            <p className="font-display text-lg font-bold text-ink">Creá tu cuenta para ver quiénes son</p>
            <p className="max-w-[340px] text-[12.5px] text-ink-faint">
              Nombres, carreras e intereses de la comunidad. Es gratis y no te compromete a nada.
            </p>
            {!preview && (
              <>
                <Link
                  href="/register/student"
                  className="mt-2 inline-flex h-12 items-center justify-center rounded-full bg-forest px-6 text-sm font-bold text-white shadow-sm transition duration-200 ease-out-fresh motion-safe:active:scale-[0.97] hover:-translate-y-0.5 hover:bg-forest-600 hover:shadow-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  Crear mi cuenta
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center text-sm font-bold text-forest-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  Ya tengo cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          <ul className={LIST}>
            {shownProfiles.map((p, i) => (
              <ProfileCard key={p.id} profile={p} index={i} />
            ))}
          </ul>
          {/* La función más valiosa de la ficha: es un llamado a la acción, no un enlace de texto. */}
          <Link
            href={`/residencias/${slug}/comunidad`}
            className="group/cta flex items-center gap-3 rounded-card bg-forest py-2.5 pl-4 pr-3 md:gap-4 md:px-5 md:py-4 text-white shadow-forest transition duration-200 ease-out-fresh hover:-translate-y-0.5 hover:bg-forest-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest motion-safe:active:scale-[0.99]"
          >
            <span aria-hidden="true" className="flex -space-x-2.5">
              {profiles.slice(0, 3).map((p, i) => (
                <span
                  key={p.id}
                  className={`flex size-8 items-center justify-center rounded-full border-2 border-forest text-[13px] font-bold md:size-11 md:text-base ${TINTS[i % TINTS.length]}`}
                >
                  {p.firstName[0]?.toUpperCase()}
                </span>
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] font-bold leading-tight md:text-xl">
                Ver los {totalProfiles} {totalProfiles === 1 ? "perfil" : "perfiles"}
              </span>
              <span className="block text-[13px] text-white/85 max-md:hidden">Conocé con quién vas a vivir antes de reservar</span>
            </span>
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full md:size-11 bg-white text-forest-700 transition-transform duration-200 ease-out-fresh group-hover/cta:translate-x-1"
            >
              <Icon name="arrow_forward" className="text-2xl" />
            </span>
          </Link>
        </>
      )}
    </div>
  );
}
