import type { Book } from '../data/books';

export const SITE_URL = 'https://www.vanyastolarski.fr';
export const SITE_NAME = 'Vanya Stolarski';
export const DEFAULT_OG_IMAGE = '/assets/covers/Cover_TLL.webp';
export const DEFAULT_OG_IMAGE_ALT = 'Romans et illustrations de Vanya Stolarski';
export const publicPaths = ['/', '/livres', '/tarifs', '/galerie', '/reviews', '/citations', '/coll-libris'];

export const canonicalUrl = (path: string) => {
  const pathname = new URL(path, SITE_URL).pathname.replace(/\/+$/, '') || '/';
  return `${SITE_URL}${pathname}`;
};

// Reuse editorial content verbatim; shorten only at a word boundary.
export const excerpt = (text: string, limit = 160) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const end = clean.lastIndexOf(' ', limit - 1);
  return `${clean.slice(0, end > 0 ? end : limit - 1).trimEnd()}…`;
};

export const normalizeIsbn = (value?: string): string | undefined => {
  if (!value) return undefined;
  const digits = value.replace(/[^0-9Xx]/g, '');
  if (digits.length === 10 || digits.length === 13) return digits;
  return undefined;
};

const parseEuroPrice = (value?: string): string | undefined => {
  if (!value) return undefined;
  const match = value.match(/(\d+(?:[.,]\d{1,2})?)/);
  return match ? match[1].replace(',', '.') : undefined;
};

const bookFormatUri = (format?: string): string | undefined => {
  if (!format) return undefined;
  const lower = format.toLowerCase();
  if (lower.includes('reli')) return 'https://schema.org/Hardcover';
  if (lower.includes('broch')) return 'https://schema.org/Paperback';
  return undefined;
};

export const bookSeoTitle = (book: Book) =>
  `${book.identity.title}${/^tome\s/i.test(book.identity.tome) ? ` — ${book.identity.tome}` : ''} | Roman de ${SITE_NAME}`;

export const bookDescription = (book: Book) => {
  const summary = book.narrative.longDescription || book.narrative.shortDescription || book.narrative.hook;
  const volume = /^tome\s/i.test(book.identity.tome) ? `, ${book.identity.tome}` : '';
  return excerpt(`${book.identity.title}${volume} de ${SITE_NAME} : ${summary}`);
};

export const bookStructuredData = (book: Book) => {
  const canonical = canonicalUrl(`/livres/${book.slug}`);
  const fullSummary = book.narrative.longDescription || book.narrative.shortDescription || book.narrative.hook;
  const shortAbstract = book.narrative.hook || book.narrative.shortDescription;
  const primaryIsbn = normalizeIsbn(book.publishing.defaultIsbn);
  const year = /^\d{4}$/.test(book.publishing.releaseDate.trim()) ? book.publishing.releaseDate.trim() : undefined;
  const namedSeries =
    book.identity.saga ||
    (book.identity.series && !/^(duologie|one-shot|roman)/i.test(book.identity.series)
      ? book.identity.series
      : undefined);

  const externalUrls = (book.links.purchase ?? [])
    .map((link) => link.href)
    .filter((href) => /^https?:\/\//i.test(href));

  const workExamples = book.media.editions
    .map((edition) => {
      const editionIsbn = normalizeIsbn(edition.publishing?.isbn);
      const format = bookFormatUri(edition.publishing?.format ?? edition.label);
      const price = parseEuroPrice(edition.publishing?.price);
      const editionUrl = edition.links?.purchase?.[0]?.href ?? externalUrls[0];
      if (!editionIsbn && !format && !price) return null;
      return {
        '@type': 'Book',
        name: `${book.identity.title} (${edition.label})`,
        bookEdition: edition.label,
        inLanguage: 'fr',
        ...(format ? { bookFormat: format } : {}),
        ...(editionIsbn ? { isbn: editionIsbn } : {}),
        ...(edition.publishing?.pages ? { numberOfPages: edition.publishing.pages } : {}),
        ...(edition.media.src ? { image: new URL(edition.media.src, SITE_URL).href } : {}),
        ...(price
          ? {
              offers: {
                '@type': 'Offer',
                price,
                priceCurrency: 'EUR',
                ...(editionUrl ? { url: editionUrl } : {}),
              },
            }
          : {}),
      };
    })
    .filter(Boolean);

  return {
    '@type': 'Book',
    '@id': `${canonical}#book`,
    name: book.identity.title,
    alternateName: `${book.identity.title} — ${book.identity.tome}`,
    url: canonical,
    author: { '@id': `${SITE_URL}/#author` },
    inLanguage: 'fr',
    genre: book.identity.genres,
    description: fullSummary,
    ...(shortAbstract && shortAbstract !== fullSummary ? { abstract: shortAbstract } : {}),
    ...(book.publishing.pages ? { numberOfPages: book.publishing.pages } : {}),
    ...(year ? { datePublished: year } : {}),
    ...(primaryIsbn ? { isbn: primaryIsbn } : {}),
    ...(namedSeries ? { isPartOf: { '@type': 'BookSeries', name: namedSeries } } : {}),
    ...(book.media.cover.src ? { image: new URL(book.media.cover.src, SITE_URL).href } : {}),
    ...(externalUrls.length > 0 ? { sameAs: externalUrls } : {}),
    ...(workExamples.length > 0 ? { workExample: workExamples } : {}),
  };
};

// Escape HTML-sensitive characters even in CMS-provided strings.
export const serializeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

export const escapeXml = (value: string) => value.replace(/[<>&"']/g, char =>
  ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[char]!);
