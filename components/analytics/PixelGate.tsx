"use client";

import { useEffect, useState } from "react";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { CookieNotice } from "@/components/analytics/CookieNotice";

/**
 * Pide al servidor si esta persona puede ser medida (`/api/analytics/pixel`) y recién entonces monta el aviso de cookies y el pixel.
 * Hasta que responde, o si falla, no se mide ni se muestra el aviso (ante la duda, no se mide). Solo se consulta si el pixel está
 * configurado, así el layout no lee cookies en el servidor.
 */
export function PixelGate({ configured }: { configured: boolean }) {
  const [pixelId, setPixelId] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    let live = true;
    fetch("/api/analytics/pixel", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { pixelId?: string | null } | null) => {
        if (live && d && typeof d.pixelId === "string") setPixelId(d.pixelId);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [configured]);

  return (
    <>
      <MetaPixel pixelId={pixelId} />
      <CookieNotice pixelId={pixelId} />
    </>
  );
}
