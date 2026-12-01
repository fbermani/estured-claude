# Brand kit de EstuRed

Versión 1, 2026-12-01. **En validación:** el dueño todavía no lo aprobó. Fuente única de marca para la web, los mails, las redes y las presentaciones.

Lo marcado **(propuesto)** es nuevo de esta versión. El resto ya rige en la app o en decisiones del dueño.

- Valores: tokens de `app/globals.css`. Si este documento y `globals.css` difieren, manda `globals.css`.
- Instagram aplica este kit en `instagram/BRAND_KIT.md` (lienzos, plantillas, movimiento y sonido).
- Copy de la app: `design-proposals/voz-y-tono/GUIA_DE_VOZ.md`. Reglas de producto: `docs/00_DECISION_LOG.md`.
- Colores del logo decididos el 2026-12-01 (§2.6).

---

## 1. Posicionamiento y voz

### 1.1 Propuesta de valor
**«Elegí tu residencia en Buenos Aires con todo a la vista.»** (lema votado por el dueño).

Versión larga: EstuRed reúne residencias estudiantiles de Buenos Aires visitadas en persona. Registra cada paso de tu solicitud de reserva.

| Público | Qué le resolvemos |
|---|---|
| Estudiantes | Comparar residencias verificadas a distancia y enviar su solicitud de reserva gratis |
| Familias | Seguir cada paso sin decidir por su estudiante |
| Residencias | Recibir solicitudes completas en un solo lugar, con previsibilidad |

Qué es EstuRed: una plataforma intermediaria. Verifica residencias, registra el proceso, emite el comprobante y da Soporte. No aloja, no asegura lugar y no fija precios.

### 1.2 Pilares de comunicación
Cada mensaje se apoya en un pilar. Cada pilar tiene una prueba que se puede mostrar.

| Pilar | Mensaje | Prueba visible | Pilar de contenido de Instagram |
|---|---|---|---|
| Visitadas en persona | Publicamos residencias que visitamos antes | Sello «Residencia Verificada», fecha de visita | 4. Cómo funciona EstuRed |
| Todo a la vista | Ves costos, reglas y condiciones antes de decidir | Ficha, tabla de tarifas, seis tarjetas de condiciones | 1. Mudarse con todo claro |
| Proceso registrado | Cada paso queda escrito, con comprobante verificable | Seguimiento, Comprobante de Reserva Confirmada | 4. Cómo funciona EstuRed |
| Acompañar sin decidir | La familia sigue cada paso. La decisión es de quien estudia | Familiar vinculado, propuestas | 2. Llegar a Buenos Aires · 3. Convivencia |
| Previsibilidad | La residencia sabe quién llega, quién renueva y quién se va | Lista de espera, «Quiero cambiar», renovaciones | 5. Hacer las cosas mejor |

### 1.3 Personalidad
- **Cercana:** voseo, de adulto a adulto, sin paternalismo.
- **Clara:** frases cortas, hechos antes que adjetivos.
- **Seria:** sin promesas que un día malo desmienta.

Prueba rápida: si la frase sigue siendo verdad un día malo, está bien escrita.

### 1.4 Qué sí y qué no decir

| Decimos | No decimos |
|---|---|
| Enviar tu solicitud de reserva | El verbo «solicitar» (DR68 b) |
| Solicitud sujeta a confirmación (ficha, formulario, mails, legales) | Reserva garantizada, lugar asegurado, inmediata |
| Visitada en persona · Residencia Verificada | 100% segura, garantía de calidad |
| EstuRed verifica a las residencias | Estudiantes o perfiles verificados |
| Soporte | Mediación |
| Fee EstuRed (5%) | Comisión |
| Residencias fundadoras | Pioneras, beta, MVP |
| Con los costos claros antes de decidir | Sin sorpresas |
| Acompañar, seguir, proponer | Controlar, supervisar, tu hijo/a |
| Creá tu cuenta y sumate ya (piezas fijas) | Fechas o estados de preapertura en piezas que no se editan |
| Sumate gratis | Reservá ya (excepción registrada: la bio de Instagram) |

