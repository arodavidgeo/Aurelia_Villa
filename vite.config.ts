import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const siteUrl = 'https://www.villaaurelia.in/';

// https://vitejs.dev/config/
export default defineConfig({
  appType: 'mpa', // Unknown paths should return 404, including in local preview.
  plugins: [
    react(),
    {
      name: 'verify-production-urls',
      apply: 'build',
      writeBundle({ dir }, bundle) {
        if (!dir || !bundle['index.html']) return; // Skip the unit test library build.
        const read = (file: string) => readFileSync(join(dir, file), 'utf8');
        const html = read('index.html');
        const sitemap = read('sitemap.xml');
        const robots = read('robots.txt');
        const schema = JSON.parse(html.split('<script type="application/ld+json">')[1].split('</script>')[0]);
        const pages = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)];
        const images = [...sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g)];
        if (html.match(/rel="canonical"/g)?.length !== 1 ||
            !html.includes(`rel="canonical" href="${siteUrl}"`) ||
            !html.includes(`property="og:url" content="${siteUrl}"`) ||
            schema.url !== siteUrl || !schema.image.startsWith(siteUrl) || !schema.logo.startsWith(siteUrl) ||
            !html.includes(`property="og:image" content="${schema.image}"`) ||
            !html.includes(`name="twitter:image" content="${schema.image}"`) ||
            pages.length !== 1 || pages[0][1] !== siteUrl ||
            images.some(([, url]) => !url.startsWith(siteUrl)) ||
            !robots.includes(`Sitemap: ${siteUrl}sitemap.xml`)) {
          this.error(`Check homepage, sitemap and robots URLs against ${siteUrl}`);
        }
      },
    },
  ],
  server: {
    port: 3000,
    open: false,
  },
});

