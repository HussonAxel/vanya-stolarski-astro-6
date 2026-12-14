import type { APIRoute } from 'astro';
import { getBookSlugsContent } from '../lib/content';
import { canonicalUrl, escapeXml, publicPaths } from '../lib/seo';

// SSR keeps the sitemap aligned with published Sanity books, without a rebuild.
export const GET: APIRoute = async () => {
  const bookSlugs = await getBookSlugsContent();
  const entries = new Map<string, string | undefined>();
  for (const path of publicPaths) entries.set(path, undefined);
  for (const book of bookSlugs) entries.set(`/livres/${book.slug}`, book.updatedAt);

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...entries]
    .map(([path, lastmod]) => {
      const loc = `<loc>${escapeXml(canonicalUrl(path))}</loc>`;
      const mod = lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : '';
      return `<url>${loc}${mod}</url>`;
    })
    .join('')}</urlset>`;

  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
