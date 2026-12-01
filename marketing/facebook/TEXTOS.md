# Página de Facebook de EstuRed

Estado: propuesta, 2026-12-01. Falta el OK del dueño.

## Portada
- Archivo: `export/portada-facebook.png` (1640×924). Fuente: `portada.html`. Exportar: `node marketing/facebook/render.mjs`.
- Zona segura supuesta: franja central 1640×624 (escritorio) y la imagen entera (celular). Confirmar con la vista previa de Facebook al subirla.
- Escritorio (probado en la página real, 2026-12-01): muestra todo el ancho y recorta arriba y abajo. La foto de perfil queda debajo de la portada.
- Sin logo ni link: los muestra la página.

## Perfil
- **Nombre:** EstuRed
- **Categoría:** Producto/servicio (igual que Instagram)
- **Foto de perfil:** `../instagram/assets/logo/estured-avatar-ig-oscuro-grande-1080.png` (versión Bosque)
- **Sitio web:** estured.com
- **Instagram:** @estured.residencias
- **Botón de acción:** «Registrarte», con link a estured.com

## Presentación (campo corto, límite de 101 caracteres a confirmar)
82 caracteres. Es la frase del hero de la web:

```
Encontrá y reservá tu residencia en Buenos Aires, con la seguridad de elegir bien.
```

## Descripción larga (Información, «Acerca de»)

```
EstuRed reúne residencias estudiantiles de Buenos Aires que visitamos en persona antes de publicarlas.

Estudiantes: compará costos, reglas y condiciones antes de decidir. Enviar tu solicitud de reserva es gratis y está sujeta a confirmación de la residencia.

Familias: seguí cada paso desde donde estés. La decisión es de tu estudiante.

Residencias: recibí solicitudes completas en un solo lugar.

Cada paso queda registrado, con comprobante al confirmar.

Creá tu cuenta y sumate ya en estured.com
```

## Reglas aplicadas
- Portada y presentación usan la frase del hero de la web (`HomeHero.tsx`), con el mismo fondo forest.
- «Reservá» y «seguridad de elegir bien»: riesgos ya aceptados por el dueño (DR68 i, bio de Instagram).
- Sin «solicitar», «garantizada», «sin sorpresas», «comisión» ni fechas de preapertura.