Fuera siempre: lunfardo (posta, copado, re), dramatismo (a ciegas, salto de fe, pesadilla), barras de género, mayúsculas sostenidas, signos de exclamación en titulares. «Cada estudiante decide qué mostrar» va solo en legales.

| Público | Tono | Verbos |
|---|---|---|
| Familias | Calma, empatía, pasos concretos | acompañar, revisar, conversar, seguir |
| Estudiantes | Corto, activo, visual | filtrar, mirar, elegir, sumarte |
| Residencias | Profesional, de igual a igual, centrado en tiempo | publicar, ordenar, avisar, compartir |

### 1.5 Tres mensajes listos
1. **Marca:** «Elegí tu residencia en Buenos Aires con todo a la vista.»
2. **Confianza:** «Visitadas en persona. Todo tu proceso registrado.»
3. **Residencias:** «Menos mensajes, más residencia.»

Apoyo para familias: «Vos acompañás. La decisión es de tu estudiante.»

---

## 2. Logotipo

### 2.1 Concepto
El símbolo es una casa de trazo abierto con una **R** y una **cama** adentro.

- **Casa:** el hogar que se elige al mudarse. El techo es un pico; la pared derecha no llega al piso y el piso se corta a mitad.
- **R:** de Red y de Residencia. Es un trazo aparte, sin asta vertical: arranca adentro, dibuja la panza y su pierna sale por la abertura de abajo a la derecha. La casa queda abierta: la red sale de la casa.
- **Cama:** el estudiante ya instalado. Es el único bloque de relleno y el único color secundario.
- **Trazo:** grueso, con extremos redondeados. Transmite calma y orden.

Estado: definitivo desde el 2026-11-11 (`components/ui/BrandMark.tsx`). Este kit no lo rediseña.

### 2.2 Variantes

| Variante | Uso | Archivo |
|---|---|---|
| Principal horizontal | Header de la web, firma de mails, portadas de presentación | Hoy solo en código: `BrandMark variant="horizontal"` |
| Símbolo solo | Barra lateral, sellos, marca de agua, firma E1 de Instagram | `instagram/assets/logo/estured-marca-sola-{tinta,crema,sobre-naranja}.svg` |
| Ícono de app y favicon | Pestaña del navegador, PWA, apple-touch | `instagram/assets/logo/estured-icon-{forest,claro,oscuro}.svg`, `public/icon-*.png` |
| Avatar de redes | Foto de perfil circular | `instagram/assets/logo/estured-avatar-ig-{claro,oscuro}.svg` |

Wordmark: «EstuRed» en Bricolage Grotesque 700, interletrado ajustado (`tracking-tight`). «Estu» en tinta y «Red» en forest. Sobre fondo oscuro: «Estu» en papel y «Red» en dorado (dueño, 2026-12-01). Alto de letra: 68% del lado del símbolo.

Falta: archivo del logo horizontal en SVG y PNG para usar fuera de la web.

### 2.3 Espacio libre (propuesto)
- **Unidad x:** el grosor del trazo de la casa.
- Dejá **4x** libres alrededor del símbolo y del logo horizontal.
- En el ícono de app, la marca ocupa cerca del 66% del tile. En el ícono enmascarable, el 80% central es zona segura.

### 2.4 Tamaños mínimos (propuesto)

| Variante | Mínimo |
|---|---|
| Favicon (tile) | 16 px |
| Símbolo solo | 20 px de alto |
| Logo horizontal | 96 px de ancho |
| Firma en piezas de 1080 px | 64 px de alto |

### 2.5 Usos prohibidos (propuesto)
1. Cambiar las proporciones, estirar o comprimir.
2. Sacar la R de la casa, cerrar la abertura o mover la cama.
3. Rellenar la casa o cambiar el grosor del trazo.
4. Darle asta vertical a la R. Agregar sombras, contornos, brillos, degradados o 3D.
5. Ponerlo sobre una foto sin una placa de color detrás.
6. Usar el símbolo tinta sobre forest oscuro o el crema sobre crema.
7. Escribir «EstuRED», «Estured» o «Estu Red».
8. Girarlo o usarlo como patrón repetido de fondo.
9. Cambiar la tipografía del wordmark.
10. Sumar frases o íconos pegados al logo dentro del espacio libre.

