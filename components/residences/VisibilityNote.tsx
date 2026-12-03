/** DR80 (m): texto informativo del alta. No suma obligaciones; las condiciones viven en `/terms/residencias`. */
export function VisibilityNote() {
  return (
    <section aria-label="Cómo funciona tu visibilidad" className="rounded-field border-[1.5px] border-line p-4 text-sm text-ink-soft">
      <p className="font-bold text-ink">Cómo funciona tu visibilidad</p>
      <p className="mt-1">EstuRed te ayuda a gestionar tus solicitudes. Hoy no tiene costo para tu residencia.</p>
      <p className="mt-2">Estas tres cosas cuidan la visibilidad de tu ficha:</p>
      <ul className="mt-1 list-disc pl-5">
        <li>Respondé cada solicitud.</li>
        <li>Mantené al día tu ficha y tu disponibilidad.</li>
        <li>Registrá en EstuRed cada «Pago recibido».</li>
      </ul>
    </section>
  );
}
