import { MARK_PARTS, MARK_PATHS } from "@/lib/brand/markPath";

/**
 * Trazos del logo de EstuRed, una sola vez por documento (root layout). `EsturedSeal` y `SealIntro` los referencian con `<use>`:
 * antes cada sello y cada pieza repetía los paths completos (5 KB) en el HTML y otra vez en el payload de React.
 * Ids: `estured-mark` (logo entero), `estured-mark-house|bed|r` (piezas de la apertura). El color sale de `currentColor` del `<use>`.
 */
export function MarkSprite() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute size-0 overflow-hidden">
      <defs>
        <g id="estured-mark">
          {MARK_PATHS.map((p) => (
            <path key={p.fill} d={p.d} fillRule="evenodd" />
          ))}
        </g>
        <path id="estured-mark-house" d={MARK_PARTS.house} fillRule="evenodd" />
        <path id="estured-mark-bed" d={MARK_PARTS.bed} fillRule="evenodd" />
        <path id="estured-mark-r" d={MARK_PARTS.r} fillRule="evenodd" />
      </defs>
    </svg>
  );
}