### 2.6 Colores del logo (decidido por el dueño, 2026-12-01)
El logo se reteñió a la paleta de la app. El dibujo no cambió. Antes usaba seis colores propios (gris azulado y beige) y la cama medía 2,43:1.

| Versión | Fondo | Trazo | Cama | Dónde va |
|---|---|---|---|---|
| Forest | Forest `#1f7d5c` | Papel `#fffdf8` (4,98:1) | Manteca `#fbeec3` (4,37:1) | Favicon, ícono de la app (PWA, apple-touch), sellos grandes |
| Crema | Crema `#fbf6ec` | Tinta `#1d2722` | Forest `#1f7d5c` (4,70:1) | Logo principal de la web, mails, piezas claras |
| Bosque | Forest oscuro `#0c3a2c` | Crema `#fbf6ec` | Dorado `#e9b84b` (6,89:1) | Avatar de Instagram, footer, piezas de residencias |
| Sobre naranja | Naranja `#c0521d` | Papel `#fffdf8` | Manteca `#fbeec3` (4,06:1) | Firma de piezas para estudiantes |

- Wordmark: «Red» toma el color de la cama. Forest sobre claro, dorado sobre oscuro, manteca sobre naranja.
- Fuente de los archivos: `instagram/assets/logo/`. Copias de la web: `public/brand/`, `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`, `public/icon-*.png`.
- Commit `e68d23c` en `staging`.

---

## 3. Paleta

### 3.1 Colores de marca

| Rol | Nombre (token) | Hex | RGB | Uso |
|---|---|---|---|---|
| **Principal** | Forest (`forest`) | `#1f7d5c` | 31, 125, 92 | Marca, botones de acción, enlaces, tildes |
| Principal oscuro | Forest oscuro (`forest-ink`) | `#0c3a2c` | 12, 58, 44 | Fondos oscuros con textura, footer, cierres |
| **Acento** | Naranja (`orange`) | `#c0521d` | 192, 82, 29 | Gancho, palabra destacada, urgencia, cierre en redes |
| Acento texto | Naranja oscuro (`orange-700`) | `#9a4118` | 154, 65, 24 | Texto naranja chico sobre claro |
| Acento sobre oscuro | Naranja claro (`orange-light`) | `#ef8551` | 239, 133, 81 | Solo sobre forest oscuro |
| Puntual | Dorado (`gold`) | `#e9b84b` | 233, 184, 75 | Sellos y detalles sobre forest oscuro. Nunca base |

### 3.2 Neutros cálidos
Sin blanco ni negro puros: el papel y la tinta tienen un tinte cálido verde.

| Nombre (token) | Hex | RGB | Uso |
|---|---|---|---|
| Crema (`cream`) | `#fbf6ec` | 251, 246, 236 | Fondo base de página y de piezas |
| Crema 2 (`cream-2`) | `#f4ecdc` | 244, 236, 220 | Fondo secundario, hover de filas |
| Papel (`paper`) | `#fffdf8` | 255, 253, 248 | Tarjetas, modales, texto sobre color |
| Línea (`line`) | `#e8e0d2` | 232, 224, 210 | Bordes y divisores |
| Tinta (`ink`) | `#1d2722` | 29, 39, 34 | Texto principal |
| Tinta suave (`ink-soft`) | `#44524b` | 68, 82, 75 | Texto de cuerpo secundario |
| Gris texto (`muted`) | `#5f6c65` | 95, 108, 101 | Notas, rótulos, metadatos |

### 3.3 Apoyo
Pasteles de categoría: menta `#d7efe2`, durazno `#fde1d2`, manteca `#fbeec3`, cielo `#d9ebf5`, lila `#e7e2f8`. Solo como fondo de etiqueta o color semántico. Nunca de decoración ni de base.

Semánticos: éxito, aviso, error e información salen de `globals.css` (`success-*`, `warning-*`, `danger-*`, `info-*`).

### 3.4 Proporción
60% fondo (crema o forest oscuro), 30% texto y capturas, 10% acento. Una sola acción primaria por pantalla o pieza.

