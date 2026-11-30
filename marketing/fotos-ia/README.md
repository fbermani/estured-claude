# Fotos generadas con IA para residencias de ejemplo

Fecha: 2026-11-29 y 30. El 30 el dueño cortó la generación: las fotos guardadas alcanzan.

## Reglas de uso

- Solo en residencias ficticias (`slug` termina en `-demo`) y en el hero de `/for-students`, como imagen de ejemplo.
- Nunca presentarlas como fotos reales o verificadas.
- Las fotos pueden repetirse entre demos (decisión del dueño, 2026-11-30).
- `canva/`: cargables en las demos. Antes de publicarlas en Instagram, confirmar en las [condiciones de IA de Canva](https://www.canva.com/policies/ai-product-terms/) si hay que avisar que son IA.
- `higgsfield-solo-prueba/`: **no publicar ni cargar.** El plan gratis excluye el uso comercial, según [su blog](https://higgsfield.ai/blog/higgsfield-pricing-explained). El archivo bajó sin marca de agua; eso no cambia la licencia.

## Referencias

Cuatro fotos usaron como referencia fotos de la residencia Sin Fronteras. Son del dueño y sirven **solo como referencia**. Antes de subirlas se difuminaron logos, cuadros, pantallas y personas. Las referencias **no** se guardan en el repo. Cada pedido exigió un lugar claramente distinto.

## Inventario

| Archivo en `canva/` | Referencia propia | Sección en la demo |
|---|---|---|
| `ia-fachada.jpg` | no | Foto principal o de presentación |
| `ia-sala-de-estar.jpg` | sala de estar | Sala de Estar |
| `ia-zona-de-estudio.jpg` | zona de estudio | Sala de Estudio y Área de Estudio |
| `ia-comedor.jpg` | no | Comedor |
| `ia-patio.jpg` | no | Patio |
| `ia-terraza.jpg` | terraza | Terraza |
| `ia-gimnasio.jpg` | no | Gimnasio |
| `ia-cocina.jpg` | no | Cocina compartida |
| `ia-bano.jpg` | no | Fotos adicionales (baño) |
| `ia-lavadero.jpg` | no | Fotos adicionales (lavadero) |
| `ia-habitacion-individual.jpg` | habitación | Habitación Individual |
| `ia-habitacion-doble.jpg` | no | Habitación Doble |
| `ia-habitacion-triple.jpg` | no | Habitación Triple |
| `ia-habitacion-cuadruple.jpg` | no | Habitación Cuádruple y Compartida |

Aparte: `higgsfield-solo-prueba/hf-habitacion-doble.jpg` (Higgsfield, Nano Banana Pro, 1K). Es solo una prueba.

**Sin foto:** Sala de Juegos. Se generó en Canva (`MAHcZMWs_pM`) y no se bajó. El área sigue declarada en dos demos, sin imagen.

## Carga en dev

`scripts/seed-demo-fotos-ia.mjs` reparte las fotos según las áreas y habitaciones de cada demo. Oculta las ilustraciones y fija una portada por demo (`PORTADA`). Norte y Río de la Plata conservan su portada de stock. La variante `--remove` no se probó desde la última reescritura.

## Hero de /for-students

Pedido del dueño (2026-11-30): reemplaza fotos de una residencia real. Son recortes en `public/landing/`:

- `estudiantes-hero-estudio.webp` sale de `ia-zona-de-estudio.jpg`.
- `estudiantes-hero-habitacion.webp` sale de `ia-habitacion-individual.jpg`.

## Cómo bajar una foto de Canva en tamaño completo

1. La generación solo devuelve una miniatura.
2. Crear un diseño con la imagen como referencia, pidiendo una sola foto a página completa.
3. Exportar a JPG y usar la **página 2** (la 1 sale en blanco).

Usar una imagen por diseño: con varias falla o arma una plantilla decorada. Canva frena tras pocos pedidos (`quota_cooldown`); esperar unos 7 minutos.

## Prompts

Cierre común: tomada con un buen celular, a la altura de los ojos, con gran angular moderado; sin personas, texto, logos ni marcas; sin aspecto de render. Formato 4:3.

- **Fachada:** casona italianizante inventada de dos plantas, crema, puerta de madera y hierro, balcones de hierro, vereda con plátano; sin autos ni números.
- **Sala de estar:** tres sillones arena y verde oliva en U, mesa ratona de madera clara, piso de pinotea, ventana alta con postigos y cortina de lino, TV apagada, biblioteca baja, lámpara de pie, planta, lámina abstracta. No copiar de la referencia cuadro, ventiladores, cortinas, piso ni almohadones.
- **Zona de estudio:** galería con claraboya, tres mesas individuales en fila con silla y lámpara, piso calcáreo beige y verde, estantería, cartelera de corcho vacía, maceta grande. No copiar mapas, heladera, matafuegos, pecera, ventilador ni piso.
- **Comedor:** mesa larga con ocho sillas, aparador, lámparas colgantes, puerta ventana a un patio con plantas.
- **Patio:** baldosas calcáreas, enredadera, macetas, mesa de hierro con cuatro sillas, banco, guirnalda de luces.
- **Terraza:** baldosas terracota, pérgola de madera con media sombra, mesa larga con bancos y sillas, parrilla de ladrillo, aromáticas, guirnalda, edificios bajos. No copiar toldo, mesa, sillas, tambor, cajas ni escombros.
- **Gimnasio:** sala chica con piso de goma, bicicleta fija, banco, mancuernas, colchonetas, barra de dominadas, espejo sin personas, ventilador, planta.
- **Cocina:** mesada de granito, bajomesada verde salvia, seis hornallas, dos heladeras sin papeles, estantes con frascos y vajilla, piso calcáreo.
- **Baño:** dos bachas, espejos sin reflejos de personas, azulejos biselados, piso blanco y negro, ducha con mampara.
- **Lavadero:** dos lavarropas, mesada de madera, canastos, tender, pileta, azulejos blancos.
- **Habitación individual:** una sola cama con manta verde salvia, escritorio junto a la ventana, placard de dos puertas, estante, mochila, planta. No copiar cuadro, piso, sábanas ni muebles.
- **Habitación doble** (igual en Canva e Higgsfield): casona porteña reciclada, techo alto con molduras, piso de madera, ventana alta con postigos, luz de la mañana; dos camas individuales, dos escritorios con silla y lámpara, estantes, placard; ordenada, habitada y austera.
- **Habitación triple:** mismo ambiente; exactamente tres camas, escritorio largo con tres sillas y lámparas, placard de tres puertas.
- **Habitación cuádruple:** dos cuchetas, cuatro lockers, escritorio largo compartido. Salió con tres cuchetas; se editó pidiendo quitar la del fondo a la derecha.
- **Sala de juegos** (sin bajar): ping pong, metegol, mesa de ajedrez, dos puffs, sillón, biblioteca baja.
