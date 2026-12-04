import { ActionForm } from "@/app/admin/solicitudes-alta/ActionForm";
import { reviewCareerAction } from "@/app/admin/preapertura/actions";
import { cmd } from "@/components/admin/ui/tokens";
import type { PendingCareer } from "@/lib/preapertura/careers";

const button = "min-h-9 cursor-pointer rounded-full px-3 text-xs font-bold";

/** Carreras escritas a mano que esperan revisión (DR84). Mientras tanto el carrusel muestra «Otra». */
export function CareerReview({ pending, careers }: { pending: PendingCareer[]; careers: string[] }) {
  if (pending.length === 0) return null;
  return (
    <section aria-labelledby="careers-title" className="space-y-3 rounded-card p-4" style={{ border: `1.5px solid ${cmd.border}` }}>
      <h2 id="careers-title" className="text-sm font-bold" style={{ color: cmd.onSurface }}>Carreras para revisar ({pending.length})</h2>
      <p className="text-xs" style={{ color: cmd.outline }}>
        Corregí el nombre antes de aprobar. Si es una variante, elegí la carrera que ya está en la lista.
      </p>
      <datalist id="careers-list">
        {careers.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <ul className="space-y-3">
        {pending.map((item) => (
          <li key={item.key}>
            <ActionForm action={reviewCareerAction}>
              <input type="hidden" name="texto" value={item.text} />
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-xs" style={{ color: cmd.onSurfaceVariant }}>
                  <span className="block break-all">Escribió «{item.text}» · <span className="tabular-nums">{item.count}</span></span>
                  <input
                    name="nombre"
                    list="careers-list"
                    defaultValue={item.text}
                    maxLength={80}
                    autoComplete="off"
                    className="mt-1 min-h-9 w-64 max-w-full rounded-field px-2 text-sm"
                    style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}
                  />
                </label>
                <button type="submit" name="decision" value="aprobar" className={button} style={{ border: `1.5px solid ${cmd.primary}`, color: cmd.primary }}>Aprobar</button>
                <button type="submit" name="decision" value="descartar" className={button} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurfaceVariant }}>Dejar «Otra»</button>
              </div>
            </ActionForm>
          </li>
        ))}
      </ul>
    </section>
  );
}
