import { db, getPublicSettings } from './db.ts';
import { escapeHtml, safeJsonLd } from './security.ts';

export interface RouteMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
  ogType?: 'website' | 'article';
  jsonLd?: Record<string, unknown>;
}

const STATIC_ROUTES: Record<string, Omit<RouteMeta, 'jsonLd'>> = {
  '/': {
    title: 'JUGNOO A RAY OF HOPE — Independent Christian Ministry | Lahore, Pakistan',
    description:
      'Independent Christian ministry led by Pastor Mushtaq Afzal Bhatti in Lahore, Pakistan. Share Faith, Serve People, Bring Hope through preaching, worship, prayer, and service.',
    canonicalPath: '/',
  },
  '/about-pastor/': {
    title: 'About Pastor Mushtaq Afzal Bhatti — JUGNOO A RAY OF HOPE',
    description:
      'Learn about Pastor Mushtaq Afzal Bhatti, an independent Christian minister based in Lahore, Pakistan, serving across different churches and locations.',
    canonicalPath: '/about-pastor/',
  },
  '/ministry/': {
    title: 'Ministry — JUGNOO A RAY OF HOPE',
    description:
      'Explore the independent Christian ministry of JUGNOO A RAY OF HOPE: Bible preaching, worship, prayer gatherings, church visits, and community service.',
    canonicalPath: '/ministry/',
  },
  '/messages/': {
    title: 'Messages & Videos — JUGNOO A RAY OF HOPE',
    description:
      'Watch and read published Bible messages, sermons, worship, and prayer recordings shared by Pastor Mushtaq Afzal Bhatti.',
    canonicalPath: '/messages/',
  },
  '/gallery/': {
    title: 'Photo Gallery — JUGNOO A RAY OF HOPE',
    description:
      'Browse real ministry photographs uploaded by JUGNOO A RAY OF HOPE from church visits, worship, prayer gatherings, and community service.',
    canonicalPath: '/gallery/',
  },
  '/updates/': {
    title: 'Daily Updates — JUGNOO A RAY OF HOPE',
    description:
      'Read verified daily updates and announcements shared directly by Pastor Mushtaq Afzal Bhatti and JUGNOO A RAY OF HOPE.',
    canonicalPath: '/updates/',
  },
  '/events/': {
    title: 'Events — JUGNOO A RAY OF HOPE',
    description:
      'View upcoming, completed, and cancelled Christian ministry events, church visits, worship services, and prayer meetings.',
    canonicalPath: '/events/',
  },
  '/help/': {
    title: 'Help & Community Service — JUGNOO A RAY OF HOPE',
    description:
      'Learn about community service updates from JUGNOO A RAY OF HOPE in Lahore, Pakistan, or send a private inquiry.',
    canonicalPath: '/help/',
  },
  '/prayer-request/': {
    title: 'Private Prayer Request — JUGNOO A RAY OF HOPE',
    description:
      'Send a private, confidential prayer request directly to Pastor Mushtaq Afzal Bhatti at JUGNOO A RAY OF HOPE. Requests are never published publicly.',
    canonicalPath: '/prayer-request/',
  },
  '/invite-pastor/': {
    title: 'Invite Pastor — JUGNOO A RAY OF HOPE',
    description:
      'Invite Pastor Mushtaq Afzal Bhatti for Bible preaching, worship services, prayer meetings, church programs, and special Christian events.',
    canonicalPath: '/invite-pastor/',
  },
  '/contact/': {
    title: 'Contact — JUGNOO A RAY OF HOPE | Lahore, Pakistan',
    description:
      'Contact JUGNOO A RAY OF HOPE and Pastor Mushtaq Afzal Bhatti in Lahore, Pakistan by phone or private contact form.',
    canonicalPath: '/contact/',
  },
  '/privacy-policy/': {
    title: 'Privacy Policy — JUGNOO A RAY OF HOPE',
    description:
      'Read how JUGNOO A RAY OF HOPE protects private prayer requests, pastor invitations, contact messages, and visitor information.',
    canonicalPath: '/privacy-policy/',
  },
};