### 3.5 Contraste medido (WCAG)

| Combinación | Ratio | Permitido para |
|---|---|---|
| Tinta sobre papel | 15,13 | Todo |
| Tinta sobre crema | 14,28 | Todo |
| Papel sobre forest oscuro | 12,47 | Todo |
| Crema sobre forest oscuro | 11,76 | Todo |
| Forest 700 sobre crema | 9,11 | Todo |
| Tinta sobre dorado | 8,36 | Todo |
| Tinta suave sobre crema | 7,63 | Todo |
| Dorado sobre forest oscuro | 6,89 | Todo |
| Naranja oscuro sobre crema | 6,20 | Todo |
| Gris texto sobre crema | 5,10 | Todo |
| Papel sobre forest | 4,98 | Todo |
| Naranja claro sobre forest oscuro | 4,91 | Todo |
| Forest sobre crema | 4,70 | Todo |
| Papel sobre naranja | 4,63 | Todo |
| Naranja sobre crema | 4,37 | Solo texto grande (24 px en web, 48 px en piezas de 1080 px) |
| Forest sobre forest oscuro | 2,50 | Prohibido para texto |
| Dorado sobre forest o naranja | menos de 3 | Prohibido |

### 3.6 Fondos
- Ningún fondo de color va plano (dueño, 2026-11-27). El forest oscuro lleva la textura `surface-forest` (`app/surfaces.css`): grano, curvas finas, luz verde arriba y luz cálida abajo.
- **(propuesto)** En fondos claros, textura suave o relieve de tarjetas. Sin degradados de lavado entre dos tintes.
- Sombras cálidas: tinta al 5–16%. Nunca negras.

---

## 4. Tipografía

Las dos fuentes son libres (Google Fonts) y ya están cargadas en `app/layout.tsx`.

| Rol | Fuente | Por qué |
|---|---|---|
| Títulos y emoción | **Bricolage Grotesque** | Grotesca con carácter y ejes ópticos. Se ve joven sin perder seriedad |
| Cuerpo, lectura y acción | **Hanken Grotesk** | Neutra, legible en tamaños chicos, buenos números tabulares |

### 4.1 Web (1 rem = 16 px, valores de referencia tomados del código)

| Nivel | Fuente y peso | Celular | Escritorio | Interlineado |
|---|---|---|---|---|
| H1 de hero (`PageHero`) | Bricolage 700 | 28 px | 36 px | 1,08 |
| H2 de sección | Bricolage 700 | 24 px | 36–48 px | 1,15 |
| H3 de tarjeta | Bricolage 700 | 18 px | 20 px | 1,25 |
| Cuerpo | Hanken 400 | 16 px | 16–18 px | 1,5 |
| Botón y rótulo | Hanken 600 | 14–16 px | 16 px | 1,2 |
| Metadato | Hanken 400 | 12–14 px | 14 px | 1,4 |

Reglas web: cuerpo de 16 px o más, nada por debajo de 12 px, tres pesos (400, 600 y 700). Números que se comparan con `tabular-nums`.

### 4.2 Piezas de redes (lienzo de 1080 px)

| Nivel | Fuente y peso | Tamaño | Interlineado | Límite |
|---|---|---|---|---|
| Gancho de portada | Bricolage 800 | 104–128 px | 1,02 | 10 palabras |
| Titular | Bricolage 800 | 72–88 px | 1,08 | 8 palabras |
| Texto cinético | Bricolage 800 | 88–120 px | 1,05 | 5 palabras por golpe |
| Apoyo | Hanken 500 | 40–46 px | 1,35 | 25 palabras |
| Botón, rótulo y número | Hanken 700 | 34 px | 1,2 | 6 palabras |

En redes se permite 800 porque la pieza se lee en miniatura. Nunca menos de 34 px.

### 4.3 Reglas comunes
- Alineá a la izquierda. Centrado solo en la frase clave de un reel.
- Sin mayúsculas sostenidas ni espaciado entre letras en etiquetas públicas.
- Una sola palabra destacada por titular, en naranja o con resaltador.
- Sin sombras en el texto.
- Comillas angulares « » y puntos suspensivos con `…`.

