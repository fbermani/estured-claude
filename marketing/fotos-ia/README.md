# Fotos generadas con IA para residencias de ejemplo

Fecha: 2026-11-29. Decisión del dueño: usar Canva e Higgsfield para tener más opciones.

## Reglas de uso

- Solo en residencias ficticias (`slug` termina en `-demo`).
- Nunca presentarlas como fotos reales o verificadas.
- `canva/`: cargables en las demos. Antes de publicarlas en Instagram, confirmar en las [condiciones de IA de Canva](https://www.canva.com/policies/ai-product-terms/) si hay que avisar que son IA.
- `higgsfield-solo-prueba/`: **no publicar ni cargar.** El plan gratis excluye el uso comercial, según [su blog](https://higgsfield.ai/blog/higgsfield-pricing-explained). El archivo bajó sin marca de agua; eso no cambia la licencia.

## Referencias

Las dos fotos con referencia usaron fotos de una residencia real, por pedido del dueño. Antes de subirlas se difuminaron logos, cuadro, pantalla y una persona. Las referencias **no** se guardan en el repo. El pedido a cada generador fue crear un lugar claramente distinto.

## Inventario

| Archivo | Generador | Referencia | Demo | Sección |
|---|---|---|---|---|
| `canva/ia-fachada.jpg` | Canva | no | Residencia Norte | Foto principal o de presentación |
| `canva/ia-sala-de-estar.jpg` | Canva | sala de estar real | Residencia Norte | Sala de Estar |
| `canva/ia-zona-de-estudio.jpg` | Canva | zona de estudio real | Residencia Norte | Sala de Estudio |
| `canva/ia-habitacion-doble.jpg` | Canva | no | Residencia Norte | Habitación Doble |
| `canva/ia-habitacion-triple.jpg` | Canva | no | Residencia Norte | Habitación Triple |
| `canva/ia-patio.jpg` | Canva | no | Residencia Norte | Patio |
| `canva/ia-cocina.jpg` | Canva | no | Residencia Palermo Soho | Cocina compartida |
| `canva/ia-comedor.jpg` | Canva | no | Residencia Recoleta Plaza | Comedor |
| `canva/ia-bano.jpg` | Canva | no | Casa Colegiales | Fotos adicionales (baño) |
| `higgsfield-solo-prueba/hf-habitacion-doble.jpg` | Higgsfield, Nano Banana Pro, 1K | no | ninguna | prueba |

Carga y borrado en dev: `scripts/seed-demo-fotos-ia.mjs`.

## Cómo bajar una foto de Canva en tamaño completo

La generación solo devuelve una miniatura. Crear un diseño con la imagen como referencia, pidiendo una sola foto a página completa. Exportar a JPG y usar la **página 2** (la 1 sale en blanco). Canva frena tras unos pocos diseños seguidos (`quota_cooldown`).

## Prompts

Cierre común a todos: tomada con un buen celular, a la altura de los ojos, con gran angular moderado; sin personas, texto, logos ni marcas; sin aspecto de render. Formato 4:3.

- **Habitación doble** (igual en Canva e Higgsfield): habitación doble de residencia estudiantil de Buenos Aires; casona porteña reciclada, techo alto con molduras, piso de madera, ventana alta con postigos, luz de la mañana; dos camas individuales, dos escritorios con silla y lámpara, estantes, placard; ordenada, habitada y austera.
- **Habitación triple:** mismo ambiente; exactamente tres camas, escritorio largo con tres sillas y lámparas, placard de tres puertas.
- **Sala de estar:** tres sillones arena y verde oliva en U, mesa ratona de madera clara, piso de pinotea, ventana alta con postigos y cortina de lino, TV apagada, biblioteca baja, lámpara de pie, planta, lámina abstracta. No copiar de la referencia cuadro, ventiladores, cortinas, piso ni almohadones.
- **Zona de estudio:** galería con claraboya, tres mesas individuales en fila con silla y lámpara, piso calcáreo beige y verde, estantería, cartelera de corcho vacía, maceta grande. No copiar mapas, heladera, matafuegos, pecera, ventilador ni piso.
- **Fachada:** casona italianizante inventada de dos plantas, crema, puerta de madera y hierro, balcones de hierro, vereda con plátano; sin autos ni números.
- **Cocina:** mesada de granito, bajomesada verde salvia, seis hornallas, dos heladeras sin papeles, estantes con frascos y vajilla, piso calcáreo.
- **Comedor:** mesa larga con ocho sillas, aparador, lámparas colgantes, puerta ventana a un patio con plantas.
- **Patio:** baldosas calcáreas, enredadera, macetas, mesa de hierro con cuatro sillas, banco, guirnalda de luces.
- **Baño:** dos bachas, espejos sin reflejos de personas, azulejos biselados, piso blanco y negro, ducha con mampara.
- **Lavadero** (generado, sin bajar): dos lavarropas, mesada de madera, canastos, tender, pileta.

ID en Canva de la pendiente: lavadero `MAHcWbI1BIw`.
