/* Pliegue: pieza 2, rastreo de piezas, en 3D (de la web del zip, es-exh.js).
   El exhibidor se arma pieza por pieza (planchuelas, módulos de unión, chapas) y después
   se suman las editoriales, plegadas. Con 'editorial', el exhibidor se va y queda una
   editorial que se despliega (primero el último pliegue) y se da vuelta.
   No tiene tiempos propios: script.js le pasa el estado del scroll con dibujarRastreo(). */
(()=>{
const cont=document.querySelector('.p2-3d'); if(!cont||!window.THREE||!window.EXH) return;
const cl=x=>Math.max(0,Math.min(1,x)), ss=t=>t*t*(3-2*t);
const f32=s=>{ const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u.buffer; };
let CENTRO=[0.05,0.78,0.1], RADIO=1.5; const VISTA={az:-140,el:11};
let LT=0.297, renderer, scene, camera, piezas=[], tiras=[], TG=null, FIN=1;
// pliegues de la editorial (los mismos del paso a paso del final de la página)
const PL=[{a:[0,0.766],b:[1,0.710],d:-1,e:0.0006},{a:[0,0.44],b:[1,0.56],d:1,e:0.0012},{a:[0,0.245],b:[1,0.27],d:-1,e:0.0018}];
function editorial(t,tx,txd,W,L){
  const x=new THREE.Vector3(...t.x).negate(), s=new THREE.Vector3(...t.s), n=new THREE.Vector3().crossVectors(x,s);
  const loc=(u,v)=>[(u-0.5)*W,(v-0.5)*L], lin=PL.map(f=>({a:loc(...f.a),b:loc(...f.b),d:f.d,e:f.e}));
  const lado=(l,p)=>(l.b[0]-l.a[0])*(p[1]-l.a[1])-(l.b[1]-l.a[1])*(p[0]-l.a[0]);
  const corta=(poly,l,arriba)=>{ const out=[]; for(let i=0;i<poly.length;i++){ const P=poly[i], Q=poly[(i+1)%poly.length], sp=lado(l,P), sq=lado(l,Q);
      if(arriba?sp>=0:sp<=0) out.push(P); if((sp>0&&sq<0)||(sp<0&&sq>0)){ const k=sp/(sp-sq); out.push([P[0]+(Q[0]-P[0])*k,P[1]+(Q[1]-P[1])*k]); } } return out; };
  let pz=[[[-W/2,-L/2],[W/2,-L/2],[W/2,L/2],[-W/2,L/2]]];
  lin.forEach(l=>{ const nv=[]; pz.forEach(p=>{ const A=corta(p,l,true), B=corta(p,l,false); if(A.length>2) nv.push(A); if(B.length>2) nv.push(B); }); pz=nv; });
  const caja=new THREE.Group(), grp=new THREE.Group(); caja.matrixAutoUpdate=false; grp.matrixAutoUpdate=false; grp.matrix.makeBasis(x,s,n).setPosition(...t.c); caja.add(grp);
  const fr=new THREE.MeshBasicMaterial({map:tx,side:THREE.FrontSide,transparent:true});
  const dorso=new THREE.MeshBasicMaterial({map:txd,side:THREE.BackSide,transparent:true});
  const lm=new THREE.LineBasicMaterial({color:0x111111,transparent:true});
  const objs=pz.map(p=>{
    const pos=[],uv=[],idx=[]; p.forEach(q=>{ pos.push(q[0],q[1],0); uv.push(q[0]/W+0.5,q[1]/L+0.5); });
    for(let i=1;i<p.length-1;i++) idx.push(0,i,i+1);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx);
    const o=new THREE.Group(); o.matrixAutoUpdate=false; o.add(new THREE.Mesh(g,fr)); o.add(new THREE.Mesh(g,dorso));
    // contorno de cada parte, sin las líneas de los pliegues (queda sólo la punteada impresa en la hoja)
    const enPl=(q,r)=>[0,1,2].some(k=>Math.abs(lado(lin[k],q))<1e-9&&Math.abs(lado(lin[k],r))<1e-9);
    const lp=[]; p.forEach((q,i)=>{ const r=p[(i+1)%p.length]; if(!enPl(q,r)) lp.push(q[0],q[1],0,r[0],r[1],0); });
    const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3)); o.add(new THREE.LineSegments(lg,lm));
    const cx=p.reduce((m,q)=>m+q[0],0)/p.length, cy=p.reduce((m,q)=>m+q[1],0)/p.length;
    o.userData.mueve=lin.map(l=>lado(l,[cx,cy])>0); grp.add(o); return o; });
  const ejes=lin.map(l=>{ const a=new THREE.Vector3(l.a[0],l.a[1],l.d*l.e), ax=new THREE.Vector3(l.b[0]-l.a[0],l.b[1]-l.a[1],0).normalize();
    const perp=new THREE.Vector3(-ax.y,ax.x,0), q=new THREE.Vector3(l.a[0],l.a[1],0).add(perp.clone().multiplyScalar(0.01));
    if(lado(l,[q.x,q.y])<0) perp.negate();
    const test=perp.clone().applyAxisAngle(ax,Math.PI/2); if(Math.sign(test.z)!==l.d) ax.negate();
    return {a,ax}; });
  scene.add(caja);
  return {caja,objs,ejes,mats:[fr,dorso,lm]};
}
// abierto[k]: 0 plegado, 1 abierto, para cada uno de los tres pliegues
function plegar(E,abierto){
  const R=E.ejes.map((e,k)=>new THREE.Matrix4().makeTranslation(e.a.x,e.a.y,e.a.z).multiply(new THREE.Matrix4().makeRotationAxis(e.ax,(1-abierto[k])*Math.PI*0.985)).multiply(new THREE.Matrix4().makeTranslation(-e.a.x,-e.a.y,-e.a.z)));
  E.objs.forEach(o=>{ const m=new THREE.Matrix4(); for(let k=R.length-1;k>=0;k--) if(o.userData.mueve[k]) m.multiply(R[k]); o.matrix.copy(m); o.matrixWorldNeedsUpdate=true; });
}
// separa el modelado en piezas, baja las chapas, apoya las editoriales sobre ellas y ordena el armado (sin THREE: se puede probar aparte)
const ESC=1.15;   // las editoriales, un poco más grandes
function preparar(D){
  const V=new Float32Array(f32(D.v)), T=new Uint16Array(f32(D.t)), E=new Uint16Array(f32(D.e)), n=V.length/3;
  const par=[...Array(n).keys()], fi=x=>{ while(par[x]!==x){ par[x]=par[par[x]]; x=par[x]; } return x; }, un=(a,b)=>{ a=fi(a); b=fi(b); if(a!==b) par[a]=b; };
  const mp={}; for(let i=0;i<n;i++){ const k=Math.round(V[i*3]*1e4)+','+Math.round(V[i*3+1]*1e4)+','+Math.round(V[i*3+2]*1e4); if(mp[k]!==undefined) un(i,mp[k]); else mp[k]=i; }
  for(let i=0;i<T.length;i+=3){ un(T[i],T[i+1]); un(T[i],T[i+2]); }
  for(let i=0;i<E.length;i+=2) un(E[i],E[i+1]);
  const G=new Map(), gr=r=>{ if(!G.has(r)) G.set(r,{t:[],e:[],v:[]}); return G.get(r); };
  for(let i=0;i<n;i++) gr(fi(i)).v.push(i);
  for(let i=0;i<T.length;i+=3) gr(fi(T[i])).t.push(T[i],T[i+1],T[i+2]);
  for(let i=0;i<E.length;i+=2) gr(fi(E[i])).e.push(E[i],E[i+1]);
  const caja=vs=>{ const mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9]; vs.forEach(i=>{ for(let k=0;k<3;k++){ mn[k]=Math.min(mn[k],V[i*3+k]); mx[k]=Math.max(mx[k],V[i*3+k]); } }); return {mn,mx}; };
  const P=i=>[V[i*3],V[i*3+1],V[i*3+2]], sub=(a,b)=>a.map((v,k)=>v-b[k]), add=(a,b)=>a.map((v,k)=>v+b[k]), mul=(a,f)=>a.map(v=>v*f), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const nor=a=>mul(a,1/Math.hypot(...a)), cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const lista=[...G.values()].map(c=>{
    const {mn,mx}=caja(c.v), dim=mx.map((v,k)=>v-mn[k]), ord=[...dim].sort((a,b)=>b-a);
    const tipo=c.v.length>30&&ord[0]<0.2?'modulo':ord[1]>0.1?'chapa':'planchuela';
    return {c,mn,mx,dim,ord,tipo,cen:mn.map((v,k)=>(v+mx[k])/2),vertical:dim[1]===Math.max(...dim)};
  });
  // bandejas (chapas con espesor): se achican desde abajo (55% de su alto), así siguen colgadas de su planchuela
  const bandejas=[];
  lista.filter(p=>p.tipo==='chapa'&&p.ord[2]>0.02).forEach(p=>{
    const wa=p.dim.indexOf(Math.max(...p.dim)), ot=[0,1,2].filter(k=>k!==wa), perf={};
    p.c.v.forEach(i=>{ const k=ot.map(o=>V[i*3+o].toFixed(4)).join(','); (perf[k]=perf[k]||[]).push(i); });
    const pf=Object.values(perf).map(vs=>{ const q=P(vs[0]); q[wa]=p.cen[wa]; return {vs,q}; }).sort((a,b)=>a.q[1]-b.q[1]);
    if(pf.length!==4) return;
    const bot=pf.slice(0,2), top=pf.slice(2), d=(a,b)=>Math.hypot(...sub(a.q,b.q));
    const pares=d(top[0],bot[0])+d(top[1],bot[1])<=d(top[0],bot[1])+d(top[1],bot[0])?[[bot[0],top[0]],[bot[1],top[1]]]:[[bot[1],top[0]],[bot[0],top[1]]];
    const caras=pares.map(([b,t])=>({b:t.q.map((v,k)=>v+(b.q[k]-v)*0.55),t:[...t.q]}));
    pares.forEach(([b,t])=>b.vs.forEach(i=>{ ot.forEach(o=>{ V[i*3+o]=t.q[o]+(V[i*3+o]-t.q[o])*0.55; }); }));
    const ax=[0,0,0]; ax[wa]=1;
    bandejas.push({p,caras,ax});
    const bb=caja(p.c.v); p.mn=bb.mn; p.mx=bb.mx;
  });
  // editoriales: apoyadas sobre la cara de adelante de su bandeja, con la base en el borde de abajo
  const L=D.l*ESC, W=D.w*ESC;
  const tiras=D.tiras.map(t=>{
    let B=null, bd=1e9; bandejas.forEach(b=>{ const dd=Math.hypot(...sub(b.p.cen,t.c)); if(dd<bd){ bd=dd; B=b; } });
    if(!B) return {...t};
    const cara=B.caras.map(f=>({f,k:dot(sub(add(f.b,f.t).map(v=>v/2),t.c),t.n)})).sort((a,b)=>b.k-a.k)[0].f;
    const s=nor(sub(cara.t,cara.b)); let nn=nor(cruz(B.ax,s)); if(dot(nn,t.n)<0) nn=mul(nn,-1);
    let x=nor(cruz(s,nn)); if(dot(x,t.x)<0) x=mul(x,-1);
    const c=add(add(t.c,mul(nn,dot(sub(cara.b,t.c),nn)+0.004)),mul(s,dot(sub(cara.b,t.c),s)+L/2));
    return {c,x,s,n:nn};
  });
  // orden de armado: planchuela, módulo de unión, la planchuela que sigue, su chapa (si tiene)... recorriendo las uniones
  const tol=.012, toca=(a,b)=>[0,1,2].every(k=>a.mn[k]-tol<=b.mx[k]&&b.mn[k]-tol<=a.mx[k]);
  lista.forEach(a=>{ a.vec=lista.filter(b=>b!==a&&toca(a,b)); });
  const orden=[], usado=new Set(), poner=p=>{ if(!usado.has(p)){ usado.add(p); orden.push(p); } }, libres=(p,t)=>p.vec.filter(x=>x.tipo===t&&!usado.has(x));
  const cola=[];
  const visitar=Pq=>{ libres(Pq,'modulo').forEach(M=>{ if(usado.has(M)) return; poner(M); libres(M,'planchuela').forEach(Q=>{ poner(Q); libres(Q,'chapa').forEach(poner); cola.push(Q); }); }); libres(Pq,'chapa').forEach(poner); };
  const inicios=lista.filter(p=>p.tipo==='planchuela').sort((a,b)=>(b.vertical-a.vertical)||a.mn[1]-b.mn[1]||a.cen[0]-b.cen[0]);
  inicios.forEach(p0=>{ if(usado.has(p0)) return; poner(p0); cola.push(p0); while(cola.length) visitar(cola.shift()); });
  // lo que no quedó unido (chapas colgadas, módulos sueltos) entra justo después de la planchuela más cercana
  const gap=(a,b)=>Math.hypot(...[0,1,2].map(k=>Math.max(0,a.mn[k]-b.mx[k],b.mn[k]-a.mx[k])));
  lista.filter(p=>!usado.has(p)).sort((a,b)=>(a.tipo==='chapa')-(b.tipo==='chapa')).forEach(p=>{
    let best=-1, bd=1e9; orden.forEach((q,k)=>{ if(q.tipo!=='planchuela') return; const g=gap(p,q); if(g<bd){ bd=g; best=k; } });
    let k=best+1; while(k<orden.length&&orden[k].tipo===p.tipo&&p.tipo==='chapa') k++;
    usado.add(p); orden.splice(k,0,p); });
  return {V,lista:orden,tiras,W,L};
}
const zoomDe=()=>window.innerWidth/1920;
function armarEscena(){
  const Q=preparar(window.EXH), V=Q.V;
  // encuadre: el centro y el tamaño del exhibidor (su esfera envolvente)
  { const mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9]; for(let i=0;i<V.length;i+=3) for(let k=0;k<3;k++){ mn[k]=Math.min(mn[k],V[i+k]); mx[k]=Math.max(mx[k],V[i+k]); }
    CENTRO=mn.map((v,k)=>(v+mx[k])/2); RADIO=Math.hypot(...mx.map((v,k)=>v-mn[k]))/2; }
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true}); renderer.setClearColor(0xffffff,0);
  cont.appendChild(renderer.domElement);
  scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(35,1,0.01,60);
  const pa=new THREE.BufferAttribute(V,3);
  const paso={planchuela:.2,modulo:.13,chapa:.3}; let s=0;
  piezas=Q.lista.map(p=>{
    const caras=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,transparent:true});
    const lin=new THREE.LineBasicMaterial({color:0x111111,transparent:true});
    const caja=new THREE.Group();
    if(p.c.t.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',pa); g.setIndex(p.c.t); caja.add(new THREE.Mesh(g,caras)); }
    if(p.c.e.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',pa); g.setIndex(p.c.e); caja.add(new THREE.LineSegments(g,lin)); }
    caja.visible=false; scene.add(caja); const r={caja,mats:[caras,lin],ini:s}; s+=paso[p.tipo]; return r;
  });
  // editoriales, plegadas. Frente y dorso (el archivo del dorso ya está espejado para leerse desde atrás)
  const tx=new THREE.TextureLoader().load('img/rastreo/editorial-frente.jpg?v=2',pedir), txd=new THREE.TextureLoader().load('img/rastreo/editorial-dorso.jpg',pedir);
  tx.anisotropy=txd.anisotropy=renderer.capabilities.getMaxAnisotropy();
  LT=Q.L;
  // como en el zip: las editoriales son lo último del armado, de a una
  s+=.3;
  tiras=Q.tiras.map((t,i)=>{ const e=editorial(t,tx,txd,Q.W,Q.L); e.t=t; e.ini=s+i*.18; plegar(e,[0,0,0]); e.caja.visible=false; return e; });
  FIN=s+Q.tiras.length*.18;
  TG=Q.tiras[3];
  new ResizeObserver(pedir).observe(cont);
}
function opac(mats,o){ mats.forEach(m=>{ m.opacity=o; m.depthWrite=o>0.98; }); }
function pose(tg,az,el,d,up){ az*=Math.PI/180; el*=Math.PI/180;
  return {tg:[...tg],pos:[tg[0]+d*Math.cos(el)*Math.sin(az),tg[1]+d*Math.sin(el),tg[2]+d*Math.cos(el)*Math.cos(az)],up:[...up]}; }
