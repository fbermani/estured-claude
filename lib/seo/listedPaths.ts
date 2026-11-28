import { isPreaperturaLocked } from "@/lib/preapertura/flag";

/** Con la preapertura cerrada, `/search` redirige al registro y `/for-students` repite la portada (next.config.ts). */
const HIDDEN_IN_PREAPERTURA = ["/search", "/for-students"];

/** ¿La ruta se ofrece a buscadores (sitemap y `llms.txt`)? Al apagar la preapertura vuelven solas. */
export function isListedPath(path: string): boolean {
  return !(isPreaperturaLocked() && HIDDEN_IN_PREAPERTURA.includes(path));
}
