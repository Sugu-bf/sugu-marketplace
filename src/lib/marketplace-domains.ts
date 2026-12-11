/** The old hosts remain valid inputs while existing links and R2 objects are in use. */
export const CDN_HOST = "cdn.feredia.com";
export const LEGACY_CDN_HOST = "cdn.sugu.pro";

const legacyHosts = new Map([
  ["sugu.pro", "feredia.com"],
  ["www.sugu.pro", "feredia.com"],
  ["zk47m.sugu.pro", "zk47m.feredia.com"],
  ["pro.sugu.pro", "pro.feredia.com"],
  ["pro-zk47m.sugu.pro", "pro-zk47m.feredia.com"],
  [LEGACY_CDN_HOST, CDN_HOST],
]);

/** Change only the origin. Keep encoded paths, query order and fragments intact. */
export function marketplaceUrl(value: string): string {
  const origin = /^(?:https?:)?\/\/([a-z0-9.-]+)(?=[/?#]|$)/i.exec(value);
  if (!origin) return value;
  const host = legacyHosts.get(origin[1].toLowerCase());
  if (!host || /[?&](?:amp;)?(?:signature|x-amz-signature|token)=/i.test(value)) return value;
  return "https://" + host + value.slice(origin[0].length);
}

/** Public text and business contacts only. Do not apply to account identities. */
export function marketplaceCopy(value: string): string {
  return value
    .replace(/(^|[\s"'>=(])((?:https?:)?\/\/[^\s"'<>]+)/gi, (_, prefix, url) => prefix + marketplaceUrl(url))
    .replace(/(^|[\s"'>(:]|mailto:)(contact|support|fraude|dpo)@sugu\.pro(?![\w-]|\.[\w-])/gi, "$1$2@feredia.com")
    .replace(/(^|[\s"'>(])([a-z0-9.-]*sugu\.pro)(?=$|[\s<"')/,!?]|\.(?:\s|$))/gi,
      (_, prefix, host) => prefix + (legacyHosts.get(host.toLowerCase()) ?? host));
}

// The same API also serves accounts and payments. Never rewrite arbitrary strings,
// email addresses, credentials, external URLs or payment return URLs in those responses.
const displayUrl = /^(?:url|href|share_url|referral_link|cta_url|(?:\w+_)?(?:image|icon|logo|cover|avatar|thumbnail|thumb|photo|banner)(?:_url)?)$/;
const description = /^(?:description_html|description|short_description)$/;

export function parseMarketplaceJson(text: string, editorial = false): unknown {
  if (!/sugu\.pro/i.test(text)) return JSON.parse(text);

  return JSON.parse(text, (key, value: unknown) => {
    if (typeof value !== "string" || !/sugu\.pro/i.test(value)) return value;
    if (editorial || description.test(key)) return marketplaceCopy(value);
    return displayUrl.test(key) ? marketplaceUrl(value) : value;
  });
}

/** Fetches outside the shared API client that only return public editorial content. */
export async function readPublicContent<T>(response: Response): Promise<T> {
  return parseMarketplaceJson(await response.text(), true) as T;
}