const distGeneral=()=>RADIO*.82/Math.sin(17.5*Math.PI/180)/Math.min(1,camera.aspect);   // entra entero, con un poco de aire
function vistaEditorial(abierto){
  const t=TG, s=t.s, fondo=t.c.map((v,k)=>v+s[k]*-0.3*LT), tg=fondo.map((v,k)=>v+(t.c[k]-v)*abierto);
  const d=(0.42+0.16*abierto)*ESC*Math.max(1,.9/Math.max(.3,camera.aspect));   // del mismo tamaño que en el zip
  return {tg,pos:tg.map((v,k)=>v+t.n[k]*d),up:[...s]};
}
const mezcla=(a,b,k)=>({tg:a.tg.map((v,i)=>v+(b.tg[i]-v)*k),pos:a.pos.map((v,i)=>v+(b.pos[i]-v)*k),up:a.up.map((v,i)=>v+(b.up[i]-v)*k)});
function cam(c){ camera.up.set(...c.up).normalize(); camera.position.set(...c.pos); camera.lookAt(...c.tg); }

// estado que manda script.js:
//   b   armado: piezas y al final las editoriales (0 → 1)
//   z   zoom a una editorial (0 → 1)      ab despliegue de cada pliegue [último, segundo, primero]
//   vu  la editorial se da vuelta (0 → 1)
let E={b:0,z:0,ab:[0,0,0],vu:0}, anim=0, ultW=0, ultH=0, ultPR=0;
// ya armado, el exhibidor queda girando despacio (9° por segundo, como en el zip) hasta el zoom
let giro=0, antes=null, visible=true;
function cuadro(){
  anim=0; if(!renderer) return;
  const w=cont.clientWidth, h=cont.clientHeight; if(!w||!h) return;
  const pr=Math.min(window.devicePixelRatio||1,2)*zoomDe();
  if(w!==ultW||h!==ultH||pr!==ultPR){ ultW=w; ultH=h; ultPR=pr; renderer.setPixelRatio(pr); renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
  // armado: cada pieza aparece de golpe, en orden; después las editoriales de a una
  const t=E.b*FIN+1e-6, fuera=1-ss(cl(E.z/.55));
  piezas.forEach(p=>{ p.caja.visible=t>=p.ini&&fuera>0.01; opac(p.mats,fuera); });
  tiras.forEach(e=>{ const esta=t>=e.ini;
    if(e.t===TG){ e.caja.visible=esta||E.z>0; opac(e.mats,1); }
    else { e.caja.visible=esta&&fuera>0.01; opac(e.mats,fuera); } });
  // la editorial elegida se despliega (primero el último pliegue) y después se da vuelta sobre su eje largo
  const ed=tiras.find(e=>e.t===TG), ab=E.ab.map(ss), todo=(ab[0]+ab[1]+ab[2])/3; plegar(ed,ab);
  const vu=ss(E.vu), c=new THREE.Vector3(...TG.c), ax=new THREE.Vector3(...TG.s).normalize();
  ed.caja.matrix.makeTranslation(c.x,c.y,c.z).multiply(new THREE.Matrix4().makeRotationAxis(ax,vu*Math.PI)).multiply(new THREE.Matrix4().makeTranslation(-c.x,-c.y,-c.z)); ed.caja.matrixWorldNeedsUpdate=true;
  // cámara: mientras se arma gira apenas; con el zoom va hacia la editorial
  const ahora=performance.now(), dt=antes===null?0:Math.min(100,ahora-antes)/1000; antes=null;
  let sigue=false;
  if(E.b>=1&&E.z<=0){ giro=(giro+dt*9)%360; sigue=visible; }
  else if(E.b<1&&giro){ const g0=giro>180?giro-360:giro, paso=dt*90;   // desarmando vuelve al frente
    giro=Math.abs(g0)<=paso?0:(g0-Math.sign(g0)*paso+360)%360; sigue=visible; }
  const g=pose(CENTRO,VISTA.az+6*(1-ss(E.b))+giro,VISTA.el,distGeneral(),[0,1,0]);
  cam(E.z>0?mezcla(g,vistaEditorial(todo),ss(E.z)):g);
  renderer.clear(); renderer.render(scene,camera);
  if(sigue){ antes=ahora; pedir(); }
}
new IntersectionObserver(es=>{ visible=es[0].isIntersecting; if(visible) pedir(); }).observe(cont);
function pedir(){ if(!anim) anim=requestAnimationFrame(cuadro); }
armarEscena();
window.dibujarRastreo=function(e){ Object.assign(E,e); pedir(); };
if(window.estadoRastreo) Object.assign(E,window.estadoRastreo);
pedir();
})();
