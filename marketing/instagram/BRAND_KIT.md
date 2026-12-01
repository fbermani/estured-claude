# Brand kit de Instagram de EstuRed

Versión 2, 2026-12-01. En validación. Aplica a Instagram el brand kit general (`../BRAND_KIT.md`). Muestra visual: `brand/muestra.html` y `brand/muestra.png`.

- Colores, contraste, tipografía, logo, fotografía y tono viven solo en `../BRAND_KIT.md`. Acá no se repiten.
- Este documento fija lo propio de Instagram: color por público, lienzos, elementos, plantillas, movimiento, sonido y control.

## 1. Idea de marca

- **Promesa:** «Elegí tu residencia en Buenos Aires con todo a la vista.»
- **Rasgos:** cercana, clara y seria.
- **Regla central:** el texto tranquiliza a la familia. La imagen entusiasma al estudiante.
- **Material:** capturas reales de la app, tipografía, motion graphics y fotos de ambientes (`../BRAND_KIT.md` §5). Sin personajes animados ni ilustraciones de personas.

## 2. Colores

Paleta, valores y contraste permitido: `../BRAND_KIT.md` §3.

### Color por público
| Público | Fondo de portada | Texto | Acento |
|---|---|---|---|
| Familias | Crema (propuesto: con textura suave) | Tinta | Forest |
| Estudiantes | Naranja (propuesto: con textura suave) | Papel | Manteca |
| Residencias | Forest oscuro con textura `surface-forest` | Papel | Dorado |

Ningún fondo va plano (dueño, 2026-11-27).

### Colores que salen
- Arena `#f1d9a8`: retirada. No está en la app.
- Logo y avatar: reteñidos a la paleta el 2026-12-01 (`../BRAND_KIT.md` §2.6). Firma: tinta en familias, sobre naranja en estudiantes, crema con cama dorada en residencias. «Red» va en el color de acento.
- Portadas de destacadas: propuesta pendiente, forest oscuro en vez del círculo gris (`HISTORIAS_DESTACADAS.md` §2).

## 3. Tipografía

Fuentes, pesos y tamaños para el lienzo de 1080 px: `../BRAND_KIT.md` §4.2 y §4.3.

## 4. Grilla y medidas

| Pieza | Lienzo | Zona segura |
|---|---|---|
| Carrusel | 1080×1350 | 90 px por lado |
| Portada en la grilla del perfil | recorte 3:4 | texto dentro de los 1012 px centrales |
| Reel | 1080×1920 | libre: 250 px arriba, 320 px abajo, 120 px a la derecha |
| Portada de reel | 1080×1920 | texto dentro de los 1080×1440 centrales |
| Historia | 1080×1920 | contenido dentro de 1080×1420 |

Verificá recortes en la vista previa de Instagram antes de producir en serie.

## 5. Elementos

| Código | Elemento | Especificación |
|---|---|---|
| E1 | Firma | Logo (`assets/logo/`) arriba a la izquierda, 64 px de alto |
| E2 | Etiqueta de público | Píldora: «Para familias», «Para estudiantes», «Para residencias» |
| E3 | Marco de celular | Genérico, sin marca. Borde tinta de 14 px, radio 64 px |
| E4 | Marco de escritorio | Barra con tres puntos, radio 28 px. Ver nota de §5 |
| E5 | Lupa | Recorte ampliado, borde naranja de 6 px, radio 28 px |
| E6 | Resaltador | Bloque de color detrás de una palabra |
| E7 | Retirado | No se usa en ninguna pieza (dueño, 2026-11-27) |
| E8 | Contador | «2/8» abajo a la derecha |
| E9 | Deslizar | «Deslizá →» abajo, solo en portada |
| E10 | Toque | Círculo con onda donde se toca la pantalla |
| E11 | Cierre | Botón píldora naranja o dorado y «Link en la bio» |

- Radios: tarjetas 48 px, interiores 28 px, píldoras completas.
- Sombras cálidas (tinta al 16%), nunca negras.
- Íconos: Material Symbols Outlined, los de la app.
- Sin degradados de lavado ni emojis dentro de las piezas.
- Fotos: solo ambientes de stock libre o IA, nunca residencias reales (`../BRAND_KIT.md` §5.2).

- **Nota E4 (propuesta, 2026-12-01):** `.claude/agents/disenador.md` prohíbe dibujar la barra con tres puntos de colores. Propuesta: barra neutra en crema 2, sin puntos.

## 6. Plantillas

| Código | Plantilla | Composición |
|---|---|---|
| T1 | Portada fijada | Color del público, etiqueta, gancho grande, captura cortada abajo, «Deslizá →» |
| T2 | Portada de dolor | Crema, pregunta grande, palabra en naranja, captura chica |
| T3 | Portada de función | Captura protagonista con lupa y gancho arriba |
| T4 | Captura y titular | Titular arriba, apoyo, captura en marco |
| T5 | Lista | Titular y hasta 4 renglones con ícono |
| T6 | Cierre | Una sola acción |
| T7 | Cuadro de reel | Captura a pantalla, texto cinético arriba |
| T8 | Historia | Captura, una frase y espacio libre para el sticker |

## 7. Movimiento (reels)

- Cambiá de plano cada 2 a 3 segundos.
- **Entrada:** 250 ms, `cubic-bezier(0.16, 1, 0.3, 1)`.
- **Transición:** 400 ms, `cubic-bezier(0.22, 0.61, 0.36, 1)`.
- **Zoom:** de 1,0 a 1,8 en 600 a 900 ms. Terminá siempre sobre el dato que nombra la voz.
- **Alejamiento:** mostrá la pantalla completa después de cada detalle.
- **Texto cinético:** palabra por palabra, 70 ms de desfase.
- **Lectura:** cada frase queda 1,2 s más 0,3 s por palabra.
- Animá solo posición, escala, giro y opacidad.
- Capturá en 3x para que el zoom no pixele.

