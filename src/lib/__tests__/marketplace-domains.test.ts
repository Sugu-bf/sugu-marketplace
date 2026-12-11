import { describe, expect, it } from "vitest";
import { marketplaceCopy, marketplaceUrl } from "../marketplace-domains";
import { buildOgImageUrl } from "../og-image";

describe("Feredia public addresses", () => {
  it.each([
    ["https://sugu.pro", "https://feredia.com"],
    ["https://www.sugu.pro/en?ref=abc#stock", "https://feredia.com/en?ref=abc#stock"],
    ["https://zk47m.sugu.pro/en", "https://zk47m.feredia.com/en"],
    ["http://pro.sugu.pro/login", "https://pro.feredia.com/login"],
    ["https://pro-zk47m.sugu.pro/", "https://pro-zk47m.feredia.com/"],
    ["//CDN.SUGU.PRO/p/a%20b.webp?v=2&v=3", "https://cdn.feredia.com/p/a%20b.webp?v=2&v=3"],
  ])("normalizes %s once", (before, after) => {
    expect(marketplaceUrl(before)).toBe(after);
    expect(marketplaceUrl(after)).toBe(after);
  });

  it.each([
    "https://sugu.pro.example.org/",
    "https://cdn.sugu.pro@elsewhere.example/image",
    "https://elsewhere.example/?next=https://sugu.pro/",
    "https://evilsugu.pro/",
    "https://sugupay.com/",
    "https://api.mysugu.com/",
    "https://cdn.sugu.pro/p/file?X-Amz-Signature=abc",
    "https://sugu.pro/return?expires=123&signature=xyz",
    "/search?q=sugu.pro",
    "customer@sugu.pro",
    "support@sugu.pro.example.org",
  ])("preserves %s", (value) => {
    expect(marketplaceUrl(value)).toBe(value);
    expect(marketplaceCopy(value)).toBe(value);
  });

  it("normalizes editorial links and official mailboxes without changing the markup", () => {
    const html = '<p>Sur sugu.pro, <a href="mailto:support@sugu.pro">support@sugu.pro</a> ou dpo@sugu.pro.</p>'
      + '<a href="https://pro.sugu.pro/login">Pro</a><img src="https://cdn.sugu.pro/s/photo.png">';
    expect(marketplaceCopy(html)).toBe(html.replaceAll("sugu.pro", "feredia.com"));
  });

  it("uses the new CDN directly for legacy Open Graph images", () => {
    expect(buildOgImageUrl("https://cdn.sugu.pro/p/a.png")).toBe("https://cdn.feredia.com/p/a.png");
  });
});
