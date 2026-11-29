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
