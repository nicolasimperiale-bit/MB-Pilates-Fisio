/* MB Pilates Fisio — Simulador: ejercicios de Reformer (tandas).
   Tanda 1: boca arriba en el carro (variantes de footwork, correas en pies y manos, inversiones, semicírculo, de lado). */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build,ik2,limbDirs}=window.SIMM;
const {EXS,RF,springN,preload}=window.SIME;
const {DIRS,both,push,free,grip,pad,padF,hcFromC7,hipsOf,shOf,legTo,armTo,bisect,strapD,smooth,reg}=window.SIMH;
const G=9.81,deg=Math.PI/180;
const RSET=["resortes","barra","apoyacabezas","tope"];
const CUNA=["cuna","Tronco inclinado con cuña (adaptada)",["embarazo"]];
const BASE=["base","Boca arriba (clásico)",[]];
const pl=s=>[RF.pulley[0],(s=="L"?1:-1)*RF.pulley[1],RF.pulley[2]];
const corr=c=>({corta:-.08,media:0,larga:.08})[c.correas||"media"];

/* ---------- Postura boca arriba en el carro ----------
 o.legs: {mode:"bar"|"board"|"air"|"straps", ...}  o.arms: {mode:"rest"|"straps"|"air", f(t), e(t)}  o.flexT: flexión dorsal (cabeza elevada) */
