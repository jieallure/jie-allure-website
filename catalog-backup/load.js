// Only called after the public Supabase read fails. A successful empty result wins.
export async function publishedProducts() {
  const response = await fetch('./products.json', {cache: 'no-store'});
  if (!response.ok) throw new Error('Catalog backup unavailable');
  const {products, backup_images = {}} = await response.json();
  const local = src => Object.hasOwn(backup_images, src) ? backup_images[src] : src;
  // Match the public projection. Studio metadata must not change the fallback UI.
  return products.filter(p => p?.is_published === true).map(p => {
    const gallery = (p.gallery || []).filter(item => item?.src)
      .map(item => ({...item, src: local(item.src)}));
    return {
      id: p.id, code: p.code, name: p.name, brand: p.brand, category: p.category,
      category_label: p.category_label, price_idr: p.price_idr, list_price_idr: p.list_price_idr,
      status: p.status, description: p.description, sizes: p.sizes,
      marketplaces: p.marketplaces, image_url: local(p.image_url) || gallery[0]?.src || '',
      gallery, is_published: true
    };
  });
}
