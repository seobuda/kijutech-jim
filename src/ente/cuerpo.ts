// El cuerpo del ente en 3D: miles de glifos con volumen, iluminados (WebGL, sin librerías). La luz
// está en la materia: lo que mira a la luz brilla en cálido y el contorno recoge el color del ente.
// Si un punto trae color propio, esa luz se vuelve de su color y el contorno sigue siendo del ente.
// Aquí solo se dibuja; quién es, qué mira y qué hace lo decide entity.ts.
import { esfera, type Forma3D } from './formas3d';
import { dinCero, type Din } from './inventos/cuerpos';
import { F, mezclaColor, PICADO, PLANO, situa, TIPO } from './nube';

export const PUNTOS = 12000;
const POLVO = 240;
export const PUNTOS_SAT = 2600;
const CELDAS = 12;

export interface SateliteGL {
  /** 'esfera' o el emoji de su figura */
  forma: string;
  x: number;
  y: number;
  r: number;
  tinte: number;
  luz: number;
  wave: number;
  yaw: number;
  pitch: number;
}

export interface Escena {
  w: number;
  h: number;
  dpr: number;
  t: number;
  cx: number;
  cy: number;
  esc: number;
  yaw: number;
  pitch: number;
  wave: number;
  luz: number;
  /** desorden (sacudida) 0..1 y fracción visible (al formarse poco a poco) */
  caos: number;
  visto: number;
  /** reloj: fracción de tiempo que queda */
  frac: number;
  puntero: { x: number; y: number; fuerza: number };
  ondas: { x: number; y: number; edad: number }[];
  key: number[];
  fill: number[];
  movimiento: number;
  sats: SateliteGL[];
  /** lo que se mueve en el cuerpo de una herramienta */
  din: Din;
  /** cuánto vuelan los puntos al cambiar de forma (1 = estallido) */
  vuelo: number;
}

