import { describe, it, expect } from "vitest";
import {
  DEFAULT_IMAGE_HOSTS,
  PRODUCT_FALLBACK_IMAGE,
  canOptimizeImage,
  imageHostOrigins,
  imageHostPatterns,
  isLocalImageHost,
  matchesImageHost,
  normalizeImageSrc,
  parseImageHosts,
} from "../image-hosts";
import { existsSync } from "node:fs";
import path from "node:path";

describe("parseImageHosts (NEXT_PUBLIC_IMAGE_HOSTS)", () => {
  it("reads URLs, origins and bare hosts, keeping scheme and port", () => {
    expect(
      parseImageHosts(" http://localhost:9000/sugu-uat , https://media.staging.example ,cdn.example.org"),
    ).toEqual([
      { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
      { protocol: "https", hostname: "media.staging.example", port: "", pathname: "/**" },
      { protocol: "https", hostname: "cdn.example.org", port: "", pathname: "/**" },
    ]);
  });

  it("ignores empty, duplicate and non-http entries instead of failing", () => {
    expect(parseImageHosts(undefined)).toEqual([]);
    expect(parseImageHosts("")).toEqual([]);
    expect(
      parseImageHosts("ftp://files.example, javascript:alert(1), http://user:pw@x.example, ,http://localhost:9000,http://LOCALHOST:9000"),
    ).toEqual([{ protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" }]);
  });

  it("keeps the production hosts and adds the declared ones", () => {
    const patterns = imageHostPatterns("http://localhost:9000");
    expect(patterns.slice(0, DEFAULT_IMAGE_HOSTS.length)).toEqual(DEFAULT_IMAGE_HOSTS);
    expect(patterns.map((p) => p.hostname)).toEqual(
      expect.arrayContaining(["cdn.sugu.pro", "cdn.feredia.com", "api.mysugu.com", "localhost"]),
    );
    expect(imageHostOrigins(patterns)).toContain("http://localhost:9000");
    expect(imageHostOrigins(patterns)).toContain("https://cdn.sugu.pro");
  });
});

describe("normalizeImageSrc", () => {
  it("keeps usable URLs and drops the rest", () => {
    expect(normalizeImageSrc("https://cdn.sugu.pro/p/a.png")).toBe("https://cdn.feredia.com/p/a.png");
    expect(normalizeImageSrc("/images/fallback-product.png")).toBe("/images/fallback-product.png");
    expect(normalizeImageSrc("//cdn.sugu.pro/a.png")).toBe("https://cdn.feredia.com/a.png");
    expect(normalizeImageSrc("data:image/png;base64,AAA")).toBe("data:image/png;base64,AAA");
    expect(normalizeImageSrc("  ")).toBeNull();
    expect(normalizeImageSrc(null)).toBeNull();
    expect(normalizeImageSrc("photo.png")).toBeNull();
    expect(normalizeImageSrc("javascript:alert(1)")).toBeNull();
  });
});

describe("canOptimizeImage", () => {
  const patterns = imageHostPatterns("http://localhost:9000,https://media.staging.example");

  it("optimizes site-relative paths and declared public hosts", () => {
    expect(canOptimizeImage("/images/fallback-product.png", patterns)).toBe(true);
    expect(canOptimizeImage("https://cdn.sugu.pro/p/a.png", patterns)).toBe(true);
    expect(canOptimizeImage("https://media.staging.example/a.png", patterns)).toBe(true);
  });

  it("never sends an undeclared host to the optimizer (the UAT-005 crash)", () => {
    expect(canOptimizeImage("http://localhost:9000/sugu-uat/products/a.png", imageHostPatterns(""))).toBe(false);
    expect(canOptimizeImage("https://unknown.example/a.png", patterns)).toBe(false);
    // Same host, other scheme or port: not the declared origin.
    expect(canOptimizeImage("http://cdn.sugu.pro/a.png", patterns)).toBe(false);
    expect(canOptimizeImage("http://localhost:9001/a.png", patterns)).toBe(false);
  });

  it("keeps declared local hosts out of the optimizer, which refuses private addresses", () => {
    expect(matchesImageHost("http://localhost:9000/a.png", patterns)).toBe(true);
    expect(canOptimizeImage("http://localhost:9000/a.png", patterns)).toBe(false);
    expect(isLocalImageHost("127.0.0.1")).toBe(true);
    expect(isLocalImageHost("192.168.1.20")).toBe(true);
    expect(isLocalImageHost("172.20.0.4")).toBe(true);
    expect(isLocalImageHost("172.40.0.4")).toBe(false);
    expect(isLocalImageHost("minio.test")).toBe(true);
    expect(isLocalImageHost("cdn.sugu.pro")).toBe(false);
  });

  it("leaves data: URLs and local paths with a query string unoptimized", () => {
    expect(canOptimizeImage("data:image/png;base64,AAA", patterns)).toBe(false);
    expect(canOptimizeImage("/images/a.png?v=2", patterns)).toBe(false);
  });
});

describe("local product placeholder", () => {
  it("exists in public/ (it answered 404 during UAT-005)", () => {
    expect(PRODUCT_FALLBACK_IMAGE).toBe("/images/fallback-product.png");
    expect(existsSync(path.join(process.cwd(), "public", PRODUCT_FALLBACK_IMAGE))).toBe(true);
  });
});
