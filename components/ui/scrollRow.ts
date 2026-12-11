/**
 * Fila de botones del mismo tipo (chips, pestañas, filtros, selectores): en celular no se parte en renglones,
 * se desplaza de costado con fundido a la derecha; desde md vuelve a envolver. Cada ítem lleva `flex-none`
 * (y `whitespace-nowrap` si el texto puede partirse). Mismo patrón que `FilterChips` y el `SCROLL_ROW` del admin.
 * Trae su propio `gap-2`: no le sumes otro `gap-*` ni `flex-wrap`.
 */
export const SCROLL_ROW =
  "flex gap-2 overflow-x-auto overscroll-x-contain pb-0.5 max-md:pr-8 max-md:[mask-image:linear-gradient(90deg,#000_calc(100%-28px),transparent)] md:flex-wrap";
