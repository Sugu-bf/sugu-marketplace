import { describe, expect, it } from "vitest";
import { createMetadata } from "@/lib/metadata";
import { buildOgImageUrl } from "@/lib/og-image";
import enHome from "../../../messages/en/home.json";
import frHome from "../../../messages/fr/home.json";

const preview = "https://cdn.feredia.com/p/feredia-apercu.png";

describe("Marketplace link previews", () => {
  it.each([
    { locale: "fr", ...frHome.meta },
    { locale: "en", ...enHome.meta },
  ] as const)("keeps the $locale home preview country-neutral", ({ locale, title, description }) => {
    const meta = createMetadata({ title: { absolute: title }, description, path: "/", locale });

    expect(title).toMatch(/^Feredia \| /);
    expect(description).not.toMatch(/Burkina Faso/i);
    expect(meta.title).toEqual({ absolute: title });
    expect(meta.openGraph).toMatchObject({
      title,
      description,
      images: [{ url: preview, type: "image/png", width: 1200, height: 1200 }],
    });
    expect(meta.twitter).toMatchObject({ title, description, card: "summary", images: [preview] });
  });

  it("keeps the product thumbnail and appends the site name once", () => {
    const image = "https://cdn.feredia.com/p/products/photo.jpg";
    const meta = createMetadata({ title: "Sac", image: buildOgImageUrl(image) });

    expect(meta.openGraph).toMatchObject({ title: "Sac | Feredia", images: [{ url: image }] });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [image] });
  });

  it("uses the square dimensions when a product has no thumbnail", () => {
    const meta = createMetadata({ title: "Sac", image: buildOgImageUrl(null) });
    expect(meta.openGraph?.images).toMatchObject([{ url: preview, width: 1200, height: 1200 }]);
  });
});
