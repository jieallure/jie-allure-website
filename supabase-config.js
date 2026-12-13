// Public frontend configuration. The publishable key is designed for browser use.
// Never put a Supabase secret/service_role key in this file.
window.JIE_ALLURE_SUPABASE = Object.freeze({
  url: "https://hxxvdkvklptbxxrzfcyg.supabase.co",
  publishableKey: "sb_publishable_CnhqXf6d7Tn1vQTbMHKSzw_z0DlsxyR"
});

// Request only the public fields used by the storefront. Server-side grants
// remain necessary even when the client requests a narrow projection.
async function readPublishedRows(table, code) {
  const {url, publishableKey} = window.JIE_ALLURE_SUPABASE;
  const products = table === 'products';
  const endpoint = new URL('/rest/v1/' + (products ? 'public_catalog_products' : 'looks'), url);
  const shops = ['shopee', 'tokopedia', 'tiktok_shop'];
  const fields = ['affiliate_url', 'product_url', 'stock_status'];
  const select = products
    ? ['id','code','name','brand','category','category_label','price_idr','list_price_idr',
       'status','image_url','description','sizes','gallery','is_published']
    : ['id','edition','title','source','description','image_url','publication_status','detail_url','is_published'];
  if (products) {
    for (const shop of shops) {
      for (const field of fields) select.push(shop + '_' + field + ':marketplaces->' + shop + '->>' + field);
    }
    if (code) endpoint.searchParams.set('code', 'eq.' + code);
  } else {
    endpoint.searchParams.set('publication_status', 'eq.ready');
  }
  endpoint.searchParams.set('select', select.join(','));
  endpoint.searchParams.set('is_published', 'eq.true');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(endpoint, {
      headers: {apikey: publishableKey}, signal: controller.signal, cache: 'no-store'
    });
    if (!response.ok) throw new Error('Supabase HTTP ' + response.status);
    const rows = (await response.json()).filter(row => row.is_published === true);
    if (products) {
      for (const row of rows) {
        row.marketplaces = {};
        for (const shop of shops) {
          row.marketplaces[shop] = Object.fromEntries(fields.map(field => [field, row[shop + '_' + field]]));
        }
      }
    }
    return rows;
  } finally {
    clearTimeout(timer);
  }
}
