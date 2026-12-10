# Meta Ads: prueba 1 (publicada, 2026-12-07)

Campaña, conjunto y anuncios publicados el 2026-12-07. Los 3 anuncios, en revisión de Meta.
Un solo conjunto: `Argentina`.

| Objeto | ID |
|---|---|
| Cuenta «EstuRed Ads» | 2979456012432831 |
| Campaña | 120252275304440345 |
| Conjunto | 120252275317450345 |
| `a-video` | 120252275330530345 |
| `b-verificacion` | 120252275330250345 |
| `c-familias` | 120252275330380345 |

## Estado

Fin del conjunto: 13/12/2026, 23:59 (Argentina).
Meta exigió verificar un teléfono en la cuenta antes de publicar anuncios.
Exclusión aplicada: audiencia `120252276950030345`, registro en el pixel, 180 días.
Sin mejoras automáticas de Meta ni sugerencias del Administrador.
Detalle en `docs/PLAN_SALIDA_PRODUCCION.md`, Etapa 2.

## Estructura

| Nivel | Valor |
|---|---|
| Campaña | `META_Registros_Preapertura_2026-12` · Clientes potenciales |
| Conjunto | `Argentina` · 18+ · USD 10/día · evento `CompleteRegistration` · excluye registrados |
| Anuncios | A, B y C |
| Botón | «Registrarte» |
| Destino | `https://estured.com/preregistro?utm_source=meta&utm_medium=paid&utm_campaign=test1&utm_content=<anuncio>` |

El conjunto «Latinoamérica» queda para después. Con USD 10/día, dos conjuntos parten los datos.

## Anuncios del test

Creativos nuevos en modo venta (2026-12-06). Guion y fuentes: `produccion/ADS/guion.md`.
Piezas archivadas en `publicar/19` a `21` (OK definitivo, 2026-12-06), con texto y destino en cada `texto.md`.

### A · Video para estudiantes (`a-video`)
- Pieza: `publicar/19-ADS-A-video/video.mp4` (9:16, 29,5 s, voz y música, -14 LUFS).
- Gancho: «Vamos a ver la residencia por vos».
- Texto: Estamos visitando residencias en Buenos Aires para que vos no tengas que ir. Creá tu cuenta gratis y enterate primero cuáles quedaron verificadas.
- Título: Residencias verificadas en persona
- Descripción: Registro gratis

### B · Verificación, para familias (`b-verificacion`)
- Pieza: `publicar/20-ADS-B-verificacion/01.png` a `06.png` (4:5).
- Texto: Antes de que se mude, vamos a ver la residencia por vos. Solo se publican las que pasan la visita en persona.
- Título: Residencias verificadas en persona
- Descripción: Registro gratis

### C · Comprobante, para familias (`c-familias`)
- Pieza: `publicar/21-ADS-C-comprobante/01.png` a `08.png` (4:5).
- Texto: ¿Vas a pagar una residencia que nunca viste? La visitamos en persona, y cada reserva confirmada tiene su comprobante con código y QR.
- Título: Tu reserva, con comprobante
- Descripción: Registro gratis

Opcional, para dueños: sumar al texto «¿Tenés una residencia? estured.com/fundadoras». `/preregistro` no enlaza a Fundadoras.

Los carruseles ya no dicen «Link en la bio»: entran todas las placas, con numeración 1/6…6/6 y 1/8…8/8.
En Meta: orden fijo de tarjetas y sin tarjeta final. Los feeds de Facebook e Instagram muestran 4:5 sin recorte.

B y C apuntan a familias; A, a estudiantes.

Con un solo conjunto, Meta no reparte parejo. Puede concentrar el gasto en un anuncio.

El conjunto termina el 13/12/2026.

## Hipótesis

La métrica que decide es el costo por registro real en la base, por `utm_content`.

| Anuncio | Hipótesis |
|---|---|
| A | El video logra mayor CTR de enlace que B y C en el mismo conjunto. |
| C | Entre familias, el comprobante logra menor costo por registro que la verificación (B). |

## Banco de ganchos (para la ronda 2)

| Formato | Ángulo | Ganchos | Métrica |
|---|---|---|---|
| Video | Vamos por vos | «¿Vas a pagar una residencia que nunca viste?» · «Elegí tu residencia antes de viajar.» | Clics en el enlace |
| Video | Búsqueda | «¿Cerca de tu facu?» · «Filtrá por barrio y presupuesto.» · «Mirá la residencia antes de viajar.» | Clics en el enlace |
| Video | Verificación | «¿Son reales esas fotos?» · «Visitada en persona, antes de publicarse.» · «Antes de transferir, mirá quién responde.» | Costo por registro |
| Carrusel | Verificación | «Fotos lindas hay muchas. Nosotros vamos a verla.» · «¿Está como en las fotos? Fuimos a comprobarlo.» · «¿Y si no es como en las fotos?» · «Qué controlamos en cada visita.» · «Una ficha con reglas y precios.» | Costo por registro |
| Carrusel | Familias | «Se muda a estudiar a Buenos Aires. Vos acompañás desde casa.» · «Su residencia en Buenos Aires, elegida con datos» · «¿Cómo elegir sin estar ahí?» · «Sabé qué incluye y qué se paga aparte.» · «Vos acompañás. La decisión es suya.» | Registros por clic |

Video de verificación disponible: `publicar/13-P5-reel-verificacion/reel.mp4`.

## Reglas de la prueba

- No tocar los anuncios los primeros 3 días.
- Día 4: pausar un anuncio si gastó USD 10 sin registros y otro sí los tiene.
- Día 7: repetir el de menor costo por registro, con ganchos nuevos.
- Sin registros en ningún anuncio: revisar el sitio y el pixel antes de gastar más.
- Límite de gasto de la cuenta: USD 80.

## Resultado del día 4 (2026-12-10, parcial)

| Anuncio | Gasto USD | Clics en el enlace | Registros en la base | Registros según Meta |
|---|---|---|---|---|
| A | 29,47 | 234 | 37 (21 estudiantes, 16 familiares) | 15 |
| B | 0,01 | 0 | 0 | 0 |
| C | 0,14 | 2 | 0 | 0 |

- Costo por registro real de A: USD 0,80.
- B y C casi no se mostraron: las dos hipótesis quedan sin probar.
- La regla del día 4 no se activa: ninguno de B o C gastó USD 10.
- El pixel carga solo con cookies aceptadas. Meta ve menos registros que la base.
- Estudiantes de A con perfil completo: 13 de 21. Invitaciones familiares aceptadas: 3 de 16.
