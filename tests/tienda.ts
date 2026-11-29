// Tienda de mentira en localhost para las pruebas del becario: fichas con JSON-LD, un artículo para
// leer y un precio que se puede cambiar en caliente (para probar la vigilancia de precios).
import http from 'node:http';
import fs from 'node:fs';

export const SHOP_PORT = 3198;
export const SHOP = `http://localhost:${SHOP_PORT}`;
const PNG_A = fs.readFileSync('public/icon-512.png');
const PNG_B = fs.readFileSync('public/ente-512.png');

export const precios = { nogal: 149.9, roble: 119.9 };

const pagina = (head: string, body = '<h1>Tienda</h1>') => `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`;
const ficha = (o: Record<string, unknown>) => pagina(`<title>${o.name}</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', ...o })}</script>`);

const ARTICULO = pagina(
  '<title>Guía: cómo elegir una caja de PC de madera | Revista Hardware</title><meta property="og:site_name" content="Revista Hardware"><meta property="article:published_time" content="2026-11-02">',
  `<header><nav>Inicio · Noticias · Guías · Suscríbete · Iniciar sesión</nav></header>
   <main><article>
     <h1>Cómo elegir una caja de PC de madera</h1>
     <p>Las cajas con paneles de madera se han puesto de moda porque calman el aspecto del escritorio, pero no todas ventilan igual y conviene fijarse en tres cosas antes de comprar.</p>
     <p>La primera es el flujo de aire: los frontales de listones separados, como los de nogal, dejan pasar mucho más aire que los paneles macizos, que pueden subir la temperatura de la gráfica hasta ocho grados.</p>
     <p>La segunda es la calidad de la madera. La madera maciza envejece mejor que la chapa, aunque encarece la caja entre treinta y sesenta euros según el modelo y el tamaño.</p>
     <p>La tercera es el formato: una caja Mini-ITX de madera queda preciosa en un salón, pero limita la gráfica a modelos de dos ranuras y complica el montaje para quien no tenga experiencia.</p>
     <p>Nuestra recomendación general: frontal de listones, cristal templado solo en el lateral y formato ATX si es tu primer montaje, porque deja más espacio para trabajar y para el aire.</p>
   </article></main>
   <footer>© 2026 Revista Hardware · Aviso legal · Cookies · Publicidad</footer>`,
);

export function startShop(): Promise<http.Server> {
  const server = http.createServer((req, res) => {
    const url = req.url ?? '/';
    if (url === '/fotos/a.png') return res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG_A);
    if (url === '/fotos/b.png') return res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG_B);
    const pages: Record<string, string> = {
      '/caja-nogal': ficha({
        name: 'Caja Nogal Air ATX',
        description: 'Caja ATX con frontal de listones de nogal macizo y lateral de cristal templado. Incluye 3 ventiladores de 140 mm.',
        image: [`${SHOP}/fotos/a.png`, `${SHOP}/fotos/b.png`],
        additionalProperty: [
          { name: 'Formato', value: 'ATX' },
          { name: 'Ventiladores', value: '3 × 140 mm' },
        ],
        offers: { price: precios.nogal, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
      }),
      '/torre-roble': ficha({
        name: 'Torre Roble Mini ITX',
        description: 'Caja Mini-ITX compacta con paneles de roble chapado, sin cristal. Gráficas de hasta 2 ranuras.',
        image: `${SHOP}/fotos/b.png`,
        additionalProperty: [{ name: 'Formato', value: 'Mini-ITX' }],
        offers: { price: precios.roble, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
      }),
      '/articulo': ARTICULO,
    };
    const html = pages[url];
    if (html) return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    res.writeHead(404).end('no');
  });
  return new Promise((r) => server.listen(SHOP_PORT, () => r(server)));
}
