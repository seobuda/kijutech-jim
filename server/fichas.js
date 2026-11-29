// Fichas de producto: el "becario" abre la página de cada candidato y saca lo que la propia tienda
// publica (datos estructurados JSON-LD de schema.org y etiquetas Open Graph): nombre, precio,
// disponibilidad y fotos. Así la foto y el precio vienen de la página real, no de la memoria del modelo.
// Las fotos se sirven a través de /api/img con una firma, para que no sea un proxy abierto.
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const PAGE_TIMEOUT_MS = 8000;
const PAGE_MAX_BYTES = 2_500_000;
const IMG_TIMEOUT_MS = 10_000;
const IMG_MAX_BYTES = 6_000_000;
const MAX_REDIRECTS = 4;
const MAX_FOTOS = 8;
// solo en los tests: permite páginas en localhost (la tienda de mentira)
const LOCAL_OK = process.env.FICHAS_LOCAL_OK === '1';

// ---------------------------------------------------------------------------------------------
// Seguridad de red: solo direcciones públicas (nada de la red local ni del propio servidor)
// ---------------------------------------------------------------------------------------------
function privateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:')) return privateIp(v.slice(7));
  return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe8') || v.startsWith('fe9') || v.startsWith('fea') || v.startsWith('feb');
}

export class FichaError extends Error {}

/** Comprueba que la URL es http(s) y apunta a una dirección pública. Devuelve la URL normalizada. */
export async function assertPublicUrl(raw) {
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    throw new FichaError('URL no válida');
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new FichaError('Solo http(s)');
  if (u.username || u.password) throw new FichaError('URL con credenciales');
  if (u.port && !['80', '443', '8080', '8443'].includes(u.port) && !LOCAL_OK) throw new FichaError('Puerto no permitido');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (LOCAL_OK && (host === 'localhost' || host === '127.0.0.1')) return u;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new FichaError('Dirección local');
  }
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => [])).map((r) => r.address);
  if (!ips.length) throw new FichaError('No existe ese dominio');
  if (ips.some(privateIp)) throw new FichaError('Dirección local');
  return u;
}

/** fetch que sigue redirecciones comprobando cada salto, con tiempo y tamaño máximos. */
async function safeFetch(url, { accept, timeoutMs, maxBytes, referer }) {
  let current = await assertPublicUrl(url);
  const signal = AbortSignal.timeout(timeoutMs);
  // algunas tiendas ponen una cookie y redirigen a la misma página: se guardan durante los saltos
  const jar = new Map();
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(current, {
      redirect: 'manual',
      signal,
      headers: {
        'User-Agent': UA,
        Accept: accept,
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.7',
        ...(referer && { Referer: referer }),
        ...(jar.size && { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') }),
      },
    });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const m = /^\s*([^=;\s]+)=([^;]*)/.exec(c);
      if (m && jar.size < 30) jar.set(m[1], m[2]);
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      await res.body?.cancel().catch(() => {});
      current = await assertPublicUrl(new URL(res.headers.get('location'), current));
      continue;
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      throw new FichaError(res.status === 403 || res.status === 429 ? 'La tienda no deja entrar a robots' : `La página responde ${res.status}`);
    }
    const len = Number(res.headers.get('content-length') || 0);
    if (len > maxBytes) {
      await res.body?.cancel().catch(() => {});
      throw new FichaError('Demasiado grande');
    }
    // se lee hasta el máximo; lo que pase se corta (en HTML, lo importante suele estar arriba)
    const chunks = [];
    let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        if (accept.startsWith('image')) throw new FichaError('Imagen demasiado grande');
        break;
      }
      chunks.push(value);
    }
    return { url: current, headers: res.headers, body: Buffer.concat(chunks) };
  }
  throw new FichaError('Demasiadas redirecciones');
}

// ---------------------------------------------------------------------------------------------
// Lectura de la ficha
// ---------------------------------------------------------------------------------------------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', iexcl: '¡', iquest: '¿' };
export function decodeEntities(s) {
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const clean = (s, max = 140) => {
  let t = decodeEntities(String(s ?? '')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > max) t = t.slice(0, max - 1).trimEnd() + '…';
  return t;
};

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return out;
}

