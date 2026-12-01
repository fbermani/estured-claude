# P10 · Prompt para la sesión con ElevenLabs

Pegá esto en una sesión nueva que tenga el conector de ElevenLabs. Modelo sugerido: Sonnet, esfuerzo medio.

---

Producí el video del reel P10 «Se liberó un lugar».
Seguí paso por paso la sección «Traspaso para producir el video (2026-12-01)» al final de `marketing/instagram/produccion/P10/guion.md`.

- Guion v1 y storyboard v1 están aprobados por el dueño (2026-12-01). No cambies textos ni planos.
- Composición: `video/src/reel/P10.tsx`, entrada `video/src/reel/p10-index.tsx` (id `P10-lista-espera`). No toques `Root.tsx`.
- `P10.tsx` usa piezas exportadas de `video/src/reel/P6.tsx` (`Burbuja`, `P41`, `Cierre`, etc.). No cambies `P6.tsx`: P6 se produce en otra sesión.
- Scripts listos en `marketing/instagram/produccion/P10/storyboard/`: `p10-timings.py`, `p10-music.py`, `render-p10.cjs`.
- Referencia del mismo proceso: `marketing/instagram/produccion/P9/guion.md` y `video/src/reel/P4.tsx` (audio por plano).
- Voz Santo: 8 tomas, una por línea de «Relato», texto exacto, sin [excited] ni [upbeat].
- Si falta el conector de ElevenLabs, frená y avisame.
- Al terminar: `produccion/P10/P10-lista-espera.mp4` y su versión liviana, revisados a tamaño completo. Mandame el video.
- No archives en `publicar/` sin mi OK definitivo. No commitees nada.