export function normalizePathname(pathname: string): string {
  const clean = pathname.split('?')[0] || '/';
  if (clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}

export function resolveRouteMeta(pathname: string, baseUrl: string): RouteMeta {
  const normalized = normalizePathname(pathname);
  const settings = getPublicSettings();

  if (normalized.startsWith('/admin/')) {
    return {
      title: 'Admin Dashboard — JUGNOO A RAY OF HOPE',
      description: 'Private administration portal for JUGNOO A RAY OF HOPE.',
      canonicalPath: '/admin/',
      robots: 'noindex, nofollow, noarchive',
    };
  }

  // Dynamic Message detail page
  if (normalized.startsWith('/messages/') && normalized !== '/messages/') {
    const slug = normalized.slice('/messages/'.length, -1);
    if (slug && !slug.includes('/')) {
      const row = db
        .prepare(
          `SELECT title, description, published_date, category, bible_reference
           FROM video_messages WHERE slug = ? AND status = 'published'`
        )
        .get(slug) as
        | {
            title: string;
            description: string;
            published_date: string;
            category: string;
            bible_reference: string;
          }
        | undefined;
      if (row) {
        const desc = (
          row.description ||
          `${row.category} shared by Pastor Mushtaq Afzal Bhatti — JUGNOO A RAY OF HOPE.`
        ).slice(0, 158);
        return {
          title: `${row.title} — JUGNOO A RAY OF HOPE`,
          description: desc,
          canonicalPath: `/messages/${slug}/`,
          ogType: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: row.title,
            datePublished: row.published_date,
            author: {
              '@type': 'Person',
              name: 'Pastor Mushtaq Afzal Bhatti',
            },
            publisher: {
              '@type': 'Organization',
              name: settings.brand_name,
            },
            url: `${baseUrl}/messages/${slug}/`,
          },
        };
      }
    }
  }

  // Dynamic Daily Update detail page
  if (normalized.startsWith('/updates/') && normalized !== '/updates/') {
    const slug = normalized.slice('/updates/'.length, -1);
    if (slug && !slug.includes('/')) {
      const row = db
        .prepare(
          `SELECT title, content, update_date
           FROM daily_updates WHERE slug = ? AND status = 'published'`
        )
        .get(slug) as { title: string; content: string; update_date: string } | undefined;
      if (row) {
        return {
          title: `${row.title} — Daily Updates — JUGNOO A RAY OF HOPE`,
          description: row.content.slice(0, 158),
          canonicalPath: `/updates/${slug}/`,
          ogType: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: row.title,
            datePublished: row.update_date,
            author: {
              '@type': 'Person',
              name: 'Pastor Mushtaq Afzal Bhatti',
            },
            url: `${baseUrl}/updates/${slug}/`,
          },
        };
      }
    }
  }

  const staticMeta = STATIC_ROUTES[normalized];
  if (staticMeta) {
    // Only include verified facts in JSON-LD (no invented street address, charity status, or ratings)
    const jsonLd: Record<string, unknown> =
      normalized === '/about-pastor/'
        ? {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: 'Pastor Mushtaq Afzal Bhatti',
            jobTitle: 'Independent Christian Minister',
            homeLocation: {
              '@type': 'City',
              name: 'Lahore, Pakistan',
            },
            affiliation: {
              '@type': 'Organization',
              name: settings.brand_name,
              url: baseUrl,
            },
          }
        : {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: settings.brand_name,
            slogan: settings.tagline,
            description:
              'Independent Christian ministry led by Pastor Mushtaq Afzal Bhatti based in Lahore, Pakistan.',
            url: `${baseUrl}${staticMeta.canonicalPath}`,
            founder: {
              '@type': 'Person',
              name: 'Pastor Mushtaq Afzal Bhatti',
            },
            areaServed: 'Lahore, Pakistan',
            ...(settings.phones.length > 0
              ? { telephone: settings.phones.map((p) => p.display) }
              : {}),
            ...(settings.verified_email ? { email: settings.verified_email } : {}),
          };

    return { ...staticMeta, ogType: 'website', jsonLd };
  }

  return {
    title: 'Page Not Found — JUGNOO A RAY OF HOPE',
    description: 'The requested page could not be found on JUGNOO A RAY OF HOPE.',
    canonicalPath: normalized,
    robots: 'noindex, nofollow',
  };
}

export function injectMetaIntoHtml(template: string, pathname: string, baseUrl: string): string {
  const meta = resolveRouteMeta(pathname, baseUrl);
  const canonicalUrl = `${baseUrl}${meta.canonicalPath}`;
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeOgImage = escapeHtml(
    `${baseUrl}/assets/aistudio/JUGNOO__A_Ray_of_Hope_Poster_15087118.png`
  );

  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/,
    `<meta property="og:type" content="${meta.ogType || 'website'}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/,
    `<meta property="og:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  const extraHeadParts = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
  ];
  if (meta.robots) {
    extraHeadParts.push(`<meta name="robots" content="${escapeHtml(meta.robots)}" />`);
  }
  if (meta.jsonLd) {
    extraHeadParts.push(`<script type="application/ld+json">${safeJsonLd(meta.jsonLd)}</script>`);
  }

  html = html.replace('<!--APP_META_HEAD-->', extraHeadParts.join('\n    '));
  return html;
}

export const PUBLIC_STATIC_PATHS = Object.keys(STATIC_ROUTES);