const typeOf = (n) => [].concat(n?.['@type'] ?? []).map((t) => String(t).replace(/^https?:\/\/schema\.org\//, ''));

/** Todos los nodos de un JSON-LD (raíz, @graph, arrays y objetos anidados). */
function* walk(node, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 6) return;
  if (Array.isArray(node)) {
    for (const n of node) yield* walk(n, depth + 1);
    return;
  }
  yield node;
  for (const k of Object.keys(node)) if (k !== 'offers' && typeof node[k] === 'object') yield* walk(node[k], depth + 1);
}

function imageList(v) {
  const out = [];
  for (const x of [].concat(v ?? [])) {
    if (typeof x === 'string') out.push(x);
    else if (x && typeof x === 'object') out.push(x.contentUrl ?? x.url ?? '');
  }
  return out.filter((s) => typeof s === 'string' && s);
}

const AVAIL = {
  InStock: 'en stock', InStoreOnly: 'solo en tienda', OnlineOnly: 'en stock', LimitedAvailability: 'pocas unidades',
  OutOfStock: 'agotado', SoldOut: 'agotado', Discontinued: 'descatalogado', PreOrder: 'en reserva', PreSale: 'en preventa',
  BackOrder: 'bajo pedido', MadeToOrder: 'bajo pedido',
};

function parsePrice(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null;
  let s = String(v ?? '').replace(/[^\d.,]/g, '');
  if (!s) return null;
  // "1.299,90" / "1,299.90" / "189,90" / "189.90"
  const lastSep = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  if (lastSep >= 0 && s.length - lastSep - 1 !== 3) s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
  else s = s.replace(/[.,]/g, '');
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function offerData(offers) {
  const list = [].concat(offers ?? []).flatMap((o) => (o && typeof o === 'object' ? [o, ...[].concat(o.offers ?? [])] : []));
  let precio = null;
  let moneda = '';
  let disponibilidad = '';
  for (const o of list) {
    const p = parsePrice(o.price ?? o.lowPrice ?? o.priceSpecification?.price ?? [].concat(o.priceSpecification ?? [])[0]?.price);
    if (p != null && (precio == null || p < precio)) {
      precio = p;
      moneda = String(o.priceCurrency ?? o.priceSpecification?.priceCurrency ?? moneda ?? '');
    }
    const a = String(o.availability ?? '').replace(/^https?:\/\/schema\.org\//, '');
    if (!disponibilidad && AVAIL[a]) disponibilidad = AVAIL[a];
  }
  return { precio, moneda: moneda.toUpperCase().slice(0, 3), disponibilidad };
}

function absolute(src, base) {
  try {
    const u = new URL(decodeEntities(src).trim(), base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

/** Saca la ficha de un HTML. Sin red: se puede probar con páginas de ejemplo. */
export function parseFicha(html, pageUrl) {
  const base = String(pageUrl);
  const head = html.slice(0, 1_500_000);
  // 1) JSON-LD de schema.org
  let product = null;
  const productAll = [];
  for (const m of head.matchAll(/<script[^>]+type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(m[1].trim().replace(/^<!--|-->$/g, '').replace(/[\u0000-\u001f]+/g, ' '));
    } catch {
      continue;
    }
    for (const n of walk(data)) {
      const t = typeOf(n);
      if (t.some((x) => x === 'Product' || x === 'ProductGroup' || x === 'IndividualProduct' || x === 'ProductModel')) productAll.push(n);
    }
  }
  product = productAll.find((p) => p.name && (p.offers || p.image)) ?? productAll[0] ?? null;
  // 2) metaetiquetas (Open Graph, Twitter, precios de Facebook/Pinterest)
  const meta = {};
  const metaImgs = [];
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property || a.name || a.itemprop || '').toLowerCase();
    if (!key || a.content == null) continue;
    if (/^(og:image(:secure_url|:url)?|twitter:image(:src)?|image)$/.test(key)) metaImgs.push(a.content);
    else if (!(key in meta)) meta[key] = a.content;
  }
  for (const m of head.matchAll(/<link\b[^>]*rel\s*=\s*["']?image_src["']?[^>]*>/gi)) metaImgs.push(attrs(m[0]).href ?? '');
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? '';

  const nombre = clean(product?.name || meta['og:title'] || meta['twitter:title'] || titleTag, 110);
  const marca = clean(typeof product?.brand === 'string' ? product.brand : product?.brand?.name ?? '', 40);
  const variants = [].concat(product?.hasVariant ?? []);
  let { precio, moneda, disponibilidad } = offerData(product?.offers ?? variants.map((v) => v?.offers).filter(Boolean));
  if (precio == null) {
    precio = parsePrice(meta['product:price:amount'] ?? meta['og:price:amount'] ?? meta['price']);
    moneda = String(meta['product:price:currency'] ?? meta['og:price:currency'] ?? meta['pricecurrency'] ?? '').toUpperCase().slice(0, 3);
  }
  if (!disponibilidad) {
    const a = String(meta['product:availability'] ?? meta['og:availability'] ?? '').toLowerCase();
    if (/in ?stock|instock|disponible/.test(a)) disponibilidad = 'en stock';
    else if (/out ?of ?stock|oos|agotado/.test(a)) disponibilidad = 'agotado';
  }
  const rating = product?.aggregateRating;
  const valoracion =
    rating && Number(rating.ratingValue) > 0
      ? { nota: Math.round(Number(rating.ratingValue) * 10) / 10, de: Number(rating.bestRating) || 5, opiniones: Number(rating.reviewCount ?? rating.ratingCount) || 0 }
      : null;

  const fotos = [];
  for (const src of [...imageList(product?.image), ...variants.flatMap((v) => imageList(v?.image)), ...metaImgs]) {
    const abs = absolute(src, base);
    if (abs && !fotos.includes(abs) && !/\.svg(\?|$)/i.test(abs) && !/(logo|sprite|placeholder|favicon)/i.test(abs)) fotos.push(abs);
    if (fotos.length >= MAX_FOTOS) break;
  }
  const siteName = clean(meta['og:site_name'] ?? '', 40);
  const tienda = (siteName && !/^https?:|^www\.|\//i.test(siteName) && siteName) || new URL(base).hostname.replace(/^www\./, '');
  // para comparar: descripción corta y características que publique la tienda
  const descripcion = clean(product?.description || meta['og:description'] || meta['description'] || '', 260);
  const specs = [].concat(product?.additionalProperty ?? [])
    .map((p) => (p && typeof p === 'object' ? `${clean(p.name, 30)}: ${clean(p.value ?? '', 40)}` : ''))
    .filter((s) => s.length > 3 && !s.endsWith(': '))
    .slice(0, 8);
  for (const [k, label] of [['color', 'color'], ['material', 'material'], ['weight', 'peso'], ['model', 'modelo']]) {
    const v = product?.[k];
    if (v && typeof v !== 'object' && specs.length < 10) specs.push(`${label}: ${clean(v, 40)}`);
  }
  return {
    url: base,
    nombre,
    marca,
    descripcion,
    specs,
    precio,
    moneda: moneda || (precio != null ? 'EUR' : ''),
    disponibilidad,
    valoracion,
    tienda,
    fotos,
    esProducto: !!product || precio != null,
  };
}

export function formatPrecio(precio, moneda) {
  if (precio == null) return '';
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: moneda || 'EUR', maximumFractionDigits: precio % 1 ? 2 : 0 }).format(precio);
  } catch {
    return `${precio} ${moneda}`;
  }
}

// ---------------------------------------------------------------------------------------------
// Caché y descarga
// ---------------------------------------------------------------------------------------------
const CACHE_MS = 30 * 60_000;
const fichaCache = new Map(); // url -> { at, ficha | error }

function charsetOf(headers, body) {
  const fromHeader = /charset=([\w-]+)/i.exec(headers.get('content-type') ?? '')?.[1];
  const fromMeta = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(body.subarray(0, 4096).toString('latin1'))?.[1];
  const cs = (fromHeader || fromMeta || 'utf-8').toLowerCase();
  try {
    return new TextDecoder(cs);
  } catch {
    return new TextDecoder('utf-8');
  }
}

export async function getFicha(url, { maxAgeMs = CACHE_MS } = {}) {
  const key = String(url);
  const hit = fichaCache.get(key);
  if (hit && Date.now() - hit.at < maxAgeMs) {
    if (hit.error) throw new FichaError(hit.error);
    return hit.ficha;
  }
  try {
    const res = await safeFetch(url, {
      accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
      timeoutMs: PAGE_TIMEOUT_MS,
      maxBytes: PAGE_MAX_BYTES,
    });
    const type = res.headers.get('content-type') ?? '';
    if (type && !/html|xml/i.test(type)) throw new FichaError('No es una página web');
    const html = charsetOf(res.headers, res.body).decode(res.body);
    // páginas trampa para robots (captcha) que responden 200
    if (/<title[^>]*>\s*(Amazon\.[a-z.]+|Just a moment\.\.\.|Attention Required!|Access Denied|Robot Check)\s*<\/title>|captcha/i.test(html.slice(0, 20000)) && !/ld\+json/i.test(html)) {
      throw new FichaError('La tienda no deja entrar a robots');
    }
    const ficha = parseFicha(html, res.url);
    if (!ficha.nombre && !ficha.fotos.length) throw new FichaError('La página no tiene ficha legible');
    fichaCache.set(key, { at: Date.now(), ficha });
    trimCache(fichaCache, 200);
    return ficha;
  } catch (err) {
    const msg = err instanceof FichaError ? err.message : err?.name === 'TimeoutError' ? 'La página tarda demasiado' : 'No se pudo abrir';
    fichaCache.set(key, { at: Date.now(), error: msg });
    if (/robots/.test(msg)) markBlocked(key);
    throw new FichaError(msg);
  }
}

// Tiendas que no dejan entrar a robots: las medidas con el banco de encargos (scripts/becario.mjs;
// desafío de Cloudflare o página trampa) y las que se aprenden sobre la marcha. Claude las evita.
export const KNOWN_BLOCKED = ['amazon', 'pccomponentes.com', 'decathlon.es', 'sharkninja.es', 'powerplanetonline.com', 'neobyte.es', 'newegg.com', 'redcomputer.es'];
/** Las mismas, como dominios para excluirlas de la búsqueda web del ente. */
export const SEARCH_BLOCKED = [
  'amazon.es', 'amazon.com', 'amazon.de', 'amazon.fr', 'amazon.it', 'amazon.co.uk',
  ...KNOWN_BLOCKED.filter((d) => d.includes('.')),
];
const blocked = new Map(); // dominio -> veces
function markBlocked(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    blocked.set(host, (blocked.get(host) ?? 0) + 1);
    trimCache(blocked, 100);
  } catch {
    /* url rara */
  }
}
export const blockedDomains = () => [...blocked.keys()];

function trimCache(map, max) {
  while (map.size > max) map.delete(map.keys().next().value);
}

// ---------------------------------------------------------------------------------------------
// Proxy de imágenes firmado
// ---------------------------------------------------------------------------------------------
// Secreto estable entre reinicios (los favoritos guardados en el móvil siguen enseñando sus fotos):
// IMG_SECRET si existe; si no, derivado de las claves del servidor (nunca sale de aquí).
const SECRET = process.env.IMG_SECRET
  ? Buffer.from(process.env.IMG_SECRET)
  : process.env.ANTHROPIC_API_KEY || process.env.APP_PIN
    ? crypto.createHash('sha256').update(`img|${process.env.ANTHROPIC_API_KEY ?? ''}|${process.env.APP_PIN ?? ''}`).digest()
    : crypto.randomBytes(32);
const sign = (u, r) => crypto.createHmac('sha256', SECRET).update(`${u}\n${r}`).digest('base64url').slice(0, 22);

/** URL local (/api/img) para mostrar una foto externa. Solo vale para fotos que ha firmado el servidor. */
export function proxied(imgUrl, pageUrl) {
  const r = new URL(pageUrl).origin;
  return `/api/img?u=${encodeURIComponent(imgUrl)}&r=${encodeURIComponent(r)}&f=${sign(imgUrl, r)}`;
}

const imgCache = new Map(); // url -> { at, type, body }
let imgCacheBytes = 0;
const IMG_CACHE_MAX = 60_000_000;
const OK_TYPES = /^image\/(jpeg|png|webp|avif|gif)$/;

function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (buf.subarray(4, 12).toString('latin1').startsWith('ftypavi')) return 'image/avif';
  if (buf.subarray(0, 3).toString('latin1') === 'GIF') return 'image/gif';
  return '';
}

export async function imgHandler(req, res) {
  const u = String(req.query.u ?? '');
  const r = String(req.query.r ?? '');
  const f = String(req.query.f ?? '');
  const expected = sign(u, r);
  if (!u || f.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(f), Buffer.from(expected))) {
    return res.status(403).json({ error: 'Imagen no autorizada' });
  }
  const send = (type, body) => {
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.end(body);
  };
  try {
    const img = await loadImage(u, r);
    send(img.type, img.body);
  } catch (err) {
    const msg = err instanceof FichaError ? err.message : 'No se pudo traer la imagen';
    res.status(msg === 'No es una imagen' ? 415 : 502).json({ error: msg });
  }
}

const pendingImg = new Map(); // url -> promesa (dos peticiones a la vez de la misma foto, una descarga)

/** Descarga (o saca de la caché) una foto ya validada: JPEG, PNG, WebP, AVIF o GIF de verdad. */
function loadImage(u, r) {
  const hit = imgCache.get(u);
  if (hit) return Promise.resolve(hit);
  if (pendingImg.has(u)) return pendingImg.get(u);
  const p = (async () => {
    const got = await safeFetch(u, { accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8', timeoutMs: IMG_TIMEOUT_MS, maxBytes: IMG_MAX_BYTES, referer: r + '/' });
    // el tipo se decide por el contenido real: nunca SVG ni HTML desde nuestro dominio
    const type = sniff(got.body);
    if (!OK_TYPES.test(type)) throw new FichaError('No es una imagen');
    const entry = { at: Date.now(), type, body: got.body };
    imgCache.set(u, entry);
    imgCacheBytes += got.body.length;
    while (imgCacheBytes > IMG_CACHE_MAX && imgCache.size) {
      const [k, v] = imgCache.entries().next().value;
      imgCache.delete(k);
      imgCacheBytes -= v.body.length;
    }
    return entry;
  })().finally(() => pendingImg.delete(u));
  pendingImg.set(u, p);
  return p;
}

const PREFLIGHT = 3; // fotos que se comprueban (y precargan) por ficha antes de enseñarla
const PREFLIGHT_MS = 5000;

/** Comprueba las primeras fotos: quita las rotas (así no sale ninguna tarjeta con la foto rota) y deja
 *  las buenas en caché, para que aparezcan al instante. Las que tardan demasiado se quedan (sin comprobar). */
async function checkFotos(fotos, pageUrl) {
  const r = new URL(pageUrl).origin;
  const head = fotos.slice(0, PREFLIGHT);
  const timeout = new Promise((res) => setTimeout(() => res('lento'), PREFLIGHT_MS).unref?.());
  const ok = await Promise.all(head.map((u) => Promise.race([loadImage(u, r).then(() => true, () => false), timeout])));
  return [...head.filter((_, i) => ok[i] !== false), ...fotos.slice(PREFLIGHT)];
}

// ---------------------------------------------------------------------------------------------
// Herramientas del ente: mostrar_productos y ver_producto
// ---------------------------------------------------------------------------------------------
export const MAX_PRODUCTOS = 6;

/** Abre las páginas en paralelo y prepara la galería (para el navegador) y el resumen (para Claude). */
export async function buildGaleria(input) {
  const raw = Array.isArray(input?.productos) ? input.productos.slice(0, MAX_PRODUCTOS) : [];
  if (!raw.length) throw new FichaError('Pasa al menos un producto con su url');
  const titulo = clean(input?.titulo ?? '', 40);
  const settled = await Promise.allSettled(
    raw.map(async (p) => {
      const f = await getFicha(p?.url);
      return { ...f, fotos: await checkFotos(f.fotos, f.url) };
    }),
  );
  const items = [];
  const fallos = [];
  settled.forEach((s, i) => {
    const url = String(raw[i]?.url ?? '');
    const nota = clean(raw[i]?.nota ?? '', 60);
    if (s.status === 'rejected') {
      fallos.push(`${url.slice(0, 90)}: ${s.reason?.message ?? 'no se pudo abrir'}`);
      return;
    }
    const f = s.value;
    if (!f.fotos.length) {
      fallos.push(`${url.slice(0, 90)}: la página no tiene fotos legibles`);
      return;
    }
    items.push({
      nombre: f.nombre || 'Sin nombre',
      marca: f.marca,
      precio: formatPrecio(f.precio, f.moneda),
      precioNum: f.precio,
      disponibilidad: f.disponibilidad,
      valoracion: f.valoracion,
      tienda: f.tienda,
      url: f.url,
      nota,
      moneda: f.moneda,
      descripcion: f.descripcion,
      specs: f.specs,
      esProducto: f.esProducto,
      fotos: f.fotos.map((src) => proxied(src, f.url)),
    });
  });
  // diagnóstico sin contenido: solo dominios y motivo
  const host = (u) => {
    try {
      return new URL(u).hostname.replace(/^www\./, '');
    } catch {
      return '?';
    }
  };
  console.log(
    `[fichas] ${items.length}/${raw.length} abiertas (${items.map((it) => `${host(it.url)}:${it.fotos.length}f${it.precio ? '+€' : ''}`).join(' ')})` +
      (fallos.length
        ? ` · fallos: ${settled.map((s, i) => (s.status === 'rejected' ? `${host(String(raw[i]?.url))}=${s.reason?.message}` : !s.value.fotos.length ? `${host(String(raw[i]?.url))}=sin fotos` : '')).filter(Boolean).join(', ')}`
        : ''),
  );
  const bloquean = blockedDomains();
  const avisoBloqueo = bloquean.length ? `\nEstas webs no dejan entrar a robots; no las uses: ${bloquean.join(', ')}.` : '';
  if (!items.length) {
    throw new FichaError(
      `No he podido abrir ninguna ficha (${fallos.join('; ')}). Prueba con otras páginas: la web del fabricante o tiendas que no bloqueen, o busca de nuevo.${avisoBloqueo}`,
    );
  }
  const resumen = items
    .map((it, i) => {
      const datos = [it.precio || 'precio no publicado', it.disponibilidad, it.valoracion && `${it.valoracion.nota}/${it.valoracion.de}${it.valoracion.opiniones ? ` (${it.valoracion.opiniones} opiniones)` : ''}`, it.tienda, `${it.fotos.length} foto${it.fotos.length === 1 ? '' : 's'}`, !it.esProducto && 'no es ficha de tienda']
        .filter(Boolean)
        .join(' · ');
      const extra = [it.descripcion && `«${it.descripcion.slice(0, 140)}»`, it.specs?.length && it.specs.slice(0, 4).join('; ')].filter(Boolean).join(' ');
      return `${i + 1}. ${it.nombre} — ${datos}${extra ? `\n   ${extra}` : ''}`;
    })
    .join('\n');
  const result =
    `En pantalla, en este orden (el usuario ve fotos, precio y tienda; los datos son los de cada página ahora mismo):\n${resumen}` +
    (fallos.length ? `\nNo se pudieron abrir: ${fallos.join('; ')}${avisoBloqueo}` : '') +
    (items.length < 2 && raw.length > items.length
      ? '\nSe han abierto pocas: si en los resultados de búsqueda hay otras fichas de producto que encajen, llama otra vez a mostrar_productos con las que ya se ven más esas (una sola vez); si no, sigue.'
      : '\nCuenta en una o dos frases cuál destacas y por qué. No leas la lista entera.');
  return { input: { ...(titulo && { titulo }), productos: items }, result };
}

// ---------------------------------------------------------------------------------------------
// Leer una página (artículo, noticia, receta…) para resumirla
// ---------------------------------------------------------------------------------------------
const MAX_TEXTO = 9000;

/** Texto principal de un HTML: el <article> o <main> si lo hay; sin menús, scripts ni pies. */
export function extractText(html, pageUrl) {
  const meta = {};
  for (const m of html.slice(0, 300_000).matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property || a.name || '').toLowerCase();
    if (key && a.content != null && !(key in meta)) meta[key] = a.content;
  }
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '';
  let fecha = meta['article:published_time'] || meta['date'] || '';
  let autor = meta['author'] || '';
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      for (const n of walk(JSON.parse(m[1].trim()))) {
        if (typeOf(n).some((t) => /Article|BlogPosting|Recipe|Report/.test(t))) {
          fecha ||= n.datePublished ?? '';
          autor ||= [].concat(n.author ?? []).map((a) => (typeof a === 'string' ? a : a?.name)).filter(Boolean).join(', ');
        }
      }
    } catch {
      /* JSON roto */
    }
  }
  let body = html.replace(/<(script|style|noscript|svg|template|iframe|form|button|select)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  const pick = (tag) => {
    const parts = [...body.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi'))].map((m) => m[1]);
    return parts.sort((a, b) => b.length - a.length)[0] ?? '';
  };
  const article = pick('article');
  const main = pick('main');
  body = article.length > 1500 ? article : main.length > 1500 ? main : (/<body[^>]*>([\s\S]*)<\/body>/i.exec(body)?.[1] ?? body);
  body = body.replace(/<(nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi, ' ');
  const text = decodeEntities(
    body
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/blockquote|\/section)\b[^>]*>/gi, '\n')
      .replace(/<li\b[^>]*>/gi, '\n• ')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    // fuera las líneas muy cortas (restos de menús, botones, migas)
    .filter((l) => l.length >= 40 || /^• .{12,}/.test(l))
    .join('\n');
  return {
    url: String(pageUrl),
    titulo: clean(meta['og:title'] || titleTag, 140),
    sitio: clean(meta['og:site_name'] ?? '', 40) || new URL(pageUrl).hostname.replace(/^www\./, ''),
    fecha: clean(fecha, 30),
    autor: clean(autor, 60),
    texto: text.length > MAX_TEXTO ? text.slice(0, MAX_TEXTO) + '…' : text,
  };
}

export async function leerPagina(url) {
  const res = await safeFetch(url, { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', timeoutMs: PAGE_TIMEOUT_MS, maxBytes: PAGE_MAX_BYTES });
  const type = res.headers.get('content-type') ?? '';
  if (/pdf/i.test(type)) throw new FichaError('Es un PDF: todavía no sé leer PDF desde un enlace');
  if (type && !/html|xml|text\/plain/i.test(type)) throw new FichaError('No es una página de texto');
  const html = charsetOf(res.headers, res.body).decode(res.body);
  if (/<title[^>]*>\s*(Just a moment\.\.\.|Attention Required!|Access Denied)\s*<\/title>/i.test(html)) throw new FichaError('La web no deja entrar a robots');
  const p = /text\/plain/i.test(type) ? { url: String(res.url), titulo: '', sitio: new URL(res.url).hostname, fecha: '', autor: '', texto: html.slice(0, MAX_TEXTO) } : extractText(html, res.url);
  if (p.texto.length < 200) throw new FichaError('La página casi no tiene texto (puede que se cargue con JavaScript)');
  return p;
}

// ---------------------------------------------------------------------------------------------
// Precios vigilados: el móvil guarda la lista y pregunta al abrir la app (y cada rato)
// ---------------------------------------------------------------------------------------------
export async function preciosHandler(req, res) {
  const list = Array.isArray(req.body?.vigilados) ? req.body.vigilados.slice(0, 12) : [];
  // fresco: sin caché (comprobación pedida a mano); si no, vale lo leído en los últimos 10 min
  const maxAgeMs = req.body?.fresco ? 0 : 10 * 60_000;
  const out = await Promise.all(
    list.map(async (v) => {
      const url = String(v?.url ?? '');
      try {
        const f = await getFicha(url, { maxAgeMs });
        return { url, precio: f.precio, moneda: f.moneda, precioTexto: formatPrecio(f.precio, f.moneda), disponibilidad: f.disponibilidad };
      } catch (err) {
        return { url, error: err instanceof FichaError ? err.message : 'No se pudo abrir' };
      }
    }),
  );
  res.setHeader('Cache-Control', 'no-store');
  res.json({ precios: out });
}
