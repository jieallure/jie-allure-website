'use strict';
const $ = (selector) => document.querySelector(selector);
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const content = $('#content');
const thumbnails = JSON.parse($('#thumbnails').textContent);
const names = {
  outerwear: 'Outerwear',
  bottoms: 'Bottoms',
  shoes: 'Footwear',
  tops: 'Tops',
  bags: 'Bags',
  dresses: 'Dresses',
};
const descriptions = {
  outerwear: 'Jaket pilihan untuk melengkapi gaya sehari-hari.',
  bottoms: 'Pilihan bawahan dengan siluet santai.',
  shoes: 'Pilihan sepatu untuk melengkapi tampilanmu.',
};
const paths = {
  menu: 'M3 5h18M3 12h18M3 19h18',
  back: 'M20 12H4m7-7-7 7 7 7',
  search: 'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
  heart: 'M12 21 3 12C-3 5 6-1 12 6c6-7 15-1 9 6Z',
  outerwear: 'M9 3 5 5 1 10l4 3 2-2v10h10V11l2 2 4-3-4-5-4-2a3 3 0 0 1-6 0ZM12 6v15',
  bottoms: 'M6 2h12l3 20h-7l-2-14-2 14H3ZM6 5h12M12 2v3',
  shoes: 'M2 15c5-1 9-5 11-9 2 2 4 4 7 2l2 7v3H2zm0 0h20M11 9l2 2m-5 0 2 2',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  filter: 'M3 6h5m4 0h9M8 4h4v4H8zM3 17h10m4 0h4m-8-2h4v4h-4z',
  down: 'm6 9 6 6 6-6',
};
function icon(key) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>'
  );
}
function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
function link(href, text, cls) {
  const a = el('a', cls, text);
  a.href = href;
  return a;
}
function button(label, cls, run) {
  const b = el('button', cls);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.onclick = run;
  return b;
}
function urlFor(key) {
  return key ? './category.html?category=' + encodeURIComponent(key) : './catalog.html';
}
function label(key) {
  return names[key] || key.charAt(0).toUpperCase() + key.slice(1);
}
function empty(title, action = link(urlFor(), 'Lihat katalog')) {
  const box = el('div', 'empty');
  box.append(el('p', '', title), action);
  return box;
}
const menu = $('#menu'),
  nav = $('#navigation');
const detailPage = page === 'product';
menu.innerHTML = icon(detailPage ? 'back' : 'menu');
$('#search').innerHTML = icon('search');
function toggle(open) {
  nav.hidden = !open;
  menu.setAttribute('aria-expanded', String(open));
}
if (detailPage) {
  menu.removeAttribute('aria-expanded');
  menu.removeAttribute('aria-controls');
  menu.setAttribute('aria-label', 'Kembali');
  menu.onclick = () => {
    if (
      document.referrer &&
      new URL(document.referrer).origin === location.origin &&
      history.length > 1
    )
      history.back();
    else location.href = urlFor();
  };
} else {
  menu.onclick = () => toggle(nav.hidden);
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !nav.hidden) {
      toggle(false);
      menu.focus();
    }
  });
}

function readSaved() {
  try {
    return new Set(JSON.parse(localStorage.getItem('jie-favorites') || '[]'));
  } catch {
    return new Set();
  }
}
let saved = readSaved();
const favorites = params.get('saved') === '1' && page === 'catalog';
function heart(p) {
  const b = button('Favorit · ' + p.name, 'heart', () => {
    if (saved.has(p.code)) saved.delete(p.code);
    else saved.add(p.code);
    try {
      localStorage.setItem('jie-favorites', JSON.stringify([...saved]));
    } catch {
      alert('Browser tidak mengizinkan penyimpanan favorit.');
      saved = readSaved();
    }
    b.setAttribute('aria-pressed', saved.has(p.code));
    if (favorites) renderListing();
  });
  b.dataset.code = p.code;
  b.setAttribute('aria-pressed', saved.has(p.code));
  b.innerHTML = icon('heart');
  return b;
}
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  saved = readSaved();
  document
    .querySelectorAll('.heart')
    .forEach((b) => b.setAttribute('aria-pressed', saved.has(b.dataset.code)));
  if (favorites) renderListing();
});
const money = new Intl.NumberFormat('id-ID');
function price(p) {
  const box = el('div', 'price');
  if (p.price_idr != null) {
    box.append(el('strong', '', 'Rp' + money.format(p.price_idr)));
    if (p.list_price_idr > p.price_idr)
      box.append(el('del', '', 'Rp' + money.format(p.list_price_idr)));
  }
  return box;
}
function photo(src, alt, size) {
  const img = el('img');
  img.alt = alt;
  img.decoding = 'async';
  if (size) {
    img.loading = 'lazy';
    const variants = thumbnails[src];
    if (variants?.length) {
      img.sizes = size;
      img.srcset = variants.map((v) => v.src + ' ' + v.width + 'w').join(', ');
    }
  }
  img.onerror = () => {
    if (img.srcset) {
      img.removeAttribute('srcset');
      img.src = src;
    } else img.replaceWith(el('div', 'missing', 'Foto tidak tersedia'));
  };
  if (src) img.src = src;
  else return el('div', 'missing', 'Foto tidak tersedia');
  return img;
}
function card(p) {
  const box = el('article', 'card product-card');
  const a = link('./product.html?code=' + encodeURIComponent(p.code));
  a.append(
    photo(p.image_url || p.gallery?.[0]?.src, '', '(max-width:850px) 50vw, 320px'),
    el('small', '', p.code),
    el('h3', '', p.name),
    price(p),
  );
  box.append(a, heart(p));
  return box;
}
function collection(title, items, href) {
  const section = el('section', 'block');
  const row = el('div', 'row');
  row.append(el('h2', '', title), link(href, 'View All →'));
  const rail = el('div', 'rail');
  rail.append(...items.map(card));
  section.append(row, rail);
  return section;
}
let products = [],
  categories = [];