---

## 5. Dirección visual

### 5.1 Jerarquía de material
1. **Capturas reales de la app**, con datos de ejemplo de residencias `-demo`. Son la prueba de que existe.
2. **Tipografía grande** con una idea por pieza.
3. **Fotos de ambientes** para dar calidez.
4. Sin personajes animados ni ilustraciones de personas (dueño, 2026-11-25).

### 5.2 Fotografía
- **Qué:** ambientes de residencia. Literas, escritorio simple, mesas compartidas, sala de lectura.
- **Qué no:** living de catálogo, comedores de revista, escenas actuadas con gente posando.
- **Origen:** stock con licencia comercial libre o imágenes de IA. Créditos en `marketing/CREDITOS_FOTOS.md`.
- No descargues stock ni generes imágenes nuevas sin el OK del dueño. Mostrá candidatas numeradas antes.
- **Nunca:** fotos de residencias reales, fachadas reconocibles de Buenos Aires ni logos de terceros.
- **Luz:** natural de día, cálida, sombras suaves. Sin flash ni luz azul de oficina.
- **Encuadre:** a la altura de los ojos o en tres cuartos. Horizonte recto. Sin gran angular que deforme.
- **Color:** tonos cálidos y madera clara. Si la foto se enfría, pasala por un filtro crema leve.
- Personas solo lejanas, de espaldas o fuera de foco.

### 5.3 Íconos
- **Material Symbols Outlined**, los mismos de la app.
- Ajustes: relleno 0, peso 400, grado 0, tamaño óptico 24.
- Color: tinta o forest sobre claro. Papel o dorado sobre oscuro.
- Un ícono por idea. Sin emojis dentro de las piezas.
- Al nombrar Instagram, usá su ícono (`components/ui/InstagramIcon.tsx`).

### 5.4 Recursos gráficos
- **Derivados del logo** (`BrandMark.tsx`): viñeta, glifo y divisor. Usalos como toque puntual, no como patrón.
- **Textura oscura:** `surface-forest` para fondos de residencias, cierres y footer.
- **Resaltador:** bloque de color detrás de una palabra.
- **Lupa:** recorte ampliado de una captura, borde naranja.
- **Marcos:** celular genérico sin marca y ventana de escritorio (E4 de Instagram; ver la nota sobre los tres puntos).
- **Radios:** dos en la web (`rounded-card` 22 px y `rounded-field` 12 px). Píldora solo en botones, chips y avatares.
- **Movimiento:** solo posición, escala y opacidad. Curva `cubic-bezier(0.16, 1, 0.3, 1)` para entradas.

---

## 6. Aplicaciones

### 6.1 Redes sociales
- Detalle completo en `instagram/BRAND_KIT.md`.
- Color por público: crema para familias, naranja para estudiantes, forest oscuro con textura para residencias.
- Portada: etiqueta de público, gancho de 10 palabras como máximo, captura cortada abajo.
- Cierre fijo: «Creá tu cuenta y sumate ya» y «Link en la bio».
- Avatar: versión Bosque, símbolo crema con cama dorada sobre forest oscuro.

### 6.2 Web y landing
- **Hero:** H1 con el lema, una frase de apoyo y un botón forest. Captura de la app a la derecha o abajo en celular.
- **Secciones:** fondo crema, tarjetas papel, una idea por bloque. Unas 80 palabras por pantalla como techo.
- **Bloque de residencias:** fondo forest oscuro con textura, texto papel, acento dorado.
- **Prueba:** sello «Residencia Verificada» y la línea de proceso de cinco pasos (`public/landing/proceso-*`).
- **Footer:** forest oscuro con textura, logo en versión oscura.

### 6.3 Mails
- Plantilla aprobada (2026-11-27): `lib/email/layout.ts`. No se rediseña desde este kit.
- Símbolo y nombre arriba, imagen de cabecera, un botón por mail.
- Solo beneficios reales. Bloque de Instagram con su ícono en todos los mails.

