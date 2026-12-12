import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// Public pages may be indexed; dashboards, inbox and API never.
// '$' and the trailing slash keep the public /artists/* and /labels/* pages indexable.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/artist$', '/artist/', '/label$', '/label/', '/organizer', '/inbox', '/api/'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
