# Prompt para la sesión de anuncios

Modelo recomendado: Opus, esfuerzo high. Pegá todo el bloque en un chat nuevo.

```text
Rehacé los creativos de la prueba 1 de Meta Ads de EstuRed.

Leé primero:
- marketing/instagram/META_ADS_TEST1.md (textos, hipótesis y reglas de la prueba)
- video/src/EstuRedVideo.tsx, video/src/scenes/ y video/src/Root.tsx (composición EstuRed-9x16)
- video/out/estured-9x16.mp4 (video actual, 60 s; el render es anterior a cambios del código)
- marketing/instagram/produccion/P5/ (formato de guion, storyboard, voz y música)

Usá las skills remotion y ad-creative.

PARTE 1: video del anuncio A
- Base: el video de presentación. 9:16, 30 s como máximo.
- Más dinámico: motion graphics, textos cinéticos, animaciones y transiciones con intención.
- Gancho visible en los primeros 2 s, entendible sin sonido.
- Zonas seguras de Reels e historias.
- Voz masculina joven argentina y música.
- Cada captura queda legible 1,5 a 2 s. Transiciones sin apuro.
- Cierre: «Creá tu cuenta y sumate ya». Registro gratis.

PARTE 2: carruseles de los anuncios B (verificación) y C (familias)
- Base: publicar/07-P5-verificacion y publicar/01-P1-familias.
- Mismo mensaje, versión para anuncio. Sin «Link en la bio».
- Numeración coherente y última placa con «Creá tu cuenta y sumate ya».
- Primera placa con un gancho más fuerte.

Reglas:
- Preapertura: invitar a registrarse. Nunca «Buscar residencias» ni prometer disponibilidad.
- No usar «solicitar» ni «solicitá». Decir «enviar tu solicitud de reserva».
- No usar «reserva garantizada», «mediación» ni «comisión». Decir «Soporte».
- Marca «EstuRed». Español rioplatense con voseo. Mensajes en positivo.
- «Verificada en persona» está permitido.
- Ninguna residencia real ni sus fotos. Usar residencias demo (slug -demo) con fotos de stock.
- Perfiles ficticios solo latinoamericanos (mayoría AR, EC, BR, VE, PE). Revisar cada captura.
- Sin rótulos «Ejemplo», «datos de ejemplo» ni «Todavía no abrimos».
- Fondos con textura, nunca planos.
- No levantar localhost: las capturas salen de estured.vercel.app.

Proceso, en este orden:
1. Guion numerado en el chat. Incluí 3 ganchos para el video.
2. Storyboard en imagen (marketing/instagram/produccion/ADS/).
3. Esperá mi OK. No produzcas nada antes.
4. Producí y mostrame el resultado.
5. Actualizá META_ADS_TEST1.md con las piezas nuevas.

No toques Meta: ni subas, ni crees, ni publiques anuncios.
El árbol tiene cambios de otras sesiones: commiteá solo tus archivos, por ruta. Push solo a staging.
```