const VS = `precision highp float;
attribute vec3 a0,n0,a1,n1;attribute vec4 e0,e1;attribute vec2 s;
uniform vec2 res,cen;uniform float esc,pt,dpr,t,mx,wave,yaw,pitch,luz,caos,visto,frac,tg,mov,ot,niv,cae,vuelo;uniform vec4 bal;uniform vec2 eje,vaso,rueda;uniform float mon[8];uniform float suelo;
uniform vec3 key,fill,alerta,ptr;uniform vec3 onda[3];
varying vec3 vc;varying float vg;
bool es(float k,float v){return abs(k-v)<.5;}
vec3 rot(vec3 p){float c=cos(yaw),q=sin(yaw);p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);c=cos(pitch);q=sin(pitch);return vec3(p.x,p.y*c-p.z*q,p.y*q+p.z*c);}
vec3 girax(vec3 p,float a){float c=cos(a),q=sin(a);return vec3(p.x,p.y*c-p.z*q,p.y*q+p.z*c);}
vec3 giray(vec3 p,float a){float c=cos(a),q=sin(a);return vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);}
vec3 giraz(vec3 p,float a){float c=cos(a),q=sin(a);return vec3(p.x*c-p.y*q,p.x*q+p.y*c,p.z);}
vec4 suelta(float v){return vec4(floor(v/262144.),mod(floor(v/4096.),64.),mod(floor(v/64.),64.),mod(v,64.))/63.;}
// puntos que orbitan (igual que situa() en nube.ts): de sus datos de órbita a posición y normal
void situa(inout vec3 a,inout vec3 n,inout vec4 e){
 float k=e.z;if(k<9.5)return;
 // herramientas: balanza, montones, medidor y dado (igual que situaInvento() en nube.ts)
 if(k>12.5){
  float i=e.y;e.y=0.;
  if(es(k,13.)){a.y-=eje.x;a=giraz(a,bal.x);a.y+=eje.x;n=giraz(n,bal.x);}
  else if(k<15.5){
   float l=a.x<0.?-1.:1.;
   if(es(k,15.)){float c=l<0.?bal.y:bal.z;vec3 o=vec3(l*bal.w,eje.y,0.);a=o+(a-o)*c;e.x*=clamp(c*10.,0.,1.);}
   a.x+=l*bal.w*(cos(bal.x)-1.);a.y+=l*bal.w*sin(bal.x);
  }
  else if(es(k,16.)){float h=mon[int(i+.5)];if(a.y<=1.)e.x*=min(1.,h*6.);a.y=suelo+(a.y<=1.?a.y*h:h+a.y-1.);}
  else if(es(k,17.)){float h=niv*1.08-.04;e.x*=1.-smoothstep(h-.02,h+.02,i+.016*mov*sin(a.x*5.+t*2.2));}
  else if(es(k,18.)){float h=niv*1.86-.93;float r=sqrt(max(0.,1.-h*h))*.93;a=vec3(a.x*vaso.x*r,h*vaso.y-a.z*r*vaso.y*.17+.022*mov*sin(a.x*6.+t*2.2),a.z*vaso.x*r);e.x*=step(.01,niv);}
  else{a=girax(giraz(girax(a,rueda.x),rueda.y),${PICADO});n=girax(giraz(girax(n,rueda.x),rueda.y),${PICADO});}
  return;
 }
 if(es(k,12.)){a=girax(giray(a,ot*.12),${PLANO});n=vec3(0.,0.,1.);return;}
 if(es(k,10.))a=giray(a,ot*.6);
 float h=n.y+ot*n.z,r=n.x;n=es(k,11.)?vec3(0.,.5,.87):girax(normalize(a+1e-5),${PLANO});
 a=girax(a+vec3(cos(h),0.,sin(h))*r,${PLANO});
}
void main(){
 vec3 A0=a0,N0=n0,A1=a1,N1=n1;vec4 E0=e0,E1=e1;situa(A0,N0,E0);situa(A1,N1,E1);
 float m=smoothstep(s.x*.45,s.x*.45+.55,mx);
 vec3 p=mix(A0,A1,m),n=normalize(mix(N0,N1,m)+1e-4);vec4 e=mix(E0,E1,m);
 vec4 c0=suelta(e0.w),c1=suelta(e1.w);float ca=mix(c0.a,c1.a,m);vec3 cc=(c0.rgb*c0.a*(1.-m)+c1.rgb*c1.a*m)/max(ca,.001);
 float k=m<.5?e0.z:e1.z;float b=sin(m*3.1416);
 vec2 px;float f=1.;float vis=1.;float peso=e.x;float tin=max(e.y,0.);
 bool polvo=es(k,3.);
 if(polvo){
  px=vec2(fract(p.x+sin(t*.05+s.x*20.)*.02-yaw*.05*s.y),fract(p.y-t*.006*(.5+s.x)-pitch*.05*s.y))*res;
 }else{
  p+=normalize(p+vec3(s.x-.5,s.y-.5,.1))*b*(.25+.7*s.y*s.y)*vuelo;
  p+=vec3(sin(s.x*91.+t*9.),cos(s.y*77.-t*8.),sin((s.x+s.y)*50.))*caos*(.35+1.3*s.x);
  p*=1.+.018*mov*sin(t*1.3);p+=n*.02*mov*sin(t*1.1+p.x*4.+p.y*3.);
  p.xz*=1.+wave*(.07*sin(p.y*8.-t*7.)+.035*sin(p.y*15.+t*9.));
  if(es(k,2.)){p.y=.05-fract(s.x+t*.55)*1.0*.9;peso*=step(.002,frac)*cae;}
  if(es(k,6.)){peso*=smoothstep(frac+.015,frac-.015,tin);tin=.0;}
  if(es(k,7.)){float g=(1.-frac);peso*=smoothstep(g+.015,g-.015,tin);tin=.5;}
  if(es(k,4.)){float r=length(p.xy);p.z+=.10*sin(r*13.+t*5.)*mov;peso*=.45+.75*smoothstep(-.2,1.,sin(r*13.+t*5.));p.xy*=1.+wave*.10*sin(r*9.+t*12.);}
  if(es(k,5.)){p=giraz(p,-t*.7*mov);n=giraz(n,-t*.7*mov);}
  if(es(k,8.)){p=girax(giray(p,t*1.5*mov),.5);n=girax(n,.5);}
  if(es(k,9.)){p=giraz(girax(giray(p,-t*1.1*mov),.35),.9);n=giraz(n,.9);}
  p=rot(p)*esc;n=rot(n);
  f=7./(7.-p.z);px=cen+vec2(p.x,-p.y)*100.*dpr*f;
  vis=smoothstep(-.12,.35,n.z)*step(s.y,visto);
 }
 vec2 d=px-ptr.xy;float l=length(d)+.01;float al=62.*dpr;
 if(ptr.z>0.&&l<al)px+=d/l*(al-l)*.75*ptr.z;
 for(int i=0;i<3;i++){if(onda[i].z<1.2){vec2 q=px-onda[i].xy;float r=length(q)+.01;float g=(r-onda[i].z*420.*dpr)/(28.*dpr);px+=q/r*exp(-g*g)*15.*dpr*(1.-onda[i].z/1.2);}}
 gl_Position=vec4(px/res*2.-1.,0.,1.);gl_Position.y*=-1.;
 float dl=max(dot(n,normalize(vec3(-.55,.75,.62))),0.);float fr=pow(1.-max(n.z,0.),2.5);
 vec3 K=mix(mix(key,mix(cc,fill,.07)*(.8+.25*key),ca),alerta,max(tin,tg));vec3 L=mix(fill,mix(cc,fill,.5),ca);
 vec3 c=K*pow(dl,1.25)*.82+mix(L,alerta,tg*.6)*(.13+.1*ca+.75*fr*(.5+.5*max(dot(n,normalize(vec3(.8,-.5,.1))),0.)));
 c+=cc*ca*max(-e.y,0.)*(.35+.65*max(n.z,0.));
 if(polvo)c=fill*.55;
 vc=c*peso*vis*luz*(1.+b*.6);
 vg=floor(mod(s.y*97.+floor(t*(.15+s.x*.5)+s.x*9.),12.));
 gl_PointSize=dpr*(polvo?6.:pt*(.72+.6*dl+.25*s.x))*f;
}`;
const FS = `precision mediump float;varying vec3 vc;varying float vg;uniform sampler2D at;
void main(){vec2 u=gl_PointCoord;float a=texture2D(at,vec2((vg+u.x)/12.,u.y)).a;gl_FragColor=vec4(vc*a,0.);}`;