**Gramática de planos (aprobada por el dueño con «Cómo funciona» v3, 2026-11-28):**
- Un plano dura 1 a 2,5 s y muestra una sola cosa: una frase gigante, una pieza de la app en primerísimo plano o una ventana inclinada en 3D.
- La transición es un movimiento de cámara de 0,33 s con desenfoque de movimiento.
- **Reels con capturas (dueño, 2026-11-30):** cada plano se sostiene legible 1,5 a 2 s, con deriva lenta. Transiciones de 0,4 a 0,5 s. Un plano por línea de voz. 25 a 30 s está bien.
- Ningún tramo queda quieto más de 0,8 s: cada plano deriva mientras dura.
- La frase clave del relato va enorme y centrada. No hay subtítulo de la frase completa.
- Las piezas en primer plano se rehacen en React con los tokens de la app. Las capturas van en las ventanas 3D.
- Esta gramática reemplaza para los videos los topes de arriba: zoom de 1,8, entrada de 250 ms y desfase de 70 ms.
- Motor: `video/src/hl/motion.tsx`.

## 8. Sonido

| Momento | Sonido |
|---|---|
| Toque en pantalla | Clic suave |
| Cambio de plano | Soplido corto |
| Aparición de etiqueta | Golpe sordo breve |
| Sello de verificación | Campanilla de dos notas |
| Fondo | Música instrumental, 100 a 115 pulsos por minuto |

- Voz en primer plano. Música 18 dB por debajo.
- Mezcla final cerca de -14 LUFS.
- Usá solo audio propio o con licencia. El audio de tendencia se agrega desde Instagram.

### 8.1 Música de carruseles (dueño, 2026-12-01)
Cada público tiene un ambiente propio. No se persiguen tendencias en carruseles.

| Público | Carruseles | Ambiente |
|---|---|---|
| Familias | P1, P5, P8 | Piano o guitarra acústica, cálida y tranquila |
| Estudiantes | P2, P7 | Lo-fi o indie pop suave, con más ritmo |
| Residencias | P3 | Electrónica mínima, sobria |

- Instrumental, sin letra: la letra compite con el texto de las diapositivas.
- De 100 a 115 pulsos por minuto.
- Elegí dos o tres temas por público y repetilos. El sonido tiene que volverse reconocible.
- Se agrega al publicar, con «Añadir música» de Instagram. Usá solo temas de la biblioteca disponible para la cuenta de empresa.
- Anotá el tema elegido en el campo «Música» del `texto.md` de cada pieza. Así se repite el mismo en las siguientes.
- Tendencias: solo en reels, si el tema está disponible para empresas y encaja con el tono. Siempre debajo de la voz.
- Subtítulos siempre. El reel debe entenderse sin sonido.
- Voz: «Santo» de ElevenLabs, modelo v4, masculina joven argentina (dueño, 2026-11-28). Reemplaza a Cande. Números en letras en el texto de la voz.
- Tono de la voz: problema neutral, solución cálida y segura, sin euforia.
- Guion: primero el problema con empatía, después la solución con hechos. El cierre responde a la apertura.
- Efectos: CC0 de Freesound con créditos en `video/public/hl/sfx/FREESOUND-CREDITS.md`.

## 9. Tono por público

| Público | Cómo hablar | Verbos | Ejemplo |
|---|---|---|---|
| Familias | Calma, empatía y pasos concretos | acompañar, revisar, conversar, seguir | «Vos acompañás. La decisión es de tu estudiante.» |
| Estudiantes | Corto, activo y visual | filtrar, mirar, elegir, sumarte | «Filtrá, mirá y elegí.» |
| Residencias | Concreto y centrado en tiempo | publicar, ordenar, avisar, compartir | «Tu ficha responde lo de siempre.» |

Lista completa de qué decir y qué no: `../BRAND_KIT.md` §1.4.

Excepción registrada: la bio usa «Reservá» (`ESTRATEGIA_INSTAGRAM.md` §2).

## 10. Control antes de publicar

1. ¿La portada se lee en miniatura?
2. ¿El cierre de la imagen o el video dice «Creá tu cuenta y sumate ya»? «Sumate antes de la apertura» va solo en el pie o en historias.
3. ¿El tono remarca beneficios y, si habla de dinero, transmite seguridad?
4. ¿Hay precios, nombres, contadores de resultados o datos personales visibles?
5. ¿Cada afirmación cumple las reglas de veracidad (`GUIONES_Y_POSTS.md` §1)?
6. ¿El contraste figura como permitido en `../BRAND_KIT.md` §3.5?
7. ¿Hay una sola acción?
8. ¿Tiene la ubicación «Buenos Aires, Argentina» (§10.1)?

### 10.1 Ubicación (dueño, 2026-12-01)
- Toda publicación lleva la ubicación **«Buenos Aires, Argentina»**, la de la ciudad.
- Carruseles y reels: «Agregar ubicación» al publicar. Historias: sticker de ubicación.
- «Argentina» sola es demasiado amplia y no suma búsquedas útiles.
- Barrios: solo si la pieza habla de ese barrio, como una guía.
- Nunca universidades: pueden leerse como un acuerdo. Nunca residencias reales: favorecen a una.
