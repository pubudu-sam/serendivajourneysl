import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Change `site` to the live domain before launch (used for the sitemap and social tags).
export default defineConfig({
  site: 'https://serendivajourneys.com',
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') && !page.includes('/thank-you') })],
  build: { format: 'directory' },
  image: { responsiveStyles: true },
});
