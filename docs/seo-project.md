# SEO Architecture Documentation: Static HTML Pre-Rendering & Dynamic Metadata PipelineExecutive SummaryStandard Client-Side Rendered (CSR)
React single-page applications present an empty HTML shell (<div id="root"></div>) to search crawlers. Because Surfe Diem hosts a database of 2,500+ highly indexable, localized paths (2,000 surf spots and 500 buoys) using react-router-dom slug navigation, we are implementing a data-driven build-time injection pipeline. This eliminates heavy headless browser rendering (which crashes on massive site structures) and delivers fast, search-optimized static HTML files containing custom metadata and canonical anchors straight to Googlebot.Technical 

Workflow Matrix[ Git Push / Trigger ] ──> [ Render.com Build Pipeline ]
```
                                  │
                                  ▼
                          1. Run `vite build`
                                  │
                                  ▼
                     2. Execute `node prerender.js`
                          ├── Fetch Cached Python API Slugs (Spots/Buoys)
                          ├── Generate Static HTML Folder Directories
                          └── Inject Dynamic SEO, OpenGraph & Canonical Tags
                                  │
                                  ▼
                     3. Write Unified `sitemap.xml`
                                  │
                                  ▼
```
[ Render Deployment ] ──> Serves Static Pre-rendered Shells to Search Crawlers

## Source Code Core Implementation
A. Build Injections Script (prerender.js)Saved in the project root directory. It runs asynchronously after Vite compiles the distribution assets.javascriptimport fs from 'fs';

```javascript
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');

const API_SPOTS_URL = 'https://surfe-diem.com'; 
const API_BUOYS_URL = 'https://surfe-diem.com';

async function run() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.error('Build template index.html missing! Run vite build first.');
    process.exit(1);
  }

  const rawTemplate = fs.readFileSync(TEMPLATE_PATH, 'utf-8');

  try {
    console.log('Fetching slugs from Python API telemetry cache...');
    const [spotsRes, buoysRes] = await Promise.all([
      fetch(API_SPOTS_URL).then(res => res.json()),
      fetch(API_BUOYS_URL).then(res => res.json())
    ]);

    const routes = [
      { path: '', title: 'Surfe Diem - Free Surf Conditions for the Community', desc: 'Real-time surf forecasting, ocean tracking tools, and live data telemetry.' },
      { path: 'about', title: 'About Us | Surfe Diem', desc: 'Learn about the open-source community surf tools driving Surfe Diem.' },
      { path: 'map', title: 'Global Surf Spot & Buoy Map | Surfe Diem', desc: 'Interactive live radar tracking map for tracking global ocean swells.' },
      
      ...spotsRes.map(spot => ({
        path: `location/${spot.slug}`,
        title: `${spot.name} Surf Forecast & Swell Conditions | Surfe Diem`,
        desc: `Real-time surf reports, wind arrays, wave telemetry, and tide forecasts for ${spot.name}. 100% free with no ads.`
      })),
      
      ...buoysRes.map(buoy => ({
        path: `location/${buoy.slug}`, 
        title: `NOAA Buoy ${buoy.name || buoy.slug} Marine Data Tracking | Surfe Diem`,
        desc: `Live offshore buoy wave periods, primary heights, and water temperature arrays for buoy station ${buoy.slug}.`
      }))
    ];

    console.log(`Compiling HTML shells for ${routes.length} static target endpoints...`);

    for (const route of routes) {
      const targetDir = route.path ? path.join(DIST_DIR, route.path) : DIST_DIR;
      if (route.path) fs.mkdirSync(targetDir, { recursive: true });

      const SEO_TAGS = `
        <title>${route.title}</title>
        <meta name="description" content="${route.desc}">
        <link rel="canonical" href="https://surfe-diem.com{route.path}">
        <meta property="og:title" content="${route.title}">
        <meta property="og:description" content="${route.desc}">
        <meta property="og:url" content="https://surfe-diem.com{route.path}">
      `;

      let customizedHtml = rawTemplate.replace(/<title>.*?<\/title>/, '');
      customizedHtml = customizedHtml.replace('<head>', `<head>${SEO_TAGS}`);

      if (route.path) {
        fs.writeFileSync(path.join(targetDir, 'index.html'), customizedHtml);
      }
    }

    console.log('Assembling fresh sitemap xml structure...');
    let sitemapEntries = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://sitemaps.org">\n';
    routes.forEach(route => {
      sitemapEntries += `  <url>\n    <loc>https://surfe-diem.com{route.path}</loc>\n    <changefreq>daily</changefreq>\n  </url>\n`;
    });
    sitemapEntries += '</urlset>';
    fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapEntries);

    console.log('SEO compilation complete. Sitemap generated seamlessly.');
  } catch (error) {
    console.error('Pipeline process failure compilation halted:', error);
    process.exit(1);
  }
}

run();
```

B. Pipeline Lifecycle Configuration (package.json)Integrate the execution layer straight into the deployment

```json
"scripts": {
  "dev": "vite",
  "build": "vite build && node prerender.js",
  "preview": "vite preview"
}
```

## Infrastructure Routing Rules

(Render.com Static Hosting)To ensure clean routing architecture without appending .html fragments across the browser bar, confirm your rewrite rules inside the Render Dashboard Settings:Source: /*Destination: /index.htmlAction: RewriteOperational Note: Render checks your physical file structure first. When Googlebot requests /location/linda-mar, Render catches the pre-rendered /dist/location/linda-mar/index.html folder root file and displays it. When an actual customer uses standard frontend app navigation, the virtual single-page React router continues handling page switches instantly in the client container.

## Post-Deployment Verification Protocols
Run this checklist to verify production builds are running as intended:Curl Request Validation: Execute the following terminal request to verify the metadata shell loads before JavaScript initialization

```bash
curl -s https://surfe-diem.com | grep "<title>"
```

(Pass condition: Returns your target location surf title instead of the catch-all homepage baseline string).Sitemap Accessibility: Confirm you can open https://surfe-diem.com in your browser and see clean structural tags listing all 2,500+ slug records.Google Search Console Registration: Submit sitemap.xml directly within the Google Search Console dashboard profile to fast-track indexing across your entire spot catalog.