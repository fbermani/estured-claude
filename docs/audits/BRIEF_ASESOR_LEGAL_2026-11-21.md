# Brief para asesor legal — EstuRed (2026-11-21)

Documento para enviar a un abogado. No contiene datos de usuarios, credenciales ni secretos. Detalle completo: `docs/audits/AUDITORIA_LEGAL_2026-11-21.md`.

## 1. Qué es EstuRed

- Plataforma web que conecta estudiantes (y sus familias) con residencias estudiantiles de CABA.
- EstuRed visita cada residencia y le otorga un sello «Residencia Verificada» de alcance limitado.
- El estudiante envía una solicitud. La residencia la acepta, negocia condiciones y le indica cómo pagar.
- El estudiante paga la reserva **directamente a la residencia**. EstuRed no recibe ese dinero.
- Después, el estudiante paga a EstuRed un **fee del 5 %** de la estadía inicial, por transferencia a una cuenta propia. Sin fee pagado no hay reserva confirmada.
- EstuRed emite un comprobante de reserva con QR verificable. La Factura C todavía no se emite.
- Puede reintegrar el fee completo por arrepentimiento dentro de 10 días corridos.
- Operación en Argentina. Usuarios de Latinoamérica. Todavía sin forma jurídica ni CUIT definidos.

## 2. Actores y datos

| Actor | Datos que se tratan |
|---|---|
| Estudiante (18+) | contacto, fecha de nacimiento, perfil de comunidad opcional, tipo y número de DNI/pasaporte, documentos que pide la residencia, comprobantes |
| Estudiante menor (14–17) | lo mismo; perfil oculto; la residencia contacta al familiar; el tutor confirma la estadía |
| Familiar vinculado | nombre, DNI, teléfono, CUIT si paga el fee |
| Residencia | responsable, dirección, fotos, precios, datos de cobro (CBU/alias) |
| Admin de EstuRed | accede a documentos con motivo registrado |

Infraestructura: Supabase (base y archivos, prod planeado en Brasil), Vercel (EE. UU.), Resend (email), Cloudflare (antibots), Google (íconos), OpenStreetMap (mapas), servicios push del navegador.

## 3. Hallazgos N1 y pregunta jurídica

| ID | Tema | Pregunta exacta |
|---|---|---|
| LEG-001 | Responsable sin identificar | ¿Qué datos del titular deben figurar en el sitio, comprobantes y textos? ¿Sigue siendo exigible un enlace a Defensa del Consumidor tras la derogación de la Res. 316/2018? |
| LEG-002 | Fee sin forma jurídica ni factura | ¿Qué forma jurídica conviene (monotributo vs. SAS)? ¿Cómo se factura el fee y se documenta el reintegro (nota de crédito)? ¿Cobrar a cuenta personal mientras tanto genera riesgo? |
| LEG-003 | Antecedentes penales | ¿Puede un privado (la residencia, vía EstuRed) pedir y almacenar certificados de antecedentes penales (Ley 25.326 art. 7.4)? Propuesta: eliminarlo. |
| LEG-004 | Menores | ¿Es válido que un menor de 16–17 acepte términos y privacidad? ¿Basta la aceptación del familiar vinculado? ¿Cómo acreditar el vínculo? |
| LEG-006 | Transferencias internacionales | ¿Alcanzan los DPA estándar de Supabase, Vercel y Resend o hace falta adenda con las cláusulas de la Res. AAIP 198/2023 o la Disp. 60/2016? ¿Conviene además consentimiento? |
| LEG-009 | Arrepentimiento | ¿Aplica el art. 34 al fee? ¿Aplica la excepción de servicio ya prestado tras confirmar la reserva (Disp. 954/2025)? ¿Se puede denegar por «uso indebido»? ¿240 h o 10 días corridos? El dueño decidió mantener el login: ¿cuenta como «paso razonable de verificación de identidad» (Disp. 3/2026)? |
| LEG-010 | Cláusulas | ¿Qué fórmula de limitación de responsabilidad y de jurisdicción es válida frente a consumidores (art. 37; CCyC 988, 1119)? ¿La cláusula de no responsabilidad por pagos a la residencia es válida? |
| LEG-013 | Acuerdo con residencias | Revisar `TP-04`. ¿Qué cláusulas mínimas exige el modelo (veracidad, fotos, cobro, indemnidad, garantía propietaria)? |
| LEG-014 | Rol y art. 40 | Dado que EstuRed verifica, cobra el fee y aprueba datos de cobro, ¿queda dentro de la cadena del art. 40 de la Ley 24.240? ¿Qué cambios reducen esa exposición? |
| LEG-016 | Sello «Residencia Verificada» | ¿Qué se puede afirmar con una visita y tres controles (identidad, dirección, fotos)? Revisar `TP-13`. |

