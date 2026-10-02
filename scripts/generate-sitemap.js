import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Supabase configuration - these should be in environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

const supabase = createClient(supabaseUrl, supabaseKey);

const BASE_URL = 'https://shoptaani.store';

async function generateSitemap() {
  try {
    console.log('Fetching listings from Supabase...');
    const { data: listings, error } = await supabase
      .from('listings')
      .select('id, updated_at, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching listings:', error);
      throw error;
    }

    console.log(`Found ${listings?.length || 0} listings`);

    // Static pages
    const staticPages = [
      { url: '', changefreq: 'daily', priority: 1.0 },
      { url: '/stores', changefreq: 'daily', priority: 0.9 },
    ];

    // Dynamic listing pages
    const listingPages = (listings || []).map(listing => ({
      url: `/item/${listing.id}`,
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: listing.updated_at || listing.created_at,
    }));

    // Store pages (will need to fetch unique seller_ids)
    const { data: stores } = await supabase
      .from('listings')
      .select('seller_id')
      .not('seller_id', 'is', null);

    const uniqueSellerIds = [...new Set(stores?.map(s => s.seller_id) || [])];
    const storePages = uniqueSellerIds.map(sellerId => ({
      url: `/store/${sellerId}`,
      changefreq: 'weekly',
      priority: 0.8,
    }));

    const allPages = [...staticPages, ...listingPages, ...storePages];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages
  .map(
    page => `  <url>
    <loc>${BASE_URL}${page.url}</loc>
    ${page.lastmod ? `<lastmod>${new Date(page.lastmod).toISOString()}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

    const outputPath = join(__dirname, '..', 'public', 'sitemap.xml');
    writeFileSync(outputPath, sitemap);
    console.log(`✅ Sitemap generated at ${outputPath}`);
    console.log(`   Total URLs: ${allPages.length}`);
  } catch (error) {
    console.error('❌ Error generating sitemap:', error);
    process.exit(1);
  }
}

generateSitemap();
