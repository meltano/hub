// Shared helpers for per-page SEO metadata (canonical URL, description,
// Open Graph and Twitter card tags). Use from a component's metaInfo().

export const SITE_URL = "https://hub.meltano.com";
export const SITE_NAME = "Meltano Hub";
export const DEFAULT_DESCRIPTION =
  "Meltano Hub is the central place to discover Meltano plugins: extractors, loaders, " +
  "mappers, utilities and other connectors for your data stack.";
export const DEFAULT_IMAGE = `${SITE_URL}/assets/meltano-hub-og.png`;

// Ensure a site path starts and ends with a slash, matching how pages are served.
export function normalizePath(path = "/") {
  let p = path.split(/[?#]/)[0];
  if (!p.startsWith("/")) p = `/${p}`;
  if (!p.endsWith("/")) p = `${p}/`;
  return p;
}

// Collapse whitespace/markdown-ish noise and trim to a search-friendly length.
export function cleanDescription(text, maxLength = 155) {
  if (!text) return DEFAULT_DESCRIPTION;
  const plain = String(text)
    .replace(/<[^>]*>/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return DEFAULT_DESCRIPTION;
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).replace(/\s+\S*$/, "")}…`;
}

export function seoMeta({ title, description, path, image, extraMeta = [] }) {
  const url = `${SITE_URL}${normalizePath(path)}`;
  const desc = cleanDescription(description);
  const fullTitle = title ? `${title} - ${SITE_NAME}` : SITE_NAME;
  const img = image || DEFAULT_IMAGE;
  return {
    title,
    meta: [
      { key: "description", name: "description", content: desc },
      { key: "og:type", property: "og:type", content: "website" },
      { key: "og:site_name", property: "og:site_name", content: SITE_NAME },
      { key: "og:title", property: "og:title", content: fullTitle },
      { key: "og:description", property: "og:description", content: desc },
      { key: "og:url", property: "og:url", content: url },
      { key: "og:image", property: "og:image", content: img },
      { key: "twitter:card", name: "twitter:card", content: "summary" },
      { key: "twitter:site", name: "twitter:site", content: "@meltanodata" },
      { key: "twitter:title", name: "twitter:title", content: fullTitle },
      {
        key: "twitter:description",
        name: "twitter:description",
        content: desc,
      },
      { key: "twitter:image", name: "twitter:image", content: img },
      ...extraMeta,
    ],
    link: [{ key: "canonical", rel: "canonical", href: url }],
  };
}
