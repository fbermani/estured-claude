# Meta Ads: prueba 1 (borrador, 2026-12-06)

Nada creado en Meta todavía. Pendiente: confirmar un conjunto o dos.

## Estructura

| Nivel | Valor |
|---|---|
| Campaña | `META_Registros_Preapertura_2026-12` · Clientes potenciales · en borrador |
| Conjunto | `Argentina` · 18+ · USD 10/día · evento `CompleteRegistration` · excluye registrados |
| Anuncios | A, B y C |
| Botón | «Registrarte» |
| Destino | `https://estured.com/preregistro?utm_source=meta&utm_medium=paid&utm_campaign=test1&utm_content=<anuncio>` |

El conjunto «Latinoamérica» queda para después. Con USD 10/día, dos conjuntos parten los datos.

## Anuncios del test

### A · Búsqueda (`a-filtros`)
- Pieza: `publicar/06-P4-filtros/reel.mp4`.
- Texto: ¿Cerca de tu facu y en tu barrio? Así vas a buscar residencia en Buenos Aires. Sumate gratis antes de la apertura.
- Título: Buscá residencia en Buenos Aires
- Descripción: Registro gratis

### B · Verificación (`b-verificacion`)
- Pieza: `publicar/07-P5-verificacion/01.png` a `05.png`.
- Texto: ¿Y si la residencia no es como en las fotos? En EstuRed cada una se visita en persona antes de publicarse.
- Título: Residencias visitadas en persona
- Descripción: Muy pronto

### C · Familias (`c-familias`)
- Pieza: `publicar/01-P1-familias/01.png` a `07.png`.
- Texto: ¿Se muda a estudiar a Buenos Aires? Acompañá la elección aunque estés lejos. Sumate gratis como familia.
- Título: Elegí residencia con más datos
- Descripción: Registro gratis

La última diapositiva de B y C dice «Link en la bio». Por eso queda fuera. Quedan visibles los números «5/6» y «7/8».

La portada de B también dice «Para familias». B y C apuntan a familias; A, a estudiantes.

Con un solo conjunto, Meta no reparte parejo. Puede concentrar el gasto en un anuncio.

La fecha de fin se fija al activar, 7 días después.

## Hipótesis

La métrica que decide es el costo por registro real en la base, por `utm_content`.

| Anuncio | Hipótesis |
|---|---|
| A | El video de búsqueda logra mayor porcentaje de clics que B y C. |
| B | La verificación (portada para familias) logra menor costo por registro que C. |
| C | Las familias completan el registro en mayor proporción por clic que A. |

## Banco de ganchos (para la ronda 2)

| Formato | Ángulo | Ganchos | Métrica |
|---|---|---|---|
| Video | Búsqueda | «¿Cerca de tu facu?» · «Filtrá por barrio y presupuesto.» · «Mirá la residencia antes de viajar.» | Clics en el enlace |
| Video | Verificación | «¿Son reales esas fotos?» · «Visitada en persona, antes de publicarse.» · «Antes de transferir, mirá quién responde.» | Costo por registro |
| Carrusel | Verificación | «¿Y si no es como en las fotos?» · «Qué controlamos en cada visita.» · «Una ficha con reglas y precios.» | Costo por registro |
| Carrusel | Familias | «¿Cómo elegir sin estar ahí?» · «Sabé qué incluye y qué se paga aparte.» · «Vos acompañás. La decisión es suya.» | Registros por clic |

Video de verificación disponible: `publicar/13-P5-reel-verificacion/reel.mp4`.

## Reglas de la prueba

- No tocar los anuncios los primeros 3 días.
- Día 4: pausar un anuncio si gastó USD 10 sin registros y otro sí los tiene.
- Día 7: repetir el de menor costo por registro, con ganchos nuevos.
- Sin registros en ningún anuncio: revisar el sitio y el pixel antes de gastar más.
- Límite de gasto de la cuenta: USD 80.