function supine(an,c,t,o){
  const lat=[0,1,0],h=RF.head[c.apoyacabezas||"medio"],inc=c.variante=="cuna"?22:0,cab=c.variante=="cabeza";
  const flexT=(cab||inc)?0:(typeof o.flexT=="function"?o.flexT(t):(o.flexT||0)),tr=sag(180-inc);
  const d=DIRS({pel:tr,lum:tr,thr:flexT?sag(180-inc-flexT):tr});d.head=flexT?sag(180-inc-flexT-18):sag(180-Math.max(h,inc+5));
  const Ltr=an.pel+an.lum+an.thr,sc=an.H/1.7,barZ=RF.zc+RF.fbH[c.barra||"media"];
  const place=dd=>{const cr=RF.cr0-dd,C7=[cr+.18,0,RF.zc+an.back+Ltr*Math.sin(inc*deg)];return hcFromC7(an,C7,d)};
  const lg=o.legs,known=[],unk=[];let dd=0,F=0,ropeEnds=null;
  const legAir=(s,a,k,ab=0)=>{const th=N([Math.cos(a*deg),(s=="L"?1:-1)*Math.sin(ab*deg),Math.sin(a*deg)]);d["th"+s]=th;d["shk"+s]=N(rot(th,lat,k));d["ft"+s]=N(rot(d["shk"+s],lat,-75))};
  const armAt=(s,f,e)=>{const ua=sag(f);d["ua"+s]=ua;d["fa"+s]=N(rot(ua,lat,-e));d["hd"+s]=d["fa"+s]};
  // brazos
  const am=o.arms||{mode:"rest"};
  if(am.mode=="rest"){both(d,"ua",[1,0,-.02]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0])}
  else for(const s of["L","R"])armAt(s,am.f(t),am.e?am.e(t):0);
  // piernas en el aire o en correas
  const sides=["L","R"];
  if(lg.mode=="air"||lg.mode=="straps")for(const s of sides){const g=lg[s]||lg;legAir(s,g.a(t),g.k?g.k(t):0,g.ab?g.ab(t):0)}
  if(lg.mode=="bar"||lg.mode=="board"){
    const onBar=lg.single?[lg.single]:sides,other=sides.filter(x=>!onBar.includes(x));
    other.forEach(s=>legAir(s,90,90));
    const tgt=(s,dd2)=>{const y=(s=="L"?1:-1)*an.wHip;if(lg.mode=="board")return [RF.fbx-.02-an.ankH,y,RF.zc+.2];const off=lg.off?lg.off(s,t):[-.05,0,-.075];return A([RF.fbx,y,barZ],K(off,sc))};
    const reach=.985*(an.th+an.shk);
    const dist=(dd2,s)=>{const hip=hipsOf(an,place(dd2),lat)[s];return L(S(tgt(s,dd2),hip))};
    const s0=onBar[0],dEnd=dist(0,s0)>=reach?0:bisect(x=>dist(x,s0)-reach,0,RF.travel);
    dd=dEnd*(lg.ext?lg.ext(t):smooth(t));
    const HC=place(dd),hp=hipsOf(an,HC,lat);
    onBar.forEach(s=>{const T=tgt(s,dd);legTo(an,hp,d,s,T,[0,0,1],lg.mode=="board"?[0,0,1]:N(S(A(T,[.06*sc,0,.075*sc]),T)));
      const cp=lg.mode=="board"?A(T,[an.ankH,0,0]):A(T,K(lg.off?K(lg.off(s,t),-1):[.05,0,.075],sc));
      unk.push({seg:"ft"+s,pt:cp,dirs:[push([-1,0,0]),free([0,0,1],lg.mode=="board"?20:3)],name:(lg.mode=="board"?"Pie en la tabla ":"Pie en la barra ")+s})})}
  let HC=place(dd),sk=build(an,HC,lat,d);
  // correas (manos o pies): el carro se mueve según el largo de la correa
  const ends=am.mode=="straps"?["haL","haR"]:lg.mode=="straps"?["anL","anR"]:null;
  if(ends){ropeEnds=ends;const key=[an.H,an.M,c.variante,c.correas,c.apoyacabezas].join("|");
    if(!o._ref||o._ref.key!=key){const r0=build(an,place(0),lat,supineDirs0(o,an,c,lat));o._ref={key,D:L(S(pl("L"),r0.p[ends[0]]))}}
    const Ls=o._ref.D-.03+corr(c);dd=strapD(pl("L"),sk.p[ends[0]],Ls);HC=place(dd);sk=build(an,HC,lat,d);F=springN(c,dd+preload(c.tope||2));
    if(dd>0)ends.forEach((k,i)=>{const s=i?"R":"L",p=sk.p[k];known.push({seg:(k.startsWith("ha")?"hd":"ft")+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
    unk.push({seg:"thr",pt:A(sk.p.C7,[-.02,0,0]),dirs:[push([1,0,0])],name:"Hombreras"})}
  else if(lg.mode=="bar"||lg.mode=="board"){F=springN(c,dd+preload(c.tope||2));known.push({seg:"thr",pt:sk.p.C7,F:[F,0,0],name:"Hombreras (resortes)"})}
  // apoyos del tronco en el carro (o la cuña)
  const seg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"pel",pt:A(seg.pel.com,[0,0,-an.back]),dirs:padF(),name:"Carro (pelvis)"},{seg:"lum",pt:A(seg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Carro (zona lumbar)"});
  if(!flexT)unk.push({seg:"thr",pt:A(seg.thr.com,[0,0,-an.back]),dirs:pad(),name:inc?"Cuña (espalda)":"Carro (espalda alta)"});
  else unk.push({seg:"thr",pt:A(sk.p.XI,[0,0,-an.back]),dirs:pad(),name:"Carro (espalda baja)"});
  const rest=[];if(!flexT)rest.push("head");if(am.mode=="rest")rest.push("uaL","faL","hdL","uaR","faR","hdR");
  return {sk,known,unk,carriage:dd,springF:F,rest,ropeEnds,ropes:ends&&ends[0]=="haL",wedge:inc?{inc,from:sk.p.HC,to:sk.p.C7}:null}}
// postura en t=0 sin correas (para calcular el largo de la correa)
function supineDirs0(o,an,c,lat){const t=0,inc=c.variante=="cuna"?22:0,flexT=(c.variante=="cabeza"||inc)?0:(typeof o.flexT=="function"?o.flexT(0):(o.flexT||0)),tr=sag(180-inc);
  const d=DIRS({pel:tr,lum:tr,thr:flexT?sag(180-inc-flexT):tr});d.head=d.thr;
  const am=o.arms||{mode:"rest"},lg=o.legs;
  if(am.mode=="straps")for(const s of["L","R"]){const ua=sag(am.f(t));d["ua"+s]=ua;d["fa"+s]=N(rot(ua,lat,-(am.e?am.e(t):0)));d["hd"+s]=d["fa"+s]}
  if(lg.mode=="straps"||lg.mode=="air")for(const s of["L","R"]){const g=lg[s]||lg,a=g.a(t),k=g.k?g.k(t):0,ab=g.ab?g.ab(t):0;const th=N([Math.cos(a*deg),(s=="L"?1:-1)*Math.sin(ab*deg),Math.sin(a*deg)]);d["th"+s]=th;d["shk"+s]=N(rot(th,lat,k));d["ft"+s]=d["shk"+s]}
  return d}
const L1=(a,b)=>t=>lerp(a,b,smooth(t));
const sup=(id,n,def,fases,o,extra={})=>reg(Object.assign({id,n,m:"R",set:[...RSET,"variante"].concat(o.arms&&o.arms.mode=="straps"||o.legs.mode=="straps"?["correas"]:[]),def,fases,
  var:extra.var||[BASE,CUNA],pose(an,c,t){return supine(an,c,t,o)}},extra));

sup("slfootwork","Single Leg Footwork",{rojo:1,azul:1},["Una pierna en la barra, la otra en mesa","Empuje con una pierna","Pierna casi extendida"],
  {legs:{mode:"bar",single:"L"}});
sup("footworkball","Footwork con pelota entre rodillas",{rojo:2},["Rodillas flexionadas con la pelota","Empuje apretando la pelota","Piernas casi extendidas"],
  {legs:{mode:"bar"}},{nota:"La pelota entre las rodillas suma trabajo de aductores (no cuantificado)."});
sup("running","Running in Place",{rojo:2,azul:1},["Piernas casi extendidas en la barra","Un talón baja mientras el otro sube","Cambio de lado"],
  {legs:{mode:"bar",ext:()=>.85,off:(s,t)=>{const u=s=="L"?smooth(t):1-smooth(t);return [lerp(-.07,-.03,u),0,lerp(-.05,-.11,u)]}}});
sup("jumpboard","Jumpboard",{rojo:1,azul:1},["Rodillas flexionadas contra la tabla","Empuje (despegue)","Piernas extendidas"],
  {legs:{mode:"board",ext:t=>lerp(.35,1,smooth(t))}},
  {var:[["base","Saltos completos (clásico)",[]],["suave","Saltos bajos y resorte liviano (adaptada)",["lumbalgia","rodilla","suelo","tobillo"],{count:{azul:1}}],CUNA],
   nota:"El simulador muestra el empuje de forma cuasi-estática: no calcula el impacto del aterrizaje."});
sup("frogs","Frogs (correas en los pies)",{rojo:1,azul:1},["Ranas: rodillas flexionadas y abiertas","Extensión de piernas en diagonal","Piernas extendidas"],
  {legs:{mode:"straps",a:L1(70,35),k:L1(95,0),ab:L1(25,8)}});
sup("feetstraps","Feet in Straps: bajadas",{rojo:1,azul:1},["Piernas a 85°","Bajar las piernas con control","Piernas a 45°"],
  {legs:{mode:"straps",a:L1(85,45)}},
  {var:[BASE,["rodillas","Rodillas levemente flexionadas, rango corto (adaptada)",["ciatica"]],CUNA],
   poseVar:{rodillas:{legs:{mode:"straps",a:L1(85,60),k:()=>20}}}});
sup("armsupine","Arm Work en supino",{azul:1},["Brazos al techo con las correas","Presión hacia abajo","Brazos junto a la cadera"],
  {legs:{mode:"air",a:()=>90,k:()=>90},arms:{mode:"straps",f:L1(90,8)}});
sup("backstroke","Backstroke",{azul:1},["Recogido: rodillas al pecho, manos sobre la frente","Extender brazos y piernas","Brazos y piernas largos"],
  {flexT:25,legs:{mode:"air",a:L1(125,50),k:L1(110,0)},arms:{mode:"straps",f:L1(150,70),e:L1(90,0)}},
  {var:[BASE,CUNA]});
sup("coordination","Coordination",{azul:1,verde:1},["Piernas en mesa, cabeza elevada","Extensión de piernas con brazos presionando","Piernas largas a 45°"],
  {flexT:30,legs:{mode:"air",a:L1(90,45),k:L1(90,0)},arms:{mode:"straps",f:()=>12}},
  {var:[["base","Cabeza elevada (clásico)",[]],["cabeza","Cabeza apoyada, columna neutra (adaptada)",["hernia","osteoporosis","cervicalgia","diastasis"]]]});
// las variantes con otra postura
EXS.filter(e=>e.poseVar).forEach(e=>{const p0=e.pose;e.pose=function(an,c,t){const pv=e.poseVar[c.variante];if(!pv)return p0.call(this,an,c,t);if(!pv._o)pv._o=Object.assign({},pv);return supine(an,c,t,pv._o)}});

/* ---------- Short Spine y Long Spine: inversión con los pies en las correas ---------- */
function spine(an,c,t,longV){const lat=[0,1,0],known=[],unk=[];
  const s1=Math.min(1,t/.4),s2=Math.max(0,(t-.4)/.6);
  const lift=55*smooth(s2),flex=35*smooth(s2);
  const legA=t<.4?lerp(90,50,smooth(s1)):lerp(50,longV?150:170,smooth(s2));
  const knee=longV?0:(t>.75?lerp(0,95,smooth((t-.75)/.25)):0),ab=longV?lerp(0,18,smooth(s2)):0;
  const place=dd=>{const cr=RF.cr0-dd,C7=[cr+.18,0,RF.zc+an.back];const up=sag(lift);const td=K(up,-1);
    const d=DIRS({pel:N(rot(td,lat,-flex*.6)),lum:td,thr:N(rot(td,lat,flex*.4)),head:sag(180)});
    const HC=A(C7,K(up,an.pel+an.lum+an.thr));return {HC,d}};
  const mk=dd=>{const {HC,d}=place(dd);for(const s of["L","R"]){const th=N([Math.cos(legA*deg),(s=="L"?1:-1)*Math.sin(ab*deg),Math.sin(legA*deg)]);d["th"+s]=th;d["shk"+s]=N(rot(th,lat,knee));d["ft"+s]=d["shk"+s]}
    both(d,"ua",[1,0,-.02]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0]);return {HC,d}};
  const key=an.H+"|"+an.M+"|"+c.correas;
  if(!spine._r||spine._r.key!=key){const m0=mk(0);spine._r={key,D:L(S(pl("L"),build(an,m0.HC,lat,m0.d).p.anL))}}
  const Ls=spine._r.D-.03+corr(c);let m=mk(0),sk=build(an,m.HC,lat,m.d);
  const dd=strapD(pl("L"),sk.p.anL,Ls);m=mk(dd);sk=build(an,m.HC,lat,m.d);const F=springN(c,dd+preload(c.tope||2));
  if(dd>0)["L","R"].forEach(s=>{const p=sk.p["an"+s];known.push({seg:"ft"+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
  const seg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"thr",pt:A(sk.p.C7,[0,0,-an.back]),dirs:padF(),name:"Carro (escápulas)"},{seg:"thr",pt:A(sk.p.C7,[-.02,0,0]),dirs:[push([1,0,0])],name:"Hombreras"});
  if(lift<10)unk.push({seg:"pel",pt:A(seg.pel.com,[0,0,-an.back]),dirs:padF(),name:"Carro (pelvis)"},{seg:"lum",pt:A(seg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Carro (zona lumbar)"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["head","uaL","faL","hdL","uaR","faR","hdR"],ropeEnds:["anL","anR"]}}
reg({id:"shortspine",n:"Short Spine",m:"R",set:["resortes","tope","correas"],def:{rojo:1,azul:1},var:null,
  fases:["Piernas en las correas a 90°","Bajar las piernas a 45° (el carro sale)","Rodar hacia arriba en inversión y flexionar rodillas"],pose(an,c,t){return spine(an,c,t,false)}});
reg({id:"longspine",n:"Long Spine",m:"R",set:["resortes","tope","correas"],def:{rojo:1,azul:1},var:null,
  fases:["Piernas en las correas a 90°","Bajar las piernas a 45°","Inversión con piernas largas y abiertas"],pose(an,c,t){return spine(an,c,t,true)}});

/* ---------- Semicircle: puente con hombros contra las hombreras y extensión ---------- */
reg({id:"semicircle",n:"Semicircle",m:"R",set:RSET,def:{rojo:1,azul:1},
 fases:["Puente con los pies en la barra","El carro sale y la pelvis baja","Extensión de la columna al final"],
 pose(an,c,t){const lat=[0,1,0],barZ=RF.zc+RF.fbH[c.barra||"media"],sc=an.H/1.7,dd=.26*smooth(t),ext=22*smooth(t);
  const cr=RF.cr0-dd,C7=[cr+.18,0,RF.zc+an.back];const lift=lerp(26,8,smooth(t)),td=sag(180+lift);
  const d=DIRS({pel:N(rot(td,lat,ext*.5)),lum:td,thr:N(rot(td,lat,-ext*.5)),head:sag(180-RF.head[c.apoyacabezas||"medio"])});
  const HC=hcFromC7(an,C7,d),hp=hipsOf(an,HC,lat),known=[],unk=[];
  for(const s of["L","R"]){const y=(s=="L"?1:-1)*an.wHip,T=A([RF.fbx,y,barZ],K([-.05,0,-.075],sc));legTo(an,hp,d,s,T,[0,0,1],N([.4,0,1]));
    unk.push({seg:"ft"+s,pt:A(T,K([.05,0,.075],sc)),dirs:[push([-1,0,0]),free([0,0,1],3)],name:"Pie en la barra "+s})}
  both(d,"ua",[1,0,-.02]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope||2));known.push({seg:"thr",pt:sk.p.C7,F:[F,0,0],name:"Hombreras (resortes)"});
  unk.push({seg:"thr",pt:A(sk.p.C7,[0,0,-an.back]),dirs:pad(),name:"Carro (escápulas)"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["head","uaL","faL","hdL","uaR","faR","hdR"]}}});

/* ---------- Footwork de lado ---------- */
reg({id:"sidelegpress",n:"Side-lying Footwork",m:"R",set:["resortes","barra","tope"],def:{rojo:1},
 fases:["De lado, rodillas flexionadas en la barra","Empuje con las dos piernas","Piernas casi extendidas"],
 pose(an,c,t){const lat=[0,0,1],barZ=RF.zc+RF.fbH[c.barra||"media"],sc=an.H/1.7,ant=[0,-1,0];
  const d=DIRS({});const zH=RF.zc+an.wHip*1.15;
  const place=dd=>{const cr=RF.cr0-dd;return [cr+.18+an.pel+an.lum+an.thr,0,zH]};
  const tgt=s=>[RF.fbx-.05*sc,-.06,barZ+(s=="L"?.07:-.03)];
  const reach=.985*(an.th+an.shk),dist=dd=>L(S(tgt("R"),hipsOf(an,place(dd),lat).R));
  const dEnd=dist(0)>=reach?0:bisect(x=>dist(x)-reach,0,RF.travel),dd=dEnd*smooth(t),HC=place(dd),hp=hipsOf(an,HC,lat);
  const known=[],unk=[];
  for(const s of["L","R"]){legTo(an,hp,d,s,tgt(s),ant,[0,0,1]);unk.push({seg:"ft"+s,pt:A(tgt(s),[.04,0,0]),dirs:[push([-1,0,0]),free([0,0,1],3)],name:"Pie en la barra "+s})}
  d.uaR=[-1,0,0];d.faR=N([0,-1,.3]);d.hdR=d.faR;d.uaL=[1,0,0];d.faL=[1,0,0];d.hdL=[1,0,0];d.head=[-1,0,0];
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope||2));known.push({seg:"thr",pt:sk.p.shR,F:[F,0,0],name:"Hombrera (resortes)"});
  const seg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"pel",pt:A(seg.pel.com,[0,0,-an.wHip*1.1]),dirs:padF(),name:"Carro (cadera de abajo)"},{seg:"thr",pt:A(seg.thr.com,[0,0,-an.wSh*.9]),dirs:padF(),name:"Carro (hombro de abajo)"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["head","uaL","faL","hdL","uaR","faR","hdR"]}}});
})();

/* =====================  TANDA 2: CAJÓN (long box y short box)  ===================== */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build,ik2,limbDirs}=window.SIMM;
const {EXS,RF,springN,preload}=window.SIME;
const {DIRS,both,push,free,grip,pad,padF,shOf,hipsOf,legTo,armTo,bisect,strapD,smooth,reg}=window.SIMH;
const deg=Math.PI/180,pl=s=>[RF.pulley[0],(s=="L"?1:-1)*RF.pulley[1],RF.pulley[2]];
const corr=c=>({corta:-.08,media:0,larga:.08})[c.correas||"media"];
const BOXSET=["resortes","tope","correas","cajon","variante"];
const LB=.75;                                  // largo del long box
const ESTEN=["neutra","Pelvis apoyada en leve flexión, sin extender la zona lumbar (adaptada)",["estenosis"]];
const EMB_NS="Embarazo: la adaptación es hacerlo sentado o arrodillado (otra posición); acá se muestra la versión boca abajo.";

/* Boca abajo sobre el long box con la cabeza hacia las poleas (Pulling Straps, T-Pull, Breaststroke) */
function proneLB(an,c,t,o,ref){const lat=[0,-1,0],top=RF.zc+RF.box[c.cajon||"baja"],neutra=c.variante=="neutra";
  const ext=neutra?Math.min(6,o.ext(t)):o.ext(t),pelF=neutra?8:0;           // extensión dorsal; en la adaptada la pelvis queda en leve flexión
  const d=DIRS({pel:N(rot([-1,0,0],lat,-pelF)),lum:N(rot([-1,0,0],lat,-ext*.25)),thr:N(rot([-1,0,0],lat,-ext)),head:N(rot([-1,0,0],lat,-ext-8))});
  // piernas largas detrás, un poco elevadas (glúteos e isquios sostienen)
  both(d,"th",N([1,0,.05]));both(d,"shk",N([1,0,.05]));both(d,"ft",[0,0,-1]);
  for(const s of["L","R"]){const u=o.arm(s,t);d["ua"+s]=u.ua;d["fa"+s]=u.fa;d["hd"+s]=u.fa}
  const place=dd=>{const br=RF.cr0-dd+.03,HC=[br+.06+an.pel+an.lum+an.thr*.55,0,top+an.back];return {HC,br}};
  const key=[an.H,an.M,c.correas,c.cajon,c.variante,o.id].join("|");
  if(!ref.r||ref.r.key!=key){const d0=Object.assign({},d);for(const s of["L","R"]){const u=o.arm(s,0);d0["ua"+s]=u.ua;d0["fa"+s]=u.fa;d0["hd"+s]=u.fa}
    ref.r={key,D:L(S(pl("L"),build(an,place(0).HC,lat,d0).p.haL))}}
  let sk=build(an,place(0).HC,lat,d);const Ls=ref.r.D-.03+corr(c),dd=strapD(pl("L"),sk.p.haL,Ls),pp=place(dd);sk=build(an,pp.HC,lat,d);
  const F=springN(c,dd+preload(c.tope||2)),known=[],unk=[];
  if(dd>0)["L","R"].forEach(s=>{const p=sk.p["ha"+s];known.push({seg:"hd"+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
  const sg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"pel",pt:A(sg.pel.com,[0,0,-an.back]),dirs:padF(),name:"Cajón (pelvis)"},{seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:padF(),name:"Cajón (abdomen)"});
  if(ext<10)unk.push({seg:"thr",pt:A(sk.p.XI,[0,0,-an.back]),dirs:pad(),name:"Cajón (pecho)"});
  ["L","R"].forEach(s=>{const kn=sk.p["kn"+s];if(kn[0]<pp.br+LB)unk.push({seg:"th"+s,pt:A(A(sk.p["hip"+s],kn),[0,0,0]).map(v=>v/2),dirs:pad(),name:"Cajón (muslos)"})});
  return {sk,known,unk,carriage:dd,springF:F,ropes:true,box:{x:pp.br+LB/2+dd,len:LB}}}
const R1={},R2={},R3={};
const armS=(f,e=0,ab=0)=>(s)=>{const sg=s=="L"?-1:1;          // ángulo del brazo: 180 = hacia la cabeza (poleas), 0 = hacia la cadera
  const ua=N([Math.cos(f*deg),sg*Math.sin(ab*deg),Math.sin(f*deg)*.0-Math.abs(Math.sin(f*deg))]);return {ua,fa:N(rot(ua,[0,1,0],e))}};
reg({id:"pullstraps",n:"Pulling Straps (Long Box)",m:"R",set:BOXSET,def:{azul:1},var:[["base","Clásico",[]],ESTEN],
 fases:["Brazos adelante hacia las poleas","Tirar de las correas hacia la cadera","Brazos junto al cuerpo, pecho levemente elevado"],
 pose(an,c,t){return proneLB(an,c,t,{id:"ps",ext:t=>lerp(0,15,smooth(t)),arm:(s,t)=>{const f=lerp(190,355,smooth(t)),ua=N([Math.cos(f*deg),(s=="L"?-1:1)*.08,-Math.abs(Math.sin(f*deg))-.05]);return {ua,fa:ua}}},R1)}});
reg({id:"tpull",n:"T-Pull (Long Box)",m:"R",set:BOXSET,def:{verde:1},var:[["base","Clásico",[]],ESTEN],nota:EMB_NS,
 fases:["Brazos colgando hacia adelante","Abrir los brazos en T hacia atrás","Brazos en T, escápulas juntas"],
 pose(an,c,t){return proneLB(an,c,t,{id:"tp",ext:t=>lerp(0,12,smooth(t)),arm:(s,t)=>{const u=smooth(t),sg=s=="L"?-1:1;const ua=N([lerp(-.55,.25,u),sg*lerp(.2,.95,u),lerp(-.8,.12,u)]);return {ua,fa:ua}}},R2)}});
reg({id:"breaststroke",n:"Breaststroke (Long Box)",m:"R",set:BOXSET,def:{verde:1},var:[["base","Clásico",[]],["neutra","Pelvis en leve flexión y rango corto, sin extensión lumbar (adaptada)",["estenosis"]]],nota:EMB_NS,
 fases:["Codos flexionados junto al pecho","Extender los brazos hacia adelante con el pecho elevado","Abrir los brazos hacia la cadera"],
 pose(an,c,t){return proneLB(an,c,t,{id:"bs",ext:t=>t<.5?lerp(0,18,smooth(t*2)):18,arm:(s,t)=>{const sg=s=="L"?-1:1;
   if(t<.5){const u=smooth(t*2),ua=N([lerp(.15,-1,u),sg*.15,lerp(-.95,-.15,u)]),fa=N([lerp(-1,-1,u),sg*.05,lerp(.1,-.1,u)]);return {ua,fa}}
   const u=smooth((t-.5)*2),ua=N([lerp(-1,.85,u),sg*Math.sin(u*Math.PI)*.95,lerp(-.15,.1,u)]);return {ua,fa:ua}}},R3)}});

/* Boca abajo sobre el long box, cabeza hacia la barra (Swan on Long Box, Hamstring Curl) */
function proneLBbar(an,c,t,o){const lat=[0,1,0],top=RF.zc+RF.box[c.cajon||"baja"],barZ=RF.zc+RF.fbH[c.barra||"media"];
  const ext=o.ext(t),d=DIRS({pel:[1,0,0],lum:N(rot([1,0,0],lat,-ext*.3)),thr:N(rot([1,0,0],lat,-ext)),head:N(rot([1,0,0],lat,-ext-10))});
  both(d,"th",N([-1,0,.04]));for(const s of["L","R"]){d["shk"+s]=N(rot(d["th"+s],lat,o.knee?o.knee(t):0));d["ft"+s]=N(rot(d["shk"+s],lat,-80))}
  return {lat,top,barZ,d,ext}}
reg({id:"swanbox",n:"Swan on Long Box",m:"R",set:["resortes","barra","tope","cajon"],def:{rojo:1},
 fases:["Boca abajo, manos en la barra, codos flexionados","Empujar la barra: el carro se aleja","Extensión de columna con brazos largos"],
 pose(an,c,t){const P=proneLBbar(an,c,t,{ext:t=>lerp(0,22,smooth(t))}),{lat,top,barZ,d}=P;const La=an.ua+an.fa+an.hd*.4,ext=lerp(.72,.99,smooth(t));
  const hand=y=>[RF.fbx,y,barZ+.02];
  const placeHC=dd=>[RF.cr0-dd+.06+LB-.05-an.pel-an.lum*.6,0,top+an.back];
  const shAt=dd=>shOf(an,placeHC(dd),lat,d);
  const dd=bisect(x=>L(S(hand(an.wSh),shAt(x).L))-La*ext,0,.6),HC=placeHC(dd),sh=shAt(dd);
  for(const s of["L","R"])armTo(an,sh[s],d,s,hand((s=="L"?1:-1)*an.wSh),[0,0,1]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope||2)),known=[],unk=[];
  known.push({seg:"pel",pt:A(HC,[0,0,-an.back]),F:[F,0,0],name:"Cajón sobre el carro (resortes)"});
  const sg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Cajón (pelvis)"},{seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Cajón (abdomen)"});
  ["L","R"].forEach(s=>unk.push({seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Mano en la barra "+s},{seg:"th"+s,pt:sk.p["kn"+s],dirs:pad(),name:"Cajón (muslos)"}));
  return {sk,known,unk,carriage:dd,springF:F,box:{x:RF.cr0-dd+.06+LB/2,len:LB},rest:["shkL","ftL","shkR","ftR"]}}});
reg({id:"hamcurl",n:"Hamstring Curl (Long Box)",m:"R",set:["resortes","tope","correas","cajon"],def:{rojo:1},nota:"Embarazo: la adaptación de la guía es hacerlo de lado o de pie con banda (otra posición); acá se muestra la versión boca abajo.",
 fases:["Boca abajo, pies en las correas, piernas largas","Flexionar las rodillas contra los resortes","Rodillas a 100°"],
 pose(an,c,t){const P=proneLBbar(an,c,t,{ext:()=>4,knee:t=>-lerp(0,100,smooth(t))}),{lat,top,d}=P;
  both(d,"ua",N([.3,0,-1]));both(d,"fa",N([1,0,-.1]));both(d,"hd",[1,0,0]);
  const placeHC=dd=>[RF.cr0-dd+.06+.22,0,top+an.back];
  const key=[an.H,an.M,c.correas,c.cajon].join("|");if(!R1.h||R1.h.key!=key){const d0=Object.assign({},d);for(const s of["L","R"]){d0["shk"+s]=d0["th"+s]}R1.h={key,D:L(S(pl("L"),build(an,placeHC(0),lat,d0).p.anL))}}
  let sk=build(an,placeHC(0),lat,d);const Ls=R1.h.D-.03+corr(c),dd=strapD(pl("L"),sk.p.anL,Ls),HC=placeHC(dd);sk=build(an,HC,lat,d);
  const F=springN(c,dd+preload(c.tope||2)),known=[],unk=[];
  if(dd>0)["L","R"].forEach(s=>{const p=sk.p["an"+s];known.push({seg:"ft"+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
  const sg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  unk.push({seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Cajón (pelvis)"},{seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Cajón (abdomen)"},{seg:"thr",pt:A(sg.thr.com,[0,0,-an.back]),dirs:pad(),name:"Cajón (pecho)"});
  ["L","R"].forEach(s=>unk.push({seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Manos en el cajón "+s},{seg:"th"+s,pt:A(sk.p["hip"+s],K(N(S(sk.p["kn"+s],sk.p["hip"+s])),an.th*.5)),dirs:pad(),name:"Cajón (muslos)"}));
  return {sk,known,unk,carriage:dd,springF:F,ropeEnds:["anL","anR"],box:{x:RF.cr0-dd+.06+LB/2,len:LB},rest:["head"]}}});

/* Sentado en el short box (frente a la barra, pies bajo la correa) */
function shortBox(an,c,o){const lat=o.lat||[0,1,0],top=RF.zc+RF.box[c.cajon||"baja"],barZ=RF.zc+RF.fbH[c.barra||"media"];
  const strap=[RF.fbx-.03,0,barZ+.05],reach=.96*(an.th+an.shk);
  const HC=o.HC||[strap[0]-Math.sqrt(Math.max(.01,reach*reach-(top+.08-strap[2])**2)),0,top+.08];return {lat,top,barZ,strap,HC}}
function seatUnk(an,sk,HC,unk,feet){unk.push({seg:"pel",pt:A(HC,[-.02,0,-.08]),dirs:padF(),name:"Cajón (asiento)"});
  (feet||["L","R"]).forEach(s=>unk.push({seg:"ft"+s,pt:sk.p["an"+s],dirs:grip(),name:"Pie bajo la correa "+s}))}
reg({id:"sideover",n:"Short Box: Side Over",m:"R",set:["barra","cajon","variante"],def:{rojo:2},var:[["base","Rango completo",[]],["corto","Rango corto, sin flexión anterior ni rotación (adaptada)",["hernia"]]],
 fases:["Sentado de lado, tronco vertical","Inclinación lateral hacia el suelo","Rango final de flexión lateral"],
 pose(an,c,t){const lat=[-1,0,0],top=RF.zc+RF.box[c.cajon||"baja"],a=(c.variante=="corto"?22:55)*smooth(t);
  const HC=[RF.cr0+.55,0,top+.08];const d=DIRS({pel:N(rot([0,0,1],[0,1,0],-a*.25)),lum:N(rot([0,0,1],[0,1,0],-a*.6)),thr:N(rot([0,0,1],[0,1,0],-a)),head:N(rot([0,0,1],[0,1,0],-a*1.1))});
  const hp=hipsOf(an,HC,lat),barZ=RF.zc+RF.fbH[c.barra||"media"];
  legTo(an,hp,d,"R",[RF.fbx-.03,.15,barZ+.05],[0,1,0],[0,1,0]);
  d.thL=N([.15,1,-.1]);d.shkL=N([0,0,-1]);d.ftL=[0,1,0];
  const arm=N(rot([0,0,1],[0,1,0],-a-10));both(d,"ua",arm);both(d,"fa",arm);both(d,"hd",arm);
  const sk=build(an,HC,lat,d),known=[],unk=[];
  unk.push({seg:"pel",pt:A(HC,[0,0,-.08]),dirs:padF(),name:"Cajón (asiento)"},{seg:"ftR",pt:sk.p.anR,dirs:grip(),name:"Pie bajo la correa"},{seg:"thL",pt:sk.p.knL,dirs:pad(),name:"Cajón (rodilla de abajo)"});
  return {sk,known,unk,carriage:0,springF:0,box:{x:HC[0],len:.42},rest:["shkL","ftL"]}}});
reg({id:"climbtree",n:"Short Box: Climb a Tree",m:"R",set:["barra","cajon"],def:{rojo:2},
 fases:["Sentado alto, una pierna arriba tomada con las manos","Rodar hacia atrás en C caminando con las manos por la pierna","Rango final en flexión"],
 pose(an,c,t){const B=shortBox(an,c,{}),{lat,HC,strap}=B,u=smooth(t);
  const ap=lerp(0,45,u),fl=lerp(0,40,u);const d=DIRS({pel:sag(90+ap),lum:N(rot(sag(90+ap),lat,fl*.5)),thr:N(rot(sag(90+ap),lat,fl)),head:N(rot(sag(90+ap),lat,fl+15))});
  const hp=hipsOf(an,HC,lat);legTo(an,hp,d,"R",[strap[0],-an.wHip,strap[2]],[0,0,1],[0,0,1]);
  const legA=lerp(80,95,u);d.thL=sag(legA);d.shkL=sag(legA);d.ftL=sag(legA+80);
  const sk0=build(an,HC,lat,d),tgt=A(sk0.p.HC,K(sag(legA),an.th*lerp(1.3,.9,u)));
  const sh=shOf(an,HC,lat,d);for(const s of["L","R"])armTo(an,sh[s],d,s,A(tgt,[0,(s=="L"?1:-1)*.06,0]),[0,0,-1]);
  const sk=build(an,HC,lat,d),unk=[];seatUnk(an,sk,HC,unk,["R"]);
  return {sk,known:[],unk,carriage:0,springF:0,box:{x:HC[0],len:.42},nota2:"Las manos sostienen la pierna de arriba (fuerza interna, no se calcula aparte)."}}});
reg({id:"shortboxtwist",n:"Short Box: Twist & Reach",m:"R",set:["barra","cajon","variante"],def:{rojo:2},
 var:[["base","Rotación + alcance hacia atrás (clásico)",[]],["corto","Rotación corta, sentado alto en neutro (adaptada)",["osteoporosis","escoliosis"]]],
 fases:["Sentado alto, brazos en T","Rotación del tronco","Alcance hacia atrás inclinando el tronco"],
 pose(an,c,t){const B=shortBox(an,c,{}),{lat,HC,strap}=B,corto=c.variante=="corto";
  const r1=smooth(Math.min(1,t/.5))*(corto?22:45),r2=corto?0:smooth(Math.max(0,(t-.5)/.5));
  const tilt=lerp(0,40,r2),flex=lerp(0,25,r2);
  const d=DIRS({pel:sag(90+tilt*.8),lum:N(rot(sag(90+tilt),lat,flex*.4)),thr:N(rot(sag(90+tilt),lat,flex)),head:N(rot(sag(90+tilt),lat,flex+5))});
  d.latSh=N(rot(lat,[0,0,1],r1));
  const hp=hipsOf(an,HC,lat);for(const s of["L","R"])legTo(an,hp,d,s,[strap[0],(s=="L"?1:-1)*an.wHip,strap[2]],[0,0,1],[0,0,1]);
  for(const s of["L","R"]){const u=N(K(d.latSh,s=="L"?1:-1));const arm=r2>0&&s=="L"?N(A(u,[-r2*.8,0,-r2*.2])):u;d["ua"+s]=arm;d["fa"+s]=arm;d["hd"+s]=arm}
  const sk=build(an,HC,lat,d),unk=[];seatUnk(an,sk,HC,unk);
  return {sk,known:[],unk,carriage:0,springF:0,box:{x:HC[0],len:.42}}}});
reg({id:"boxarms",n:"Box sentado: serie de brazos",m:"R",set:["resortes","tope","correas","cajon"],def:{amarillo:1},
 fases:["Sentado alto mirando las poleas, brazos adelante","Bíceps: flexión de codos contra las correas","Codos flexionados"],
 pose(an,c,t){const lat=[0,-1,0],top=RF.zc+RF.box[c.cajon||"baja"],u=smooth(t);
  const d=DIRS({pel:[0,0,1],lum:[0,0,1],thr:[0,0,1],head:[0,0,1]});
  both(d,"th",[-1,0,-.05]);both(d,"shk",N([-.2,0,-1]));both(d,"ft",[-1,0,0]);
  const ua=N([-1,0,.05]);for(const s of["L","R"]){d["ua"+s]=ua;d["fa"+s]=N(rot(ua,lat,-lerp(0,110,u)));d["hd"+s]=d["fa"+s]}
  const placeHC=dd=>[RF.cr0-dd+.45,0,top+.08];
  const key=[an.H,an.M,c.correas,c.cajon].join("|");if(!R2.b||R2.b.key!=key){const d0=Object.assign({},d);both(d0,"fa",ua);R2.b={key,D:L(S(pl("L"),build(an,placeHC(0),lat,d0).p.haL))}}
  let sk=build(an,placeHC(0),lat,d);const Ls=R2.b.D-.03+corr(c)-.15,dd=strapD(pl("L"),sk.p.haL,Ls),HC=placeHC(dd);sk=build(an,HC,lat,d);
  const F=springN(c,dd+preload(c.tope||2)),known=[],unk=[];
  if(dd>0)["L","R"].forEach(s=>{const p=sk.p["ha"+s];known.push({seg:"hd"+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
  unk.push({seg:"pel",pt:A(HC,[0,0,-.08]),dirs:padF(),name:"Cajón (asiento)"});["L","R"].forEach(s=>unk.push({seg:"ft"+s,pt:A(sk.p["an"+s],[0,0,-an.ankH]),dirs:padF(),name:"Pie en el carro "+s}));
  return {sk,known,unk,carriage:dd,springF:F,ropes:true,box:{x:HC[0]+dd,len:.42}}}});
reg({id:"horseback",n:"Horseback (Box)",m:"R",set:["resortes","tope","correas","cajon"],def:{amarillo:1},
 fases:["A horcajadas sobre el cajón, tronco redondeado","Tirar de las correas y elevar la pelvis apretando las piernas","Arriba, tronco largo"],
 pose(an,c,t){const lat=[0,-1,0],top=RF.zc+RF.box[c.cajon||"baja"],u=smooth(t);
  const fl=lerp(30,5,u);const d=DIRS({pel:[0,0,1],lum:N(rot([0,0,1],lat,fl*.4)),thr:N(rot([0,0,1],lat,fl)),head:N(rot([0,0,1],lat,fl*.6))});
  for(const s of["L","R"]){const sg=s=="L"?1:-1;d["th"+s]=N([-.15,-sg*.55,-.82]);d["shk"+s]=N([.4,-sg*.1,-.9]);d["ft"+s]=[-1,0,0]}
  const ua=N([-1,0,lerp(-.2,-.6,u)]);both(d,"ua",ua);both(d,"fa",ua);both(d,"hd",ua);
  const placeHC=dd=>[RF.cr0-dd+.5,0,top+.07+lerp(0,.06,u)];
  const key=[an.H,an.M,c.correas,c.cajon].join("|");if(!R3.h||R3.h.key!=key){R3.h={key,D:L(S(pl("L"),build(an,placeHC(0),lat,d).p.haL))}}
  let sk=build(an,placeHC(0),lat,d);const Ls=R3.h.D-.03+corr(c),dd=strapD(pl("L"),sk.p.haL,Ls),HC=placeHC(dd);sk=build(an,HC,lat,d);
  const F=springN(c,dd+preload(c.tope||2)),known=[],unk=[];
  if(dd>0)["L","R"].forEach(s=>{const p=sk.p["ha"+s];known.push({seg:"hd"+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})});
  if(u<.15)unk.push({seg:"pel",pt:A(HC,[0,0,-.07]),dirs:padF(),name:"Cajón (asiento)"});
  ["L","R"].forEach(s=>{const sg=s=="L"?1:-1;unk.push({seg:"th"+s,pt:A(sk.p["hip"+s],K(N(S(sk.p["kn"+s],sk.p["hip"+s])),an.th*.45)),dirs:[push([0,sg,.35]),free([1,0,0],8),free([0,0,1],8)],name:"Muslo contra el cajón "+s})});
  return {sk,known,unk,carriage:dd,springF:F,ropes:true,box:{x:HC[0]+dd,len:.42}}}});
})();