type Loc = WebGLUniformLocation | null;

export class Cuerpo {
  readonly canvas = document.createElement('canvas');
  private g!: WebGLRenderingContext;
  private p!: WebGLProgram;
  private u: Record<string, Loc> = {};
  private a: Record<string, number> = {};
  private bufA!: WebGLBuffer;
  private bufZ!: WebGLBuffer;
  private bufS!: WebGLBuffer;
  private bufPolvo!: WebGLBuffer;
  private sats = new Map<string, WebGLBuffer>();
  private satDatos = new Map<string, Float32Array>();
  private semillas = new Float32Array(PUNTOS * 2);
  private A: Forma3D | null = null;
  private Z: Forma3D | null = null;
  private clave = '';
  private t0 = -99;
  private dur = 1;
  private t = 0;
  /** tiempo de las órbitas: se acumula, para que cambiar de ritmo no las haga saltar */
  private ot = 0;
  private din: Din = dinCero();
  private vuelo = 1;
  private vivo = false;

  /** null si el navegador no tiene WebGL (entonces el ente se dibuja en 2D). */
  static crear(host: HTMLElement): Cuerpo | null {
    if (new URLSearchParams(location.search).has('sin3d')) return null;
    try {
      const c = new Cuerpo();
      if (!c.vivo) return null;
      host.prepend(c.canvas);
      return c;
    } catch (err) {
      console.warn('Sin cuerpo 3D:', err);
      return null;
    }
  }

