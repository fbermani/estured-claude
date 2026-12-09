import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { paymentMethodLogoSrc } from "@/lib/payments/paymentMethodLogos";
import { isPaymentMethodKey, paymentMethodLabel } from "@/lib/payments/paymentMethods";

const ALTERNATIVE_KEY = "alternative";


/**
 * Medios de pago que ofrece la residencia (solo el nombre del medio, nunca datos de cuenta, DR65 (c)) y, si el estudiante ya
 * eligió uno al solicitar, se marca. El pago se hace directamente a la residencia: acá no se paga nada.
 */
export function PaymentMethodsCard({ methodKeys, preferred }: { methodKeys: string[]; preferred: string | null }) {
  const keys = methodKeys.filter(isPaymentMethodKey);
  if (keys.length === 0) return null;
  return (
    <Card className="p-6">
      <h2 className="text-base font-bold text-ink">Medios de pago de la residencia</h2>
      <p className="mt-1 text-xs text-ink-faint">Se paga directamente a la residencia, cuando ella lo habilite.</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {keys.map((key) => {
          const chosen = preferred === key;
          const src = paymentMethodLogoSrc(key);
          return (
            <li
              key={key}
              className={`flex min-h-11 items-center gap-2 rounded-field border px-3 py-2 text-sm ${chosen ? "border-forest bg-mint font-bold text-forest-700" : "border-line text-ink"}`}
            >
              {src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" width={24} height={24} className="size-6 shrink-0 object-contain" />
              )}
              <span>{paymentMethodLabel(key)}</span>
              {chosen && (
                <span className="flex items-center gap-1 text-xs font-bold">
                  <Icon name="check" className="text-base" /> Tu elección
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {preferred === ALTERNATIVE_KEY && <p className="mt-3 text-xs text-ink-soft">Pediste coordinar otro medio con la residencia.</p>}
    </Card>
  );
}
