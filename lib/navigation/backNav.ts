/**
 * Reglas del «Volver» global (barra `BackBar`). Puras: sin `window`, para probarlas aparte.
 *
 * - Volver = Atrás del navegador cuando la página anterior es de EstuRed: así la página anterior conserva el scroll y los filtros.
 * - Sin página anterior propia (link externo, pestaña nueva, app instalada recién abierta): va a la sección madre (`fallbackFor`).
 * - Las raíces de cada área (inicio, buscador, paneles y secciones del menú lateral) no llevan «Volver»: se navega con el menú.
 */

/** Pantallas de acceso: volver a ellas no tiene sentido (redirigen o piden la contraseña otra vez). */
const AUTH_PREFIXES = ["/login", "/register", "/auth", "/admin-mfa", "/verify", "/forgot-password", "/reset-password"];

export function isAuthPath(path: string): boolean {
  const pathname = path.split(/[?#]/)[0];
  return AUTH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function segments(pathname: string): string[] {
  return pathname.split("/").filter(Boolean);
}

/** ¿La pantalla lleva la barra «Volver»? */
export function backBarVisible(pathname: string): boolean {
  const s = segments(pathname);
  if (s.length === 0) return false; // inicio
  if (s[0] === "search") return false; // los filtros ya usan el historial; «Volver» recorrería filtros
  // Paneles: el menú lateral lleva a cada sección; «Volver» aparece desde el segundo nivel (detalle, sub-pantallas).
  if (s[0] === "students" || s[0] === "admin") return s.length >= 3;
  if (s[0] === "residence") {
    if (s[1] === "dashboard" || s[1] === "settings") return s.length >= 3;
    return s.length >= 4; // /residence/[id]/<sección>/<detalle>
  }
  return true;
}

/** Destino de «Volver» sin página anterior propia. Siempre una pantalla que existe. */
export function fallbackFor(pathname: string): string {
  const s = segments(pathname);
  if (s[0] === "residencias") return s.length >= 3 ? `/residencias/${s[1]}` : "/search";
  if (s[0] === "students") return s.length >= 3 ? `/students/${s[1]}` : "/students/dashboard";
  if (s[0] === "admin") return s.length >= 3 ? `/admin/${s[1]}` : "/admin/dashboard";
  if (s[0] === "residence") return s.length >= 4 && s[1] !== "dashboard" && s[1] !== "settings" ? `/residence/${s[1]}/${s[2]}` : "/residence/dashboard";
  if (s[0] === "guias" && s.length >= 2) return "/guias";
  return "/";
}

/** Pila de páginas visitadas en la pestaña (sin `#`): actualiza la pila ante un cambio de página. */
export function nextStack(stack: string[], key: string, isTraversal: boolean): string[] {
  const last = stack[stack.length - 1];
  if (last === key) return stack; // recarga o mismo destino
  if (isTraversal && stack.length >= 2 && stack[stack.length - 2] === key) return stack.slice(0, -1);
  return [...stack, key].slice(-50);
}

/** ¿Hay una página anterior de EstuRed a la que volver con el historial? */
export function canGoBackIn(stack: string[], currentKey: string): boolean {
  if (stack.length < 2 || stack[stack.length - 1] !== currentKey) return false;
  return !isAuthPath(stack[stack.length - 2]);
}