### 6.4 Presentaciones (residencias fundadoras e inversores) (propuesto)
- Formato 16:9. Portada en forest oscuro con textura, logo oscuro y el lema.
- Diapositivas interiores en crema. Una idea, un dato o una captura por diapositiva.
- Titulares en Bricolage 700, cuerpo en Hanken 400.
- Cierre con una sola acción: «Sumar mi residencia».

### 6.5 Impresos de la visita en persona (propuesto)
- Tarjeta personal 85×55 mm: frente forest oscuro con el símbolo, dorso crema con contacto.
- Folleto A5 para la residencia visitada: qué es EstuRed y los próximos pasos.
- **Packaging:** no aplica. EstuRed es un servicio digital.
- **No recomiendo** una placa física de «Residencia Verificada». La verificación vence y una placa no se actualiza.

---

## 7. Prompts para generar imágenes

Usalos en Canva u otro generador con licencia comercial. Revisá cada resultado contra §2.5 y §5.2.

Los dos prompts usan los colores anteriores del logo. Con los colores vigentes (§2.6) cambiá: trazo `#1d2722`, fondo `#fbf6ec`, cama `#1f7d5c` (versión oscura: fondo `#0c3a2c`, trazo `#fbf6ec`, cama `#e9b84b`).

No generes imágenes nuevas sin el OK del dueño.

### 7.1 Logo principal (reproducción fiel, no rediseño)

```
Flat vector logo, centered on a warm light beige background (#F0EAE3). A thick charcoal line (#1A1F26) with fully rounded caps and joins draws an open house outline: a pitched roof with a soft peak, a left wall that runs down and turns right into a floor line that stops halfway, and a right wall that stops well above the floor, leaving the bottom right corner open. Inside the house, a separate stroke of the same weight forms a capital letter "R" with NO vertical stem: it starts with a rounded cap at mid-height, runs right, curves down into a round bowl, and finishes in a straight diagonal leg that exits through the open bottom right corner of the house. On the left, inside the house, a small simple bed drawn as two solid rounded rectangles: a small pillow on top and a longer mattress below, filled in warm taupe (#A89484). Same stroke weight everywhere, about 5% of the logo width. Generous empty space around the mark. To the right of the symbol, the wordmark "EstuRed" in a bold modern grotesque typeface similar to Bricolage Grotesque, tight letter spacing, "Estu" in #1d2722 and "Red" in #5f6c65. Exact spelling "EstuRed", capital E and capital R only. No gradients, no shadows, no 3D, no extra icons, no tagline, no texture. Clean, calm, trustworthy, editorial.
```

Nota: el dibujo final sale siempre de los SVG de `assets/logo/`. El prompt sirve para mockups y referencias, no para reemplazar el archivo.

### 7.2 Mockup de identidad (pieza de Instagram en un celular)

```
Photorealistic brand identity mockup, soft natural daylight, warm and calm mood. A modern smartphone with a thin dark frame, no visible brand, lying at a slight angle on a light oak desk next to an open notebook, a pencil and a ceramic mug. On the phone screen, an Instagram carousel cover in portrait 4:5: warm cream background (#fbf6ec), a small rounded pill label at the top left reading "Para familias" in dark green, a large bold headline in a modern grotesque typeface reading "Elegí tu residencia en Buenos Aires con todo a la vista" in dark ink (#1d2722) with the word "vista" highlighted in burnt orange (#c0521d), and the bottom third showing a cropped screenshot of a clean web app card with a green checkmark badge. Small open-house logo with an R inside at the top left of the screen. Beside the phone, a printed business card with a deep forest green (#0c3a2c) textured front showing the same house logo in light beige (#F0EAE3) with a taupe bed (#A89484), and a cream back. Shallow depth of field, top-down three-quarter view, muted warm palette of cream, forest green, burnt orange and ink. No people, no real buildings, no other logos, no English text on the screen, no exclamation marks, no extra words.
```

Revisá en el resultado: tildes, «EstuRed» bien escrito y que no aparezcan palabras inventadas. Corregí el texto en pantalla a mano si el generador lo deforma.

---

## 8. Historial
- 2026-12-01: versión 1. Reúne `instagram/BRAND_KIT.md` §1–3 y §5, la guía de voz y los tokens. Supera `design-proposals/identidad-marca-2026-10-30/SPEC.md`.
