import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { BrandBullet } from "@/components/ui/BrandMark";
import { Inline } from "@/components/guides/Inline";
import type { GuideBlock, GuideSection } from "@/lib/guides/types";

function Blocks({ blocks, linkClass, textClass }: { blocks: GuideBlock[]; linkClass?: string; textClass: string }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "paragraph":
            if (b.text.startsWith("**Solución:**")) {
              return (
                <p key={i} className="mt-4 flex gap-3 rounded-field bg-forest-tint px-4 py-3 text-base leading-7 text-ink">
                  <Icon name="check_circle" className="mt-0.5 flex-none text-xl! text-forest-700" />
                  <span>
                    <Inline text={b.text} />
                  </span>
                </p>
              );
            }
            return (
              <p key={i} className={`mt-4 text-[17px] leading-8 first:mt-0 ${textClass}`}>
                <Inline text={b.text} linkClass={linkClass} />
              </p>
            );
          case "list": {
            // Lista donde todo ítem abre con **título**: se muestra como tarjetas (o pasos si es numerada).
            const parts = b.items.map((it) => /^\*\*(.+?)\*\*\s*(.*)$/.exec(it));
            if (parts.every(Boolean)) {
              const Tag = b.ordered ? "ol" : "ul";
              return (
                <Tag key={i} className={`mt-5 grid gap-3 ${b.ordered ? "" : "sm:grid-cols-2"}`}>
                  {parts.map((m, n) => (
                    <li key={n} className={`flex items-start gap-3 rounded-card border border-line bg-paper p-4 shadow-card ${b.ordered ? "" : "sm:last:odd:col-span-2"}`}>
                      {b.ordered ? (
                        <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-full bg-forest text-sm font-bold tabular-nums text-paper">
                          {n + 1}
                        </span>
                      ) : (
                        <BrandBullet size={22} className="mt-0.5" />
                      )}
                      <span className="min-w-0">
                        <strong className="block font-display text-lg font-bold leading-snug text-ink">{m![1].replace(/[.,:]$/, "")}</strong>
                        {m![2] && (
                          <span className="mt-1 block text-base leading-7 text-ink-soft">
                            <Inline text={m![2].charAt(0).toUpperCase() + m![2].slice(1)} />
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </Tag>
              );
            }
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={i} className={`mt-4 grid gap-2 text-[17px] leading-8 ${b.ordered ? "list-decimal pl-6" : "list-none"} ${textClass}`}>
                {b.items.map((it, n) =>
                  b.ordered ? (
                    <li key={n}>
                      <Inline text={it} linkClass={linkClass} />
                    </li>
                  ) : (
                    <li key={n} className="flex items-start gap-2.5">
                      <BrandBullet size={20} className="mt-[7px] opacity-70" />
                      <span>
                        <Inline text={it} linkClass={linkClass} />
                      </span>
                    </li>
                  ),
                )}
              </Tag>
            );
          }
          case "checklist":
            return (
              <ul key={i} className="mt-4 grid gap-2.5">
                {b.items.map((it, n) => (
                  <li key={n}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-field bg-paper px-4 py-3 shadow-sm has-[:checked]:bg-cream-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest">
                      <input type="checkbox" className="mt-1 size-5 flex-none accent-forest" />
                      <span className="text-[17px] leading-7 text-ink">
                        <Inline text={it} />
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            );
          case "quote":
            return (
              <blockquote key={i} className="mt-6 flex gap-3 rounded-card bg-butter p-5">
                <Icon name="lightbulb" className="flex-none text-2xl! text-butter-fg" />
                <p className="font-display text-xl font-bold leading-snug text-ink">
                  <Inline text={b.text} />
                </p>
              </blockquote>
            );
          case "read-more":
            return (
              <Link
                key={i}
                href={b.href}
                className="group mt-6 flex items-center gap-4 rounded-card border-[1.5px] border-forest/30 bg-forest-tint p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <span className="flex size-11 flex-none items-center justify-center rounded-full bg-forest text-paper">
                  <Icon name="menu_book" className="text-2xl!" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-forest-700">Leé también</span>
                  <span className="block font-bold leading-snug text-ink">{b.title}</span>
                  <span className="block text-sm leading-6 text-ink-soft">{b.note}</span>
                </span>
                <Icon name="arrow_forward" className="flex-none text-2xl! text-forest-700 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
              </Link>
            );
          case "table":
            return (
              <div key={i} className="mt-4 overflow-x-auto rounded-field border border-sage-200 bg-paper">
                <table className={`w-full border-collapse text-left text-[15px] leading-6 ${b.header.length > 2 ? "min-w-[34rem]" : ""}`}>
                  <thead>
                    <tr className="bg-forest-tint">
                      {b.header.map((h, n) => (
                        <th key={n} scope="col" className="px-4 py-3 font-bold text-ink">
                          <Inline text={h} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t border-sage-200">
                        {row.map((c, n) =>
                          n === 0 ? (
                            <th key={n} scope="row" className="px-4 py-3 align-top font-bold text-ink">
                              <Inline text={c} />
                            </th>
                          ) : (
                            <td key={n} className="px-4 py-3 align-top text-ink">
                              <Inline text={c} />
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "subheading":
            return (
              <h3 key={i} id={b.id} className="mt-6 scroll-mt-28 font-display text-xl font-bold text-ink">
                {b.text}
              </h3>
            );
          default:
            return null; // `embed`: reservado para herramientas futuras.
        }
      })}
    </>
  );
}

const CALLOUT: Record<string, { icon: string; box: string; icon_cls: string; text: string; link?: string }> = {
  checklist: { icon: "checklist", box: "border-forest/30 bg-forest-tint", icon_cls: "bg-forest text-white", text: "text-ink" },
  "next-step": { icon: "arrow_circle_right", box: "border-transparent surface-forest bg-forest-ink", icon_cls: "bg-white/15 text-white", text: "text-white/90", link: "text-white" },
  idea: { icon: "lightbulb", box: "border-butter-fg/20 bg-butter", icon_cls: "bg-butter-fg text-white", text: "text-ink" },
  family: { icon: "family_restroom", box: "border-orange-700/20 bg-orange-tint", icon_cls: "bg-orange-700 text-white", text: "text-ink" },
};

/** Cuerpo de la guía: H2 + bloques; los encabezados convencionales se muestran como recuadros. */
export function GuideBody({ sections }: { sections: GuideSection[] }) {
  return (
    <>
      {sections.map((s) => {
        const c = CALLOUT[s.variant];
        if (!c) {
          return (
            <section key={s.id} aria-labelledby={s.id} className="mt-10 first:mt-0">
              <h2 id={s.id} className="scroll-mt-28 font-display text-2xl font-bold leading-tight text-ink sm:text-[1.75rem]">
                {s.heading}
              </h2>
              <div className="mt-3">
                <Blocks blocks={s.blocks} textClass="text-ink-soft" />
              </div>
            </section>
          );
        }
        const dark = s.variant === "next-step";
        return (
          <section key={s.id} aria-labelledby={s.id} className={`mt-10 rounded-card border-[1.5px] p-5 sm:p-7 ${c.box}`}>
            <div className="flex items-center gap-3">
              <span className={`flex size-10 flex-none items-center justify-center rounded-xl ${c.icon_cls}`}>
                <Icon name={c.icon} className="text-2xl!" />
              </span>
              <h2 id={s.id} className={`scroll-mt-28 font-display text-xl font-bold leading-tight sm:text-2xl ${dark ? "text-white" : "text-ink"}`}>
                {s.heading}
              </h2>
            </div>
            <div className="mt-4">
              <Blocks blocks={s.blocks} textClass={c.text} linkClass={c.link} />
            </div>
          </section>
        );
      })}
    </>
  );
}
