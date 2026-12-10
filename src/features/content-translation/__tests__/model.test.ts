import { describe, it, expect } from "vitest";
import {
  contentIndexing,
  machineTranslation,
  originalField,
  parseContentTranslation,
  sourceLanguageName,
} from "../model";

const translated = {
  locale: "en",
  source_locale: "fr",
  translated: true,
  machine: true,
  original: { name: "Riz parfumé", short_description: "", description_html: "<p>Riz</p>" },
};

describe("content translation state", () => {
  it("parses the backend block and tolerates drift", () => {
    expect(parseContentTranslation(translated)?.original?.name).toBe("Riz parfumé");
    expect(parseContentTranslation(null)).toBeNull();
    expect(parseContentTranslation({ locale: "en" })).toBeNull();
    // An unexpected `original` never invalidates the whole state.
    expect(parseContentTranslation({ ...translated, original: "oops" })?.original).toBeNull();
    expect(parseContentTranslation({ ...translated, original: { name: 3 } })?.original).toEqual({ name: null });
    expect(parseContentTranslation({ locale: "fr", source_locale: "fr", translated: false })?.machine).toBe(false);
  });

  it("reads non-empty original fields only", () => {
    const state = parseContentTranslation(translated);
    expect(originalField(state, "name")).toBe("Riz parfumé");
    expect(originalField(state, "short_description")).toBeNull();
    expect(originalField(state, "missing")).toBeNull();
    expect(originalField(null, "name")).toBeNull();
  });

  it("shows the notice for a machine translation only", () => {
    expect(machineTranslation(parseContentTranslation(translated))).toEqual({
      sourceLocale: "fr",
      canShowOriginal: true,
    });
    expect(machineTranslation(parseContentTranslation({ ...translated, machine: false }))).toBeNull();
    expect(machineTranslation(parseContentTranslation({ ...translated, translated: false }))).toBeNull();
    expect(machineTranslation(parseContentTranslation({ ...translated, original: undefined }))).toEqual({
      sourceLocale: "fr",
      canShowOriginal: false,
    });
  });

  it("names the original language in that language", () => {
    expect(sourceLanguageName("fr")).toBe("Français");
    expect(sourceLanguageName("en-US")).toBe("English");
    expect(sourceLanguageName("es")).toBe("ES");
  });
});

describe("contentIndexing", () => {
  it("keeps the previous behaviour without a state", () => {
    expect(contentIndexing(null, "en")).toEqual({ noIndex: false, alternateLocales: ["fr", "en"] });
  });

  it("indexes the original with every language", () => {
    const state = parseContentTranslation({ locale: "fr", source_locale: "fr", translated: false });
    expect(contentIndexing(state, "fr")).toEqual({ noIndex: false, alternateLocales: ["fr", "en"] });
  });

  it("does not index an untranslated page served in another language", () => {
    const state = parseContentTranslation({ locale: "en", source_locale: "fr", translated: false });
    expect(contentIndexing(state, "en")).toEqual({ noIndex: true, alternateLocales: [] });
  });

  it("links a translated page to its original", () => {
    const state = parseContentTranslation(translated);
    expect(contentIndexing(state, "en")).toEqual({ noIndex: false, alternateLocales: ["fr", "en"] });
    const fromEnglish = parseContentTranslation({ ...translated, locale: "fr", source_locale: "en" });
    expect(contentIndexing(fromEnglish, "fr")).toEqual({ noIndex: false, alternateLocales: ["fr", "en"] });
  });
});
