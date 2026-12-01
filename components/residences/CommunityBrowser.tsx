"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { FlagAvatar } from "@/components/residences/FlagAvatar";
import { useReservationSelection } from "@/components/residences/reservationSelection";
import { StatusTag } from "@/components/ui/StatusTag";
import { FilterChips } from "@/components/ui/FilterChips";
import { EmptyState } from "@/components/ui/EmptyState";
import { computeCommunityStats } from "@/lib/residents/communityStats";
import { canOfferBedSelection, typeAvailabilityMode } from "@/lib/availability/typeAvailability";
import type { CommunityProfileCard, CommunityRoomTypeSummary, CommunitySummary } from "@/lib/residents/communityVisibility";

/**
 * Explorador de comunidad — barra de ocupación con desglose por tipo,
 * secciones por tipo de habitación en grilla tipo masonry (columnas
 * CSS: cada card ocupa solo la altura de su propio contenido, sin
 * panel lateral fijo) y el perfil del residente (Sobre mí / Intereses
 * / Hábitos) como card flotante al pasar el mouse sobre cada
 * estudiante. Elegir una plaza libre completa el tipo de habitación
 * en "Tu solicitud de reserva" en tiempo real (sin recargar la
 * página) vía `useReservationSelection` — pedido del dueño en Ciclo
 * 35octodevicies. Se omiten a propósito: "señales de convivencia" con
 * estado positivo/negativo (feature futura) y la selección de cama
 * puntual a nivel de base de datos (Gestión Operativa, no wireada) —
 * la plaza elegida solo se resalta visualmente, la reserva real sigue
 * siendo a nivel de tipo de habitación.
 *
 * D3/H03 (Ciclo 55): la disponibilidad la manda el TIPO de habitación
 * (`availabilityState`, helper `lib/availability/typeAvailability.ts`). Las
 * camas libres de las habitaciones son solo información: el slot libre
 * ofrece "Elegí este lugar" únicamente si el tipo está disponible y la
 * pantalla permite elegir (`allowSelection`; "Mi residencia" no).
 */

function items(value: Record<string, unknown> | null | undefined): string[] {
  const list = value?.items;
  return Array.isArray(list) ? list.filter((i): i is string => typeof i === "string") : [];
}

function Avatar({ card, index, size = "sm" }: { card: CommunityProfileCard; index: number; size?: "sm" | "lg" }) {
  return (
    <FlagAvatar
      initial={card.firstName?.[0]?.toUpperCase() ?? "?"}
      flag={card.countryFlag}
      flagLabel={card.nationality}
      index={index}
      size={size}
    />
  );
}

function subtitle(card: CommunityProfileCard): string {
  const parts = [card.age != null ? `${card.age}` : null, card.career ?? null].filter(Boolean);
  return parts.join(" · ");
}

const POPUP_WIDTH = 288;
const POPUP_MARGIN = 8;