## 4. Hallazgos N2 por prioridad

1. LEG-007: Política de Privacidad desalineada (`TP-01`).
2. LEG-008: procedimiento de derechos del titular y anonimización.
3. LEG-012: valor probatorio de la aceptación electrónica (versión + hash).
4. LEG-025: obligaciones de seguridad y aviso de incidentes.
5. LEG-023 y LEG-022: plazos de retención; promesa de borrado en preapertura.
6. LEG-033: inscripción en el Registro de Bases de Datos de la AAIP.
7. LEG-021: emails a familiares cargados por un tercero.
8. LEG-019: cookies, almacenamiento e IP a terceros (`TP-02`).
9. LEG-027 y LEG-028: denuncia de contenido; residencias por género (Ley 23.592).
10. LEG-029 y LEG-030: licencia de fotos; marca en el INPI.
11. LEG-032: uso de «dólar blue» como referencia.
12. LEG-018: divulgación escrita de un vínculo comercial del titular (DR45).
13. LEG-026: datos sensibles en texto libre.

## 5. Documentos a revisar

- `app/(public)/terms/page.tsx` (texto público `/terms`).
- `app/(public)/privacy/page.tsx` (texto público `/privacy`).
- `components/preapertura/legal/LegalPreapertura.tsx` (textos de preapertura).
- `lib/revocations/copy.ts` (textos de arrepentimiento).
- `docs/10_PRIVACY_AND_LEGAL_RULES.md` (reglas internas).
- `docs/20_RESIDENCE_AGREEMENT_TEMPLATE.md` (plantilla de residencias).
- `docs/21_STUDENT_AND_FAMILY_TERMS_TEMPLATE.md` (plantilla de estudiantes).
- `docs/audits/TEXTOS_LEGALES_PROVISORIOS_2026-11-21.md` (TP-01 a TP-13).

## 6. Mitigaciones ya implementadas

- Acceso a datos por fila (RLS) y columnas privadas; DNI en tabla sin acceso público.
- Documentos en almacenamiento privado, enlaces que vencen en 60–600 s y registro de cada apertura.
- Perfil de comunidad opcional y oculto para menores.
- La residencia contacta siempre al familiar de un menor; el tutor confirma la estadía y acepta el reglamento.
- Reglamento aceptado con versión y hash inmutable.
- Sin analytics, publicidad ni IA.
- «Soporte» en vez de «mediación»; sin promesas de disponibilidad ni garantía.
- EstuRed no cobra por la residencia ni custodia sus fondos.
- Sin secretos en el repositorio.

## 7. Entregables que pedimos

1. Textos finales: Términos (estudiantes y familias), Condiciones para residencias, Política de Privacidad con cookies, política de arrepentimiento y reintegro.
2. Dictamen sobre rol de intermediaria y art. 40.
3. Dictamen sobre menores y consentimiento del tutor.
4. Dictamen sobre fee: forma jurídica, facturación y reintegro (junto con un contador).
5. Validación de transferencias internacionales y cláusulas con proveedores.
6. Guía para inscribir responsable y base en la AAIP.
7. Búsqueda de anterioridad y solicitud de marca en el INPI.

## 8. Estimación de horas

| Bloque | Horas estimadas |
|---|---|
| Lectura del proyecto y de este brief | 2–3 |
| Dictámenes N1 (rol, menores, arrepentimiento, cláusulas, antecedentes, sello) | 6–10 |
| Textos finales (4 documentos sobre los borradores) | 8–12 |
| Transferencias internacionales y proveedores | 2–4 |
| Fee y facturación (con contador) | 2–4 |
| AAIP y marca | 2–3 |
| **Total** | **22–36** |

Estimación propia, no cotizada. Depende del profesional.
