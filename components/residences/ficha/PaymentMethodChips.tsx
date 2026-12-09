import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { paymentMethodLogoSrc } from "@/lib/payments/paymentMethodLogos";
import type { OfferedPaymentMethod } from "@/lib/residences/offeredPaymentMethods";

const GENERIC_ICON: Record<string, string> = {
  cash: "payments",
  transfer_ars: "account_balance",
  transfer_usd: "account_balance",
  other: "payments",
};

/**
 * Medios de pago que ofrece la residencia para la reserva, con logo y nombre. Recibe solo claves y nombres (DR65 (c)): nunca datos
 * de cuenta. Sin medios no dibuja nada.
 */
export function PaymentMethodChips({
  methods,
  title = "Medios de pago de la reserva",
}: {
  methods: readonly OfferedPaymentMethod[];
  title?: string;
}) {
  if (methods.length === 0) return null;
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="text-sm font-bold text-ink">{title}</p>
      <ul role="list" className="mt-3 flex list-none flex-wrap gap-2 p-0">
        {methods.map((m) => (
          <li key={m.key} className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-sm font-semibold text-ink">
            {paymentMethodLogoSrc(m.key) ? (
              <Image src={paymentMethodLogoSrc(m.key)!} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-[4px] object-contain" />
            ) : (
              <Icon name={GENERIC_ICON[m.key] ?? "account_balance_wallet"} className="shrink-0 text-[24px] text-forest" />
            )}
            <span className="min-w-0 break-words">{m.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
