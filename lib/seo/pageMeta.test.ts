import { describe, expect, it } from "vitest";
import { pageMetadata } from "@/lib/seo/pageMeta";

describe("pageMetadata", () => {
  it("agrega canonical, alternate es-AR y Twitter card", () => {
    const m = pageMetadata({ title: "Prueba", description: "d".repeat(130), path: "/prueba" });
    expect(m.alternates).toEqual({ canonical: "/prueba", languages: { "es-AR": "/prueba" } });
    expect(m.twitter).toMatchObject({ card: "summary_large_image", title: "Prueba | EstuRed" });
    expect(m.robots).toBeUndefined();
  });

  it("noindex marca robots", () => {
    const m = pageMetadata({ title: "x", description: "y", path: "/x", noindex: true });
    expect(m.robots).toEqual({ index: false, follow: true });
  });
});