function home() {
  if (!products.length) {
    content.replaceChildren(el('p', 'empty', 'Belum ada produk terbit.'));
    loadLooks();
    return;
  }
  const section = el('section', 'block');
  const icons = el('div', 'categories');
  for (const key of [...categories, '']) {
    const a = link(urlFor(key));
    a.innerHTML = icon(Object.hasOwn(paths, key) ? key : 'grid');
    a.append(el('span', '', key ? label(key) : 'View All'));
    icons.append(a);
  }
  const title = el('h2', 'row', 'Shop by Category');
  section.append(title, icons);
  const grouped = [...products].sort(
    (a, b) => categories.indexOf(a.category) - categories.indexOf(b.category),
  );
  content.replaceChildren(section, collection('Curated Collections', grouped, urlFor()));
  loadLooks();
}
async function loadLooks() {
  let looks = [];
  try {
    looks = await readPublishedRows('looks');
  } catch {
    try {
      looks = (await (await fetch('./looks.json')).json()).looks;
    } catch {
      looks = [];
    }
  }
  const ready = looks.filter(
    (l) => l.is_published === true && l.publication_status === 'ready' && l.image_url,
  );
  if (ready.length) {
    const section = el('section', 'block');
    section.id = 'collections';
    const rail = el('div', 'rail');
    for (const look of ready) {
      const a = link('./outfit.html?look=' + encodeURIComponent(look.id));
      a.append(photo(look.image_url, look.title, '360px'), el('h3', '', look.title));
      rail.append(a);
    }
    section.append(el('h2', 'row', 'Lookbook'), rail);
    content.append(section);
    nav.append(link('#collections', 'Lookbook'));
  }
  if (location.hash === '#collections') {
    if (ready.length) $('#collections').scrollIntoView();
    else location.replace(urlFor());
  }
}
function choice(kind, options) {
  const wrap = el('label');
  const caption = el('span');
  const select = el('select');
  select.id = kind;
  select.setAttribute('aria-label', kind === 'sort' ? 'Urutkan' : 'Filter harga');
  for (const [key, text] of Object.entries(options)) select.add(new Option(text, key));
  function update() {
    caption.textContent = options[select.value];
    renderListing();
  }
  select.onchange = update;
  caption.textContent = options[select.value];
  wrap.innerHTML = kind === 'filter' ? icon('filter') : '';
  wrap.append(caption, select);
  if (kind === 'sort') wrap.insertAdjacentHTML('beforeend', icon('down'));
  return wrap;
}
const category = page === 'category' ? params.get('category') : '';
function listing() {
  if (page === 'category' && !categories.includes(category)) {
    content.replaceChildren(empty('Kategori tidak tersedia.'));
    return;
  }
  content.replaceChildren();
  const title = category ? label(category) : favorites ? 'Favorit' : 'Catalog';
  document.title = title + ' — JIE ALLURE';
  const intro = el('div', category ? 'banner' : 'intro');
  if (category) {
    const crumb = el('div', 'breadcrumb');
    crumb.append(link(urlFor(), 'Catalog'), '　›　', title);
    content.append(crumb);
    intro.append(photo(products.find((p) => p.category === category).image_url, '', '360px'));
  }
  intro.append(el('h1', '', title));
  if (!favorites)
    intro.append(
      el(
        'p',
        '',
        category
          ? descriptions[category] || 'Koleksi pilihan JIE ALLURE.'
          : 'Explore our curated fashion collections.',
      ),
    );
  const search = el('label', 'find');
  search.innerHTML = icon('search');
  const input = el('input');
  input.id = 'searchInput';
  input.type = 'search';
  input.placeholder = category ? 'Cari di ' + title + '…' : 'Cari nama, merek, atau kode produk…';
  input.setAttribute('aria-label', input.placeholder);
  input.oninput = renderListing;
  search.append(input);
  const tools = el('div', 'tools');
  const density = button('Perbesar kartu produk', 'density', () => {
    const large = $('#productGrid').classList.toggle('large');
    density.setAttribute('aria-pressed', large);
    density.setAttribute('aria-label', large ? 'Perkecil kartu produk' : 'Perbesar kartu produk');
    renderListing();
  });
  density.innerHTML = icon('grid');
  tools.append(
    choice('filter', { all: 'Filter', lower: '< Rp150rb', mid: 'Rp150–200rb', upper: '> Rp200rb' }),
    choice('sort', {
      default: 'Urutkan',
      up: 'Harga terendah',
      down: 'Harga tertinggi',
      name: 'Nama A–Z',
    }),
    density,
  );
  content.append(intro, search, tools);
  if (!favorites && !category) {
    const tabs = el('div', 'tabs');
    const all = link(urlFor(), 'All');
    all.setAttribute('aria-current', 'page');
    tabs.append(all, ...categories.map((key) => link(urlFor(key), label(key))));
    content.append(tabs);
  }
  const count = el('p', 'count');
  count.setAttribute('role', 'status');
  const grid = el('div', 'grid');
  grid.id = 'productGrid';
  content.append(count, grid);
  renderListing();
  if (location.hash === '#searchInput') input.focus();
  if (!category && !favorites)
    $('#search').onclick = (e) => {
      e.preventDefault();
      input.focus();
    };
}
function renderListing() {
  const input = $('#searchInput'),
    filter = $('#filter'),
    sort = $('#sort'),
    grid = $('#productGrid');
  const term = input.value.trim().toLowerCase();
  const items = products.filter((p) => {
    if ((category && p.category !== category) || (favorites && !saved.has(p.code))) return false;
    const v = p.price_idr;
    if (
      filter.value !== 'all' &&
      (v == null ||
        !{ lower: v < 150000, mid: v >= 150000 && v <= 200000, upper: v > 200000 }[filter.value])
    )
      return false;
    return [p.name, p.code, p.brand, p.category].join(' ').toLowerCase().includes(term);
  });
  if (sort.value === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'id'));
  if (['up', 'down'].includes(sort.value))
    items.sort((a, b) => (a.price_idr - b.price_idr) * (sort.value === 'up' ? 1 : -1));
  $('.count').textContent = items.length + ' produk';
  grid.replaceChildren(...items.map(card));
  if (grid.classList.contains('large'))
    grid.querySelectorAll('img').forEach((img) => (img.sizes = '(max-width:850px) 100vw, 450px'));
  if (!items.length) {
    if (term || filter.value !== 'all') {
      const reset = button('Reset pencarian', '', () => {
        input.value = '';
        filter.value = 'all';
        filter.onchange();
        input.focus();
      });
      reset.textContent = 'Reset pencarian';
      grid.append(empty('Produk tidak ditemukan.', reset));
    } else
      grid.append(
        empty(
          favorites ? 'Belum ada favorit.' : 'Belum ada produk terbit.',
          link('./index.html', 'Ke beranda'),
        ),
      );
  }
}
const colors = { BURGUNDY: '#65212d', BLACK: '#191919', WHITE: '#fff' };
function galleryFor(p, info) {
  const sources = new Map();
  if (p.image_url) sources.set(p.image_url, '');
  for (const item of p.gallery || []) if (item?.src) sources.set(item.src, item.label || '');
  const images = [...sources].map(([src, label]) => ({ src, label: label.toUpperCase() }));
  const gallery = el('div', 'gallery');
  const stage = el('div', 'stage');
  const thumbs = el('div', 'thumbs');
  gallery.append(stage, thumbs);
  const colorName = el('span');
  const options = el('div', 'options');
  const hasColors = images.length > 0 && images.every((i) => Object.hasOwn(colors, i.label));
  if (hasColors) {
    const row = el('div', 'option');
    row.append('Warna · ', colorName, options);
    info.append(row);
  }
  let current = 0;
  function select(index) {
    const available = images.filter((item) => !item.failed);
    if (!available.length) {
      if (hasColors) options.parentElement.hidden = true;
      stage.replaceChildren(el('p', 'missing', 'Foto belum tersedia.'));
      thumbs.hidden = true;
      return;
    }
    current = (index + available.length) % available.length;
    const item = available[current];
    const img = photo(item.src, p.name + ' · ' + (current + 1));
    img.id = 'hero';
    img.onerror = () => {
      if (!img.isConnected) return;
      item.failed = true;
      item.thumb.hidden = true;
      if (item.swatch) item.swatch.hidden = true;
      select(current);
    };
    stage.replaceChildren(img);
    thumbs.hidden = available.length < 2;
    if (!thumbs.hidden) stage.append(el('span', '', current + 1 + '/' + available.length));
    for (const i of available) {
      i.thumb.setAttribute('aria-pressed', i === item);
      i.swatch?.setAttribute('aria-pressed', i === item);
    }
    colorName.textContent = item.label.charAt(0) + item.label.slice(1).toLowerCase();
    thumbs.scrollLeft = item.thumb.offsetLeft - thumbs.offsetLeft;
  }
  images.forEach((item, i) => {
    const choose = () => select(images.filter((x) => !x.failed).indexOf(item));
    item.thumb = button('Foto ' + (i + 1), 'thumb', choose);
    item.thumb.append(photo(item.src, '', '110px'));
    thumbs.append(item.thumb);
    if (hasColors) {
      item.swatch = button(item.label, 'swatch', choose);
      item.swatch.style.setProperty('--color', colors[item.label]);
      options.append(item.swatch);
    }
  });
  let start;
  stage.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches[0];
    },
    { passive: true },
  );
  stage.addEventListener('touchend', (e) => {
    const end = e.changedTouches[0],
      dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY))
      select(current + (dx < 0 ? 1 : -1));
  });
  gallery.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    select(current + (e.key === 'ArrowRight' ? 1 : -1));
    thumbs.querySelector('[aria-pressed=true]')?.focus();
  });
  select(0);
  return gallery;
}
function destination(value) {
  try {
    const u = new URL(value);
    if (u.protocol === 'https:' && !u.username && !u.password) return u.href;
  } catch {}
  return '';
}
function detail(p) {
  if (!p) {
    content.replaceChildren(empty('Produk tidak ditemukan.'));
    return;
  }
  document.title = p.name + ' — JIE ALLURE';
  const canonical = el('link');
  canonical.rel = 'canonical';
  canonical.href =
    'https://jieallure.github.io/jie-allure-website/product.html?code=' +
    encodeURIComponent(p.code);
  document.head.append(canonical);
  const description = String(p.description || p.name)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  $('meta[name="description"]').content = description;
  $('meta[property="og:description"]').content = description;
  $('meta[property="og:title"]').content = document.title;
  const layout = el('article', 'layout');
  const info = el('section', 'info');
  const heading = el('div', 'row');
  const title = el('div');
  title.append(el('div', 'code', p.code), el('h1', '', p.name));
  heading.append(title, heart(p));
  info.append(heading, price(p));
  const gallery = galleryFor(p, info);
  if (Array.isArray(p.sizes) && p.sizes.length)
    info.append(el('p', 'option', 'Ukuran · ' + p.sizes.join(' / ')));
  const shops = el('div');
  shops.id = 'marketplaces';
  let sponsored = false;
  for (const [key, name] of Object.entries({
    shopee: 'Shopee',
    tokopedia: 'Tokopedia',
    tiktok_shop: 'TikTok Shop',
  })) {
    const listing = p.marketplaces?.[key];
    const affiliate = destination(listing?.affiliate_url);
    const href = affiliate || destination(listing?.product_url);
    if (!href) continue;
    sponsored ||= !!affiliate;
    const a = link(href, 'Lihat di ' + name, 'buy');
    a.target = '_blank';
    a.rel = 'noopener noreferrer sponsored';
    shops.append(a);
  }
  info.append(shops);
  if (shops.childElementCount)
    info.append(
      el(
        'p',
        'note',
        (sponsored ? 'Tautan afiliasi. ' : '') + 'Harga dan stok mengikuti marketplace.',
      ),
    );
  if (p.description) info.append(el('p', 'description', p.description));
  layout.append(gallery, info);
  content.replaceChildren(layout);
}
async function load() {
  const code = detailPage ? params.get('code') : null;
  try {
    try {
      products = await readPublishedRows('products', code);
    } catch {
      const { publishedProducts } = await import('./catalog-backup/load.js');
      products = await publishedProducts();
    }
    categories = [...new Set(products.map((p) => p.category).filter(Boolean))];
    const order = Object.keys(names);
    categories.sort(
      (a, b) =>
        (order.includes(a) ? order.indexOf(a) : 99) - (order.includes(b) ? order.indexOf(b) : 99),
    );
    if (detailPage) detail(products.find((p) => p.code === code));
    else if (page === 'index') home();
    else listing();
  } catch (error) {
    console.error(error);
    const retry = button('Coba lagi', '', () => {
      retry.disabled = true;
      load();
    });
    retry.textContent = 'Coba lagi';
    content.replaceChildren(empty('Katalog belum dapat dimuat.', retry));
  }
}
if (page === 'index' && location.hash === '#catalog') location.replace(urlFor());
else load();
