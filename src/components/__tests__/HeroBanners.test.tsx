// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setTestLocale } from "@/test/intl";
import HeroBanners from "../HeroBanners";

vi.mock("next/image", () => ({
  default: ({ alt, src, onLoad, onError, className }: ComponentProps<"img">) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} onLoad={onLoad} onError={onError} className={className} />
  ),
}));

const banners = [
  { id: "welcome", image: "/welcome.webp", alt: "Feredia est là !", href: "/stores" },
  { id: "food", image: "/rice.webp", alt: "À table !", href: "/category/alimentation-boissons" },
  { id: "farm", image: "/farm.webp", alt: "Pour vos cultures", href: "/category/outils-de-jardin" },
];

const tick = (ms = 5_000) => act(() => vi.advanceTimersByTime(ms));
function expectSlide(index: number) {
  const link = screen.getByRole("link");
  expect(link).toHaveAccessibleName(banners[index].alt);
  expect(link).toHaveAttribute("href", banners[index].href);
}

function renderLoaded() {
  const view = render(<HeroBanners banners={banners} />);
  view.container.querySelectorAll("img").forEach((img) => fireEvent.load(img));
  return view;
}

describe("home hero carousel", () => {
  const motion = Object.assign(new EventTarget(), { matches: false });

  beforeEach(() => {
    vi.useFakeTimers();
    motion.matches = false;
    vi.stubGlobal("matchMedia", () => motion);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("starts in API order, moves the link with the image every five seconds and wraps", () => {
    renderLoaded();
    tick(4_999);
    expectSlide(0);
    tick(1);
    expectSlide(1);
    tick();
    expectSlide(2);
    tick();
    expectSlide(0);
  });

  it("keeps the current banner while loading and skips a failed image", () => {
    const { container } = render(<HeroBanners banners={banners} />);
    const images = container.querySelectorAll("img");
    fireEvent.load(images[0]);
    fireEvent.load(images[2]);
    tick(10_000);
    expectSlide(0);
    fireEvent.error(images[1]);
    tick();
    expectSlide(2);
    fireEvent.error(images[2]);
    expectSlide(0);
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.error(images[0]);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("pauses on demand and starts a fresh interval when the page becomes visible", () => {
    renderLoaded();
    fireEvent.click(screen.getByRole("button", { name: /en pause/ }));
    tick(10_000);
    expectSlide(0);
    fireEvent.click(screen.getByRole("button", { name: /Reprendre/ }));
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    tick(10_000);
    expectSlide(0);
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    tick();
    expectSlide(1);
  });

  it("allows translated controls, keys and horizontal swipes with reduced motion", () => {
    setTestLocale("en");
    motion.matches = true;
    renderLoaded();
    tick(10_000);
    expectSlide(0);
    fireEvent.click(screen.getByRole("button", { name: /Show banner 2 of 3/ }));
    expectSlide(1);
    const link = screen.getByRole("link");
    fireEvent.keyDown(link, { key: "ArrowLeft" });
    expectSlide(0);
    fireEvent.touchStart(link, { touches: [{ clientX: 80, clientY: 25 }] });
    fireEvent.touchEnd(link, { changedTouches: [{ clientX: 180, clientY: 30 }] });
    expectSlide(2);
    fireEvent.touchStart(link, { touches: [{ clientX: 80, clientY: 25 }] });
    fireEvent.touchEnd(link, { changedTouches: [{ clientX: 10, clientY: 170 }] });
    expectSlide(2);
    tick(10_000);
    expectSlide(2);
  });

  it("renders nothing for no banners and a simple link for just one", () => {
    const { rerender } = render(<HeroBanners banners={[]} />);
    expect(screen.queryByRole("link")).toBeNull();
    rerender(<HeroBanners banners={banners.slice(0, 1)} />);
    expectSlide(0);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