  private constructor() {
    this.canvas.className = 'ente-cuerpo';
    this.canvas.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < this.semillas.length; i++) this.semillas[i] = Math.random();
    // el móvil puede quitarle el contexto a la página en segundo plano: se rehace al volver
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.vivo = false;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.iniciar();
      if (this.Z) {
        this.A = this.Z;
        this.subir(this.bufA, this.Z.datos);
        this.subir(this.bufZ, this.Z.datos);
      }
    });
    this.iniciar();
  }

  private iniciar() {
    const g = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!g) return;
    this.g = g;
    const p = g.createProgram()!;
    for (const [tipo, src] of [
      [g.VERTEX_SHADER, VS],
      [g.FRAGMENT_SHADER, FS],
    ] as const) {
      const s = g.createShader(tipo)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s) ?? 'shader');
      g.attachShader(p, s);
    }
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p) ?? 'programa');
    this.p = p;
    g.useProgram(p);
    for (const n of ['res', 'cen', 'esc', 'pt', 'dpr', 't', 'mx', 'wave', 'yaw', 'pitch', 'luz', 'caos', 'visto', 'frac', 'tg', 'mov', 'ot', 'niv', 'cae', 'vuelo', 'bal', 'eje', 'vaso', 'rueda', 'mon', 'suelo', 'key', 'fill', 'alerta', 'ptr', 'onda']) this.u[n] = g.getUniformLocation(p, n);
    for (const n of ['a0', 'n0', 'e0', 'a1', 'n1', 'e1', 's']) {
      this.a[n] = g.getAttribLocation(p, n);
      g.enableVertexAttribArray(this.a[n]);
    }
    // glifos
    const at = document.createElement('canvas');
    at.width = CELDAS * 48;
    at.height = 48;
    const c = at.getContext('2d')!;
    c.font = '600 40px ui-monospace,Menlo,Consolas,monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    [...'0101{}<>/+=*'].forEach((x, i) => c.fillText(x, i * 48 + 24, 26));
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, at);
    for (const [k, v] of [
      [g.TEXTURE_MIN_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
      [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
    ])
      g.texParameteri(g.TEXTURE_2D, k, v);
    this.bufA = g.createBuffer()!;
    this.bufZ = g.createBuffer()!;
    this.bufS = g.createBuffer()!;
    this.bufPolvo = g.createBuffer()!;
    this.subir(this.bufS, this.semillas);
    const polvo = new Float32Array(POLVO * F);
    for (let i = 0; i < POLVO; i++) polvo.set([Math.random(), Math.random(), 0, 0, 0, 1, 0.3, 0, TIPO.polvo, 0], i * F);
    this.subir(this.bufPolvo, polvo);
    this.sats.clear();
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.clearColor(0, 0, 0, 1);
    this.vivo = true;
  }

  private subir(b: WebGLBuffer, datos: Float32Array) {
    this.g.bindBuffer(this.g.ARRAY_BUFFER, b);
    this.g.bufferData(this.g.ARRAY_BUFFER, datos, this.g.STATIC_DRAW);
  }

  get forma() {
    return this.Z;
  }
  private get mx() {
    return this.dur <= 0 ? 1 : Math.min(1, Math.max(0, (this.t - this.t0) / this.dur));
  }

  /** Pasa a otra forma (si no lo es ya). `dur` en segundos; 0 = al instante. */
  poner(clave: string, crear: () => Forma3D, dur: number): Forma3D | null {
    if (clave === this.clave) return null;
    this.clave = clave;
    const nueva = crear();
    // si aún estaba cambiando, parte de donde está cada punto ahora mismo
    const mx = this.mx;
    if (this.A && this.Z && mx < 1) this.A = this.aMedias(mx);
    else this.A = this.Z ?? nueva;
    this.Z = nueva;
    this.t0 = this.t;
    this.dur = dur;
    if (this.vivo) {
      this.subir(this.bufA, this.A.datos);
      this.subir(this.bufZ, this.Z.datos);
    }
    return nueva;
  }

  private aMedias(mx: number): Forma3D {
    const a = this.A!;
    const z = this.Z!;
    const out = new Float32Array(z.datos.length);
    for (let i = 0; i < PUNTOS; i++) {
      const sx = this.semillas[i * 2];
      const sy = this.semillas[i * 2 + 1];
      const x = Math.min(1, Math.max(0, (mx - sx * 0.45) / 0.55));
      const m = x * x * (3 - 2 * x);
      const o = i * F;
      for (let j = 0; j < 8; j++) out[o + j] = a.datos[o + j] + (z.datos[o + j] - a.datos[o + j]) * m;
      const [pa, pz] = [situa(a.datos, o, this.ot, this.din), situa(z.datos, o, this.ot, this.din)];
      if (pa || pz) for (let j = 0; j < 6; j++) out[o + j] = (pa?.[j] ?? a.datos[o + j]) * (1 - m) + (pz?.[j] ?? z.datos[o + j]) * m;
      if (pa || pz) {
        out[o + 6] = a.datos[o + 6] * (pa?.[6] ?? 1) * (1 - m) + z.datos[o + 6] * (pz?.[6] ?? 1) * m;
        out[o + 7] = (pa ? 0 : a.datos[o + 7]) * (1 - m) + (pz ? 0 : z.datos[o + 7]) * m;
      }
      const tipo = m < 0.5 ? a.datos[o + 8] : z.datos[o + 8];
      out[o + 8] = tipo >= TIPO.orbita ? TIPO.normal : tipo;
      out[o + 9] = mezclaColor(a.datos[o + 9], z.datos[o + 9], m);
      const q = [out[o] + sx - 0.5, out[o + 1] + sy - 0.5, out[o + 2] + 0.1];
      const l = Math.hypot(q[0], q[1], q[2]) || 1;
      const b = Math.sin(m * Math.PI) * (0.25 + 0.7 * sy * sy) * this.vuelo;
      for (let j = 0; j < 3; j++) out[o + j] += (q[j] / l) * b;
    }
    return { ...z, datos: out, pt: a.pt + (z.pt - a.pt) * mx, giro: a.giro + (z.giro - a.giro) * mx };
  }

  /** Datos de la figura de un ayudante (la esfera ya está). */
  figura(clave: string, crear: () => Float32Array) {
    if (!this.satDatos.has(clave)) this.satDatos.set(clave, crear());
  }

  private atributos(b: WebGLBuffer, sufijo: '0' | '1') {
    const g = this.g;
    g.bindBuffer(g.ARRAY_BUFFER, b);
    g.vertexAttribPointer(this.a[`a${sufijo}`], 3, g.FLOAT, false, F * 4, 0);
    g.vertexAttribPointer(this.a[`n${sufijo}`], 3, g.FLOAT, false, F * 4, 12);
    g.vertexAttribPointer(this.a[`e${sufijo}`], 4, g.FLOAT, false, F * 4, 24);
  }

  pinta(o: Escena) {
    this.ot += Math.min(0.1, Math.max(0, o.t - this.t)) * o.movimiento;
    this.t = o.t;
    this.din = o.din;
    this.vuelo = o.vuelo;
    if (!this.vivo || !this.A || !this.Z) return;
    const { g, u } = this;
    const W = Math.round(o.w * o.dpr);
    const H = Math.round(o.h * o.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
      this.canvas.style.width = `${o.w}px`;
      this.canvas.style.height = `${o.h}px`;
    }
    g.viewport(0, 0, W, H);
    g.clear(g.COLOR_BUFFER_BIT);
    const mx = this.mx;
    const giro = this.A.giro + (this.Z.giro - this.A.giro) * mx;
    g.uniform2f(u.res, W, H);
    g.uniform1f(u.dpr, o.dpr);
    g.uniform1f(u.t, o.t % 3600);
    g.uniform1f(u.mov, o.movimiento);
    g.uniform1f(u.ot, this.ot);
    const q = o.din;
    g.uniform1f(u.niv, q.nivel);
    g.uniform1f(u.cae, q.cae);
    g.uniform1f(u.vuelo, o.vuelo);
    g.uniform4f(u.bal, q.ang, q.cargaI, q.cargaD, q.largo);
    g.uniform2f(u.eje, q.eje, q.plato);
    g.uniform2f(u.vaso, q.vaso[0], q.vaso[1]);
    g.uniform2f(u.rueda, q.rueda[0], q.rueda[1]);
    g.uniform1fv(u.mon, q.montones);
    g.uniform1f(u.suelo, q.suelo);
    g.uniform3fv(u.key, o.key);
    g.uniform3fv(u.fill, o.fill);
    g.uniform3f(u.alerta, 1, 0.36, 0.2);
    g.uniform3f(u.ptr, o.puntero.x * o.dpr, o.puntero.y * o.dpr, o.puntero.fuerza);
    const ondas = new Float32Array(9).fill(9);
    o.ondas.slice(-3).forEach((r, i) => ondas.set([r.x * o.dpr, r.y * o.dpr, r.edad], i * 3));
    g.uniform3fv(u.onda, ondas);
    g.bindBuffer(g.ARRAY_BUFFER, this.bufS);
    g.vertexAttribPointer(this.a.s, 2, g.FLOAT, false, 8, 0);

    // polvo del fondo
    g.uniform1f(u.mx, 1);
    g.uniform1f(u.tg, 0);
    g.uniform1f(u.luz, Math.min(1, o.luz));
    g.uniform1f(u.yaw, o.yaw);
    g.uniform1f(u.pitch, o.pitch);
    g.uniform1f(u.esc, 1);
    g.uniform1f(u.pt, 6);
    this.atributos(this.bufPolvo, '0');
    this.atributos(this.bufPolvo, '1');
    g.drawArrays(g.POINTS, 0, POLVO);

    // cuerpo
    g.uniform1f(u.mx, mx);
    g.uniform2f(u.cen, o.cx * o.dpr, o.cy * o.dpr);
    g.uniform1f(u.esc, o.esc);
    g.uniform1f(u.pt, (this.A.pt + (this.Z.pt - this.A.pt) * mx) * (0.6 + 0.4 * o.esc));
    g.uniform1f(u.wave, o.wave);
    g.uniform1f(u.yaw, o.yaw * giro);
    g.uniform1f(u.pitch, o.pitch * giro);
    g.uniform1f(u.luz, o.luz);
    g.uniform1f(u.caos, o.caos);
    g.uniform1f(u.visto, o.visto);
    g.uniform1f(u.frac, o.frac);
    this.atributos(this.bufA, '0');
    this.atributos(this.bufZ, '1');
    g.drawArrays(g.POINTS, 0, PUNTOS);

    // ayudantes
    g.uniform1f(u.mx, 1);
    g.uniform1f(u.caos, 0);
    g.uniform1f(u.visto, 1);
    for (const s of o.sats) {
      if (s.r < 1) continue;
      let b = this.sats.get(s.forma);
      if (!b) {
        b = g.createBuffer()!;
        this.subir(b, this.satDatos.get(s.forma) ?? esfera(PUNTOS_SAT));
        this.sats.set(s.forma, b);
      }
      g.uniform2f(u.cen, s.x * o.dpr, s.y * o.dpr);
      g.uniform1f(u.esc, s.r / 100);
      g.uniform1f(u.pt, Math.max(4.2, s.r * 0.13));
      g.uniform1f(u.wave, s.wave);
      g.uniform1f(u.yaw, s.yaw);
      g.uniform1f(u.pitch, s.pitch);
      g.uniform1f(u.luz, s.luz * o.luz);
      g.uniform1f(u.tg, s.tinte);
      this.atributos(b, '0');
      this.atributos(b, '1');
      g.drawArrays(g.POINTS, 0, PUNTOS_SAT);
    }
  }
}