function ResidentCell({ card, index, isGuest }: { card: CommunityProfileCard; index: number; isGuest: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const close = useCallback(() => {
    cancelClose();
    setOpen(false);
  }, [cancelClose]);
  // El mouse pasa del botón a la tarjeta flotante: una pequeña demora evita que se cierre en el trayecto.
  const closeSoon = useCallback(() => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  }, [cancelClose]);
  const show = useCallback(() => {
    cancelClose();
    setOpen(true);
  }, [cancelClose]);

  // La tarjeta flotante va en un portal con posición fija: así no la recortan los `overflow-hidden` del acordeón ni la tapan las
  // tarjetas vecinas. Se ubica debajo del residente (o arriba si no entra) y siempre dentro de la ventana.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) {
      setPos(null);
      return;
    }
    const r = buttonRef.current.getBoundingClientRect();
    const width = Math.min(POPUP_WIDTH, window.innerWidth - POPUP_MARGIN * 2);
    const left = Math.min(Math.max(r.left + r.width / 2 - width / 2, POPUP_MARGIN), window.innerWidth - width - POPUP_MARGIN);
    const height = popupRef.current?.offsetHeight ?? 0;
    const below = r.bottom + POPUP_MARGIN;
    let top = below;
    if (height && below + height > window.innerHeight - POPUP_MARGIN) {
      const above = r.top - POPUP_MARGIN - height;
      top = above >= POPUP_MARGIN ? above : Math.max(POPUP_MARGIN, window.innerHeight - height - POPUP_MARGIN);
    }
    setPos({ left, top, width });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!wrapperRef.current?.contains(t) && !popupRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  useEffect(() => cancelClose, [cancelClose]);

  if (card.kind === "placeholder") {
    return (
      <div data-resident className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-cream-2 p-2.5 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:px-4 max-md:py-1.5 max-md:[[data-resident]+&]:border-t-[1.5px] max-md:[[data-resident]+&]:border-line">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-100 text-ink-faint">
          <Icon name="person" className="text-xl" />
        </div>
        <div>
          <p className="text-sm font-semibold text-ink-faint">Plaza ocupada</p>
          <p className="text-xs text-ink-faint">Residente pendiente de activar cuenta</p>
        </div>
      </div>
    );
  }

  const interests = items(card.interests);
  const habits = items(card.habits);

  return (
    <div
      ref={wrapperRef}
      data-resident
      className="relative max-md:[[data-resident]+&]:border-t-[1.5px] max-md:[[data-resident]+&]:border-line"
      onKeyDown={(e) => e.key === "Escape" && close()}
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null;
        if (next && (wrapperRef.current?.contains(next) || popupRef.current?.contains(next))) return;
        if (next) close();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : show())}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && show()}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-paper p-2.5 text-left transition duration-200 ease-out-fresh hover:border-(--tone) hover:shadow-card focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-(--tone) max-md:min-h-13 max-md:rounded-none max-md:border-0 max-md:bg-transparent max-md:px-4 max-md:py-1.5 max-md:focus-visible:outline-offset-[-3px]"
        aria-expanded={open}
      >
        <Avatar card={card} index={index} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink">{card.firstName}</p>
          {subtitle(card) && <p className="truncate text-xs text-ink-soft">{subtitle(card)}</p>}
        </div>
        {/* La visibilidad va en un envoltorio: `.material-symbols-outlined` fija `display` y le gana a `hidden`. */}
        <span className="flex shrink-0 max-md:hidden">
          <Icon name="expand_more" className="text-base text-ink-faint" />
        </span>
        <span className="flex shrink-0 md:hidden">
          <Icon name="chevron_right" className="text-xl text-ink-faint" />
        </span>
      </button>

      {/* Perfil completo flotante al hover/click — reemplaza el panel
          lateral fijo (pedido del dueño: no ocupar una columna con un
          solo perfil, mostrarlo como card flotante por estudiante). */}
      {open &&
        createPortal(
        <div
          ref={popupRef}
          role="dialog"
          aria-label={`Perfil de ${card.firstName}`}
          onPointerEnter={(e) => e.pointerType === "mouse" && show()}
          onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
          style={{ position: "fixed", left: pos?.left ?? 0, top: pos?.top ?? 0, width: pos?.width ?? POPUP_WIDTH, visibility: pos ? "visible" : "hidden" }}
          className="z-[80] max-h-[calc(100vh-16px)] overflow-y-auto rounded-card border-[1.5px] border-line bg-paper p-5 text-left shadow-float"
        >
          <div className="flex items-center gap-3">
            <Avatar card={card} index={index} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-ink">{card.firstName}</p>
              {subtitle(card) && <p className="truncate text-xs font-medium text-ink-soft">{subtitle(card)}</p>}
              {card.originCity && <p className="truncate text-xs text-ink-faint">De {card.originCity}</p>}
            </div>
          </div>

          {isGuest ? (
            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              <Link href="/login" className="font-semibold text-forest-700 hover:underline">
                Iniciá sesión
              </Link>{" "}
              para ver su edad, carrera, intereses y hábitos.
            </p>
          ) : (
            <>
              {card.bio && (
                <div className="mt-4">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted">
                    <Icon name="person" className="text-xs" /> Sobre mí
                  </h4>
                  <p className="text-xs leading-relaxed text-ink-soft">{card.bio}</p>
                </div>
              )}
              {interests.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted">
                    <Icon name="favorite" className="text-xs" /> Intereses
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {interests.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-line bg-cream-2 px-2.5 py-1 text-xs font-medium text-ink-soft"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {habits.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-muted">
                    <Icon name="schedule" className="text-xs" /> Hábitos
                  </h4>
                  <ul className="space-y-1.5">
                    {habits.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs font-medium text-ink-soft">
                        <Icon name="check_circle" className="text-sm text-forest-700" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!card.bio && interests.length === 0 && habits.length === 0 && (
                <p className="mt-4 text-xs italic text-ink-faint">
                  Este residente todavía no completó su perfil de convivencia.
                </p>
              )}
            </>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Plaza libre informativa: sin acción. El estado manda el tipo de habitación (D3). */
function InfoFreeSlot({ typeAvailable }: { typeAvailable: boolean }) {
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-dashed border-line-2 bg-paper p-2.5 max-md:mx-3 max-md:my-1 max-md:min-h-12 max-md:rounded-field max-md:py-1">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-100 text-ink-faint max-md:size-8">
        <Icon name="bed" className="text-xl" />
      </div>
      <div className="max-md:flex max-md:flex-wrap max-md:items-baseline max-md:gap-x-2">
        <p className="text-sm font-semibold text-ink-soft">Plaza libre</p>
        {!typeAvailable && <p className="text-xs text-ink-faint">Sin disponibilidad informada</p>}
      </div>
    </div>
  );
}

function FreeBedSlot({ slug, roomTypeId, slotKey }: { slug: string; roomTypeId: string | null; slotKey: string }) {
  const router = useRouter();
  const { slotKey: selectedSlotKey, select, hasSheet } = useReservationSelection();
  const isSelected = selectedSlotKey === slotKey;

  // Solo la ficha de residencia tiene el modal de solicitud en la misma
  // página — desde acá (por ejemplo /residencias/[slug]/comunidad, sin
  // modal) seleccionar navega a la ficha real en vez de solo actualizar
  // estado que nadie mostraría.
  const handleSelect = () => {
    if (!roomTypeId) return;
    if (hasSheet) {
      select(roomTypeId, slotKey);
    } else {
      router.push(`/residencias/${slug}?room=${roomTypeId}&solicitar=1#tarifas`);
    }
  };

  // Sin tipo de habitación resuelto (no debería pasar con datos reales)
  // — se mantiene el fallback de navegación directa al formulario.
  if (!roomTypeId) {
    return (
      <Link
        href={`/residencias/${slug}#tarifas`}
        className="group flex items-center gap-3 rounded-2xl border-2 border-dashed border-success-fg/40 bg-success-bg/40 p-2.5 transition-colors duration-300 hover:bg-success-bg max-md:mx-3 max-md:my-1 max-md:min-h-12 max-md:rounded-field max-md:py-1"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success-bg text-success-fg transition-transform duration-300 group-hover:scale-110">
          <Icon name="bed" className="text-xl" />
        </div>
        <div>
          <p className="text-sm font-bold text-success-fg">Cama disponible</p>
          <p className="text-xs text-success-fg/80">Enviar solicitud para este lugar</p>
        </div>
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSelect}
      aria-pressed={isSelected}
      className={`group flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition-[background-color,border-color,box-shadow] duration-200 ease-out-fresh max-md:mx-3 max-md:my-1 max-md:min-h-12 max-md:w-[calc(100%-1.5rem)] max-md:rounded-field max-md:py-1 ${
        isSelected
          ? "border-solid border-forest bg-forest-tint shadow-card"
          : "border-dashed border-success-fg/40 bg-success-bg/40 hover:border-success-fg hover:bg-success-bg"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-200 ease-out-fresh max-md:size-8 ${
          isSelected ? "animate-select-pop bg-forest text-white" : "bg-success-bg text-success-fg group-hover:scale-110"
        }`}
      >
        <Icon name={isSelected ? "check" : "bed"} className="text-xl" />
      </div>
      <div className="max-md:flex max-md:flex-wrap max-md:items-baseline max-md:gap-x-2">
        <p className={`text-sm font-bold ${isSelected ? "text-forest-700" : "text-success-fg"}`}>
          {isSelected ? "Plaza seleccionada" : "Cama disponible"}
        </p>
        <p className={`text-xs ${isSelected ? "text-forest-700/80" : "text-success-fg/80"}`}>
          {isSelected ? "Completá tu solicitud" : "Elegí este lugar para tu solicitud"}
        </p>
      </div>
    </button>
  );
}

function RoomTypeSection({
  roomType,
  cards,
  slug,
  isGuest,
  startIndex,
  allowSelection,
  defaultOpen,
}: {
  roomType: CommunityRoomTypeSummary;
  cards: CommunityProfileCard[];
  slug: string;
  isGuest: boolean;
  startIndex: number;
  allowSelection: boolean;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const title = roomType.genderPolicyLabel ? `${roomType.roomTypeName} ${roomType.genderPolicyLabel}` : roomType.roomTypeName;

  const hasRooms = roomType.rooms.length > 0;
  const unassigned = cards.filter((c) => !c.roomId || !roomType.rooms.some((r) => r.roomId === c.roomId));
  const indexOf = (card: CommunityProfileCard) => startIndex + cards.indexOf(card);

  // El estado que se muestra es el del TIPO (StatusTag, copy oficial); las camas
  // libres por habitación quedan como información en cada card (D3/H03).
  const typeState = roomType.availabilityState;
  const offerSelection = allowSelection && canOfferBedSelection(typeState);
  const renderFreeSlot = (key: string, slotKey: string) =>
    offerSelection ? (
      <FreeBedSlot key={key} slotKey={slotKey} slug={slug} roomTypeId={roomType.roomTypeId} />
    ) : (
      <InfoFreeSlot key={key} typeAvailable={typeState === "available"} />
    );

  return (
    <section className="overflow-hidden rounded-card border-[1.5px] border-line border-l-4 border-l-(--tone) bg-paper shadow-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-(--tone) max-md:grid max-md:min-h-14 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-0 max-md:py-2.5 max-md:pl-4 max-md:pr-3"
        aria-expanded={open}
      >
        <span className="min-w-0">
          <span className="block font-display text-[17px] font-bold leading-tight text-ink">{title}</span>
          <span className="block text-[13px] text-ink-faint">
            {roomType.occupiedCount} {roomType.occupiedCount === 1 ? "residente" : "residentes"}
            {(roomType.availableCount ?? 0) > 0 && ` · ${roomType.availableCount} ${roomType.availableCount === 1 ? "cama libre" : "camas libres"}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3 max-md:contents">
          {typeState && (
            <span className="max-md:col-start-1 max-md:mt-1">
              <StatusTag mode={typeAvailabilityMode(typeState)} roomTypeName={roomType.roomTypeName} />
            </span>
          )}
          <Icon
            name="expand_more"
            className={`text-2xl text-(--tone-700) transition-transform duration-300 max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {/* Animación de altura vía grid-rows 0fr→1fr (contenido siempre
          montado, sin saltos bruscos al expandir/colapsar). */}
      <div
        className={`grid transition-[grid-template-rows] duration-300 ease-[var(--ease-fresh)] ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line md:px-5 md:pb-4 md:pt-4">
            {hasRooms ? (
              <div className="grid items-start md:grid-cols-2 md:gap-3 xl:grid-cols-3">
                {/* Desglose por habitación física — quién vive en cada una
                    y qué camas quedan libres, en grilla tipo masonry
                    (columnas CSS) para que cada card ocupe solo la altura
                    de su propio contenido, sin huecos grandes al lado de
                    una habitación expandida (Ciclo 35octodevicies). */}
                {roomType.rooms.map((room) => (
                  <div
                    key={room.roomId}
                    className="h-full rounded-card border border-line bg-cream/70 p-3 transition-shadow duration-300 hover:shadow-card max-md:rounded-none max-md:border-0 max-md:border-line max-md:bg-transparent max-md:p-0 max-md:pb-1 max-md:[[data-room]+&]:border-t-[1.5px]"
                    data-room
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-3 px-1 max-md:mb-0 max-md:px-4 max-md:pt-2.5">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-ink max-md:text-[13px] max-md:text-ink-faint">
                        <span className="flex max-md:hidden">
                          <Icon name="meeting_room" className="text-base text-(--tone-700)" />
                        </span>
                        {room.label}
                      </p>
                      <span
                        className={`text-xs font-semibold ${room.freeBeds > 0 ? "text-success-fg" : "text-ink-faint"}`}
                      >
                        <span className="md:hidden">{room.occupiedCount} de </span>
                        <span className="max-md:hidden">{room.occupiedCount}/</span>
                        {room.capacityPerRoom}{" "}
                        {room.capacityPerRoom === 1 ? "cama" : "camas"}
                        {room.freeBeds > 0 && (
                          <>
                            <span className="md:hidden">, </span>
                            <span className="max-md:hidden"> · </span>
                            {room.freeBeds} libre{room.freeBeds > 1 ? "s" : ""}
                          </>
                        )}
                      </span>
                    </div>
                    <div className="grid md:gap-2.5">
                      {cards
                        .filter((c) => c.roomId === room.roomId)
                        .map((card) => (
                          <ResidentCell key={card.residentStayId} card={card} index={indexOf(card)} isGuest={isGuest} />
                        ))}
                      {Array.from({ length: room.freeBeds }, (_, i) =>
                        renderFreeSlot(`slot-${room.roomId}-${i}`, `${roomType.roomTypeId}-slot-${room.roomId}-${i}`),
                      )}
                    </div>
                  </div>
                ))}
                {unassigned.length > 0 && (
                  <div data-room className="rounded-card border border-line bg-cream/70 p-3 max-md:rounded-none max-md:border-0 max-md:border-line max-md:bg-transparent max-md:p-0 max-md:pb-1 max-md:[[data-room]+&]:border-t-[1.5px]">
                    <p className="mb-2.5 px-1 text-sm font-bold text-ink-soft max-md:mb-0 max-md:px-4 max-md:pt-2.5 max-md:text-[13px]">Sin habitación asignada</p>
                    <div className="grid md:gap-2.5">
                      {unassigned.map((card) => (
                        <ResidentCell key={card.residentStayId} card={card} index={indexOf(card)} isGuest={isGuest} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Fallback: la residencia no cargó habitaciones físicas todavía */
              <div className="grid md:grid-cols-2 md:gap-3 xl:grid-cols-3">
                {cards.map((card) => (
                  <ResidentCell key={card.residentStayId} card={card} index={indexOf(card)} isGuest={isGuest} />
                ))}
                {Array.from({ length: roomType.availableCount ?? 0 }, (_, i) =>
                  renderFreeSlot(`slot-${i}`, `${roomType.roomTypeId}-slot-${i}`),
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Fila de cifras del panel de escritorio: número grande arriba, etiqueta abajo. */
function PanelStats({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-3">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse">
          <dt className="text-[13px] text-ink-faint">{stat.label}</dt>
          <dd className="whitespace-nowrap font-display text-[1.9rem] font-bold leading-none tracking-tight tabular-nums text-forest-700">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CommunityBrowser({
  summary,
  slug,
  isGuest,
  allowSelection = true,
  statement = "",
}: {
  summary: CommunitySummary;
  slug: string;
  isGuest: boolean;
  /** Frase de la residencia («Qué estudiantes buscan»); vacía si no la cargó. */
  statement?: string;
  /** `false` donde no se está buscando lugar (p. ej. "Mi residencia"): sin "Elegí este lugar" ni "Enviar solicitud". */
  allowSelection?: boolean;
}) {
  const cardsByRoomType = useMemo(() => {
    const map = new Map<string | null, CommunityProfileCard[]>();
    for (const card of summary.cards) {
      const list = map.get(card.roomTypeId) ?? [];
      list.push(card);
      map.set(card.roomTypeId, list);
    }
    return map;
  }, [summary.cards]);

  const totalPlaces = summary.totalResidents + summary.totalAvailable;
  const sections = summary.byRoomType.filter(
    (rt) => rt.occupiedCount > 0 || (rt.availableCount ?? 0) > 0,
  );
  // Panel de escritorio: el grupo "Sin tipo asignado" no es un tipo real, no se lista ni se cuenta.
  const typedSections = sections.filter((rt) => rt.roomTypeId !== null);
  const totalRooms = typedSections.reduce((n, rt) => n + rt.rooms.length, 0);
  // Cifras de personas con los mismos mínimos de privacidad que la ficha (el visitante no recibe esos datos: dan null).
  const peopleStats = useMemo(() => computeCommunityStats(summary.cards), [summary.cards]);
  // Países de origen con bandera, de más a menos residentes. Solo si la cifra de países pasó el mínimo de privacidad.
  const origins = useMemo(() => {
    const map = new Map<string, { flag: string; name: string; count: number }>();
    for (const card of summary.cards) {
      if (card.kind !== "profile" || !card.countryFlag || !card.nationality) continue;
      const entry = map.get(card.nationality) ?? { flag: card.countryFlag, name: card.nationality, count: 0 };
      entry.count += 1;
      map.set(card.nationality, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  }, [summary.cards]);
  const MAX_ORIGINS = 8;

  // Índice de arranque por sección para variar los colores de avatar.
  let runningIndex = 0;
  const sectionStartIndex = sections.map((rt) => {
    const start = runningIndex;
    runningIndex += (cardsByRoomType.get(rt.roomTypeId) ?? []).length;
    return start;
  });

  const [typeFilter, setTypeFilter] = useState<string>("all");
  const typeKey = (rt: CommunityRoomTypeSummary) => rt.roomTypeId ?? "sin-tipo";
  const shownSections = sections.filter((rt) => typeFilter === "all" || typeKey(rt) === typeFilter);

  return (
    <div className="min-w-0 space-y-3 md:space-y-5">
      {/* Resumen: agregados de la casa (sin datos individuales). Móvil: una sola franja; escritorio: tres métricas. */}
      <div className="rounded-field border-[1.5px] border-line bg-paper px-3 py-2.5 md:hidden">
        <p className="text-[15px] tabular-nums text-ink-soft">
          <b className="font-display text-lg text-forest-700">{summary.totalResidents}</b> {summary.totalResidents === 1 ? "residente" : "residentes"}
          {summary.totalAvailable > 0 && (
            <>
              , <b className="font-display text-lg text-forest-700">{summary.totalAvailable}</b> {summary.totalAvailable === 1 ? "cama libre" : "camas libres"}
            </>
          )}
          , <b className="font-display text-lg text-forest-700">{sections.length}</b> {sections.length === 1 ? "tipo" : "tipos"}
        </p>
        {summary.totalAvailable > 0 && (
          <>
            <div role="img" aria-label={`${summary.totalResidents} ocupadas de ${totalPlaces}`} className="mt-2 flex h-2 overflow-hidden rounded-full bg-cream-2">
              <i className="block h-full bg-forest" style={{ width: `${(summary.totalResidents / totalPlaces) * 100}%` }} />
              <i className="block h-full bg-line-2" style={{ width: `${(summary.totalAvailable / totalPlaces) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-ink-faint">Camas libres informadas por la residencia.</p>
          </>
        )}
      </div>
      {/* Escritorio: un panel en dos mitades. Izquierda, quiénes viven (cifras + frase de la residencia); derecha, habitaciones. */}
      <div className="grid overflow-hidden rounded-card border border-line bg-paper shadow-card max-md:hidden md:grid-cols-2">
        <div className="flex flex-col gap-4 p-5 lg:p-6">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
            <Icon name="groups" className="text-lg text-forest-700" />
            La comunidad
          </p>
          <PanelStats
            stats={[
              { value: String(summary.totalResidents), label: summary.totalResidents === 1 ? "residente" : "residentes" },
              ...(peopleStats?.countries != null
                ? [{ value: String(peopleStats.countries), label: peopleStats.countries === 1 ? "país de origen" : "países de origen" }]
                : []),
              ...(peopleStats?.ageRange
                ? [{
                    value:
                      peopleStats.ageRange.min === peopleStats.ageRange.max
                        ? String(peopleStats.ageRange.min)
                        : `${peopleStats.ageRange.min}–${peopleStats.ageRange.max}`,
                    label: "años de edad",
                  }]
                : []),
              ...(peopleStats?.careers != null
                ? [{ value: String(peopleStats.careers), label: peopleStats.careers === 1 ? "carrera" : "carreras" }]
                : []),
            ]}
          />
          {peopleStats?.countries != null && origins.length > 0 && (
            <div>
              <p className="text-[13px] text-ink-faint">De dónde son</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {origins.slice(0, MAX_ORIGINS).map((o) => (
                  <li key={o.name} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-[13px] text-ink-soft">
                    <span aria-hidden="true">{o.flag}</span>
                    {o.name}
                    <span className="tabular-nums text-ink-faint">{o.count}</span>
                  </li>
                ))}
                {origins.length > MAX_ORIGINS && (
                  <li className="inline-flex items-center rounded-full border border-line px-2.5 py-1 text-[13px] tabular-nums text-ink-faint">
                    +{origins.length - MAX_ORIGINS}
                  </li>
                )}
              </ul>
            </div>
          )}
          {statement && (
            <blockquote className="mt-auto rounded-field border-l-4 border-forest bg-forest-tint/45 px-4 py-3">
              <p className="text-sm italic leading-relaxed text-ink-soft">&ldquo;{statement}&rdquo;</p>
              <footer className="mt-1.5 text-xs font-bold text-forest-700">— La residencia</footer>
            </blockquote>
          )}
        </div>
        <div className="flex flex-col gap-4 border-l border-line p-5 lg:p-6">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
            <Icon name="bed" className="text-lg text-forest-700" />
            Habitaciones
          </p>
          <PanelStats
            stats={[
              ...(totalRooms > 0 ? [{ value: String(totalRooms), label: totalRooms === 1 ? "habitación" : "habitaciones" }] : []),
              ...(summary.totalAvailable > 0
                ? [{ value: String(summary.totalAvailable), label: summary.totalAvailable === 1 ? "cama libre" : "camas libres" }]
                : []),
              { value: String(typedSections.length), label: typedSections.length === 1 ? "tipo" : "tipos" },
            ]}
          />
          {summary.totalAvailable > 0 && (
            <div>
              <div role="img" aria-label={`${summary.totalResidents} ocupadas de ${totalPlaces}`} className="flex h-2 overflow-hidden rounded-full bg-cream-2">
                <i className="block h-full bg-forest" style={{ width: `${(summary.totalResidents / totalPlaces) * 100}%` }} />
                <i className="block h-full bg-line-2" style={{ width: `${(summary.totalAvailable / totalPlaces) * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs tabular-nums text-ink-faint">
                {summary.totalResidents} de {totalPlaces} lugares ocupados. Camas libres informadas por la residencia.
              </p>
            </div>
          )}
          {typedSections.length > 0 && (
            <ul className="divide-y divide-line border-t border-line">
              {typedSections.map((rt) => {
                const free = rt.availableCount ?? 0;
                const places = rt.occupiedCount + free;
                const name = rt.genderPolicyLabel ? `${rt.roomTypeName} ${rt.genderPolicyLabel}` : rt.roomTypeName;
                const rooms = rt.rooms.length;
                return (
                  <li key={typeKey(rt)} className="grid grid-cols-[minmax(0,1fr)_minmax(3rem,6rem)_9.5rem] items-center gap-4 py-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{name}</span>
                      {rooms > 0 && (
                        <span className="block text-xs tabular-nums text-ink-faint">
                          {rooms} {rooms === 1 ? "habitación" : "habitaciones"}
                        </span>
                      )}
                    </span>
                    <span
                      role="img"
                      aria-label={`${rt.occupiedCount} ocupadas de ${places}`}
                      className="flex h-1.5 overflow-hidden rounded-full bg-cream-2"
                    >
                      <i className="block h-full bg-forest" style={{ width: places > 0 ? `${(rt.occupiedCount / places) * 100}%` : "0%" }} />
                    </span>
                    <span className="whitespace-nowrap text-right text-[13px] tabular-nums text-ink-soft">
                      {rt.occupiedCount} {rt.occupiedCount === 1 ? "residente" : "residentes"}
                      {free > 0 && <span className="text-success-fg"> · {free} {free === 1 ? "libre" : "libres"}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {sections.length > 1 && (
        <FilterChips
          label="Filtrar por tipo de habitación"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: "all", label: "Todos", count: summary.totalResidents },
            ...sections.map((rt) => ({
              value: typeKey(rt),
              label: rt.genderPolicyLabel ? `${rt.roomTypeName} ${rt.genderPolicyLabel}` : rt.roomTypeName,
              count: rt.occupiedCount,
            })),
          ]}
        />
      )}

      {sections.length === 0 ? (
        <EmptyState icon="groups" title="Todavía no hay comunidad para mostrar" description="Cuando haya residentes con perfil visible, los vas a ver acá." />
      ) : (
        <div className="grid gap-4">
          {shownSections.map((rt) => {
            const i = sections.indexOf(rt);
            return (
              <RoomTypeSection
                key={typeKey(rt)}
                roomType={rt}
                cards={cardsByRoomType.get(rt.roomTypeId) ?? []}
                slug={slug}
                isGuest={isGuest}
                startIndex={sectionStartIndex[i]}
                allowSelection={allowSelection}
                defaultOpen={i === 0 || typeFilter !== "all" || sections.length <= 2}
              />
            );
          })}
        </div>
      )}

      {/* Footer CTA — ref: "Podés seleccionar un lugar disponible..." */}
      {allowSelection && summary.totalAvailable > 0 && (
        <div className="flex flex-col items-center justify-between gap-4 rounded-card border border-line bg-cream-2 p-4 max-md:flex-row max-md:flex-wrap max-md:gap-x-3 max-md:gap-y-2 max-md:rounded-field max-md:px-3 max-md:py-2.5 sm:flex-row">
          <p className="flex items-center gap-3 text-sm font-medium text-ink-soft max-md:flex-1 max-md:basis-40 max-md:text-[13px]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-tint text-forest-700 max-md:hidden">
              <Icon name="info" className="text-base" />
            </span>
            <span>
              <span className="max-md:hidden">Hay lugares informados como libres. </span>Toda solicitud está sujeta a confirmación de la residencia.
            </span>
          </p>
          <Link
            href={`/residencias/${slug}#tarifas`}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-forest px-6 py-2.5 text-center text-sm font-bold text-white shadow-card transition-colors hover:bg-forest-600 max-md:min-h-11 max-md:px-4"
          >
            Enviar solicitud
          </Link>
        </div>
      )}
    </div>
  );
}
