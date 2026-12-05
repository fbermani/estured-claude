"use client";

import { useState } from "react";
import { Input, Select } from "@/components/ui/Input";
import { CheckRow, errorHint, errorProps, type FieldErrors } from "@/components/preapertura/FormParts";
import { WHATSAPP_CONSENT_LABEL } from "@/lib/legal/clauses";
import { DEFAULT_PHONE_COUNTRY, PHONE_COUNTRIES } from "@/lib/whatsapp/phone";

/**
 * WhatsApp opcional (DR86): país + número y casilla aparte, sin tildar. Controlado: React 19 no lo borra al volver un error.
 * El número nunca va a la medición ni a la URL.
 */
export function WhatsAppFields({ errors }: { errors: FieldErrors }) {
  const [country, setCountry] = useState<string>(DEFAULT_PHONE_COUNTRY);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-2">
        <Select id="pre-phone_country" name="phone_country" label="País" keepLabelUp value={country} onChange={(event) => setCountry(event.target.value)}>
          {PHONE_COUNTRIES.map(([code, name]) => (
            <option key={code} value={code}>
              +{code} {name}
            </option>
          ))}
        </Select>
        <Input
          id="pre-phone"
          name="phone"
          label="WhatsApp (opcional)"
          type="tel"
          autoComplete="tel-national"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          hint={errorHint(errors, "phone", "pre", country === "54" ? "Sin 0 ni 15." : undefined)}
          {...errorProps(errors, "phone", "pre")}
        />
      </div>
      <CheckRow name="whatsapp_consent" checked={consent} onChange={setConsent}>
        {WHATSAPP_CONSENT_LABEL}
      </CheckRow>
    </div>
  );
}
