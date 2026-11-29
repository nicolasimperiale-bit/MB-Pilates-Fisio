/* MB Pilates Fisio — Simulador: máquinas y ejercicios.
   Cada ejercicio arma la postura del cuerpo para una fase t (0 → 1) respetando la máquina y sus ajustes,
   y declara las fuerzas conocidas (resortes) y los apoyos (reacciones a resolver). */
(function(){
const {A,S,K,D,N,L,sag,rot,lerp,build,ik2,limbDirs}=window.SIMM;
const G=9.81,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);

/* ---------- Máquinas (medidas típicas, editables a futuro) ---------- */
const RF={zc:.38,Lc:.95,cr0:.70,fbx:2.05,plat:[2.12,2.42],platZ:.40,pulley:[.05,.28,.95],travel:.80,
  fbH:{baja:.12,media:.22,alta:.32},head:{plano:0,medio:18,alto:32},strap:{corta:1.02,media:1.14,larga:1.26},box:{baja:.22,alta:.30}};
const TW={zt:.62,len:2.0,post:.05,anchor:{alta:1.05,baja:.70},rest:.55,travel:.80};
const SPRING_COLORS=[["rojo","Rojo","#d33"],["azul","Azul","#2b6fd6"],["verde","Verde","#2a9d55"],["amarillo","Amarillo","#e0b400"]];
const DEF_SPRINGS={rojo:[6,22],azul:[4.5,16],verde:[3.5,12],amarillo:[2,7]};   // kg en reposo → kg con recorrido completo (genéricos)
const DEF_TOWER={liviano:[2,6],pesado:[4,10]};
// fuerza total (N) de los resortes enganchados para una extensión e (m)
function springN(cfg,e){if(e<0)return 0;let kg=0;const fr=Math.min(1.2,e/RF.travel);
  for(const [c] of SPRING_COLORS){const n=cfg.count[c]||0,v=cfg.kg[c]||DEF_SPRINGS[c];kg+=n*(v[0]+(v[1]-v[0])*fr)}
  return kg*G}
const preload=g=>.05*(g-1);   // el tope (engranaje) estira previamente los resortes

/* ---------- Ayudas de postura ---------- */
const DIRS=(o)=>Object.assign({pel:[-1,0,0],lum:[-1,0,0],thr:[-1,0,0],head:[-1,0,0],
  thL:[1,0,0],shkL:[1,0,0],ftL:[0,0,1],thR:[1,0,0],shkR:[1,0,0],ftR:[0,0,1],
  uaL:[1,0,0],faL:[1,0,0],hdL:[1,0,0],uaR:[1,0,0],faR:[1,0,0],hdR:[1,0,0]},o);
const both=(o,k,v)=>{o[k+"L"]=v;o[k+"R"]=v};
const push=(u,w=1)=>({u,push:true,w}),free=(u,w=1)=>({u,w});
const grip=()=>[free([1,0,0]),free([0,1,0],2),free([0,0,1])];
const pad=(n=[0,0,1])=>[push(n)];
const padF=(n=[0,0,1])=>[push(n),free([1,0,0],50),free([0,1,0],50)];
// coloca el tronco a partir de C7 hacia la cadera (supino/prono con la cabeza hacia -x)
function trunkFromC7(an,C7,d){const tl=an.pel+an.lum+an.thr;return S(C7,K(N(A(A(K(d.pel,an.pel),K(d.lum,an.lum)),K(d.thr,an.thr))),tl))}
function hcFromC7(an,C7,d){return S(S(S(C7,K(d.thr,an.thr)),K(d.lum,an.lum)),K(d.pel,an.pel))}
function legTo(an,sk0,d,side,target,bend,ftDir){const hip=sk0[side]||sk0["hip"+side];const [th,shk,T]=limbDirs(hip,target,an.th,an.shk,bend);d["th"+side]=th;d["shk"+side]=shk;if(ftDir)d["ft"+side]=ftDir;return T}
function armTo(an,sh,d,side,target,bend){const r=limbDirs(sh,target,an.ua,an.fa,bend);d["ua"+side]=r[0];d["fa"+side]=r[1];d["hd"+side]=r[1];return r[2]}
// cálculo en dos pasos: primero caderas/hombros, después extremidades
function hipsOf(an,HC,lat){return {L:A(HC,K(N(lat),an.wHip)),R:A(HC,K(N(lat),-an.wHip))}}
function shOf(an,HC,lat,d){const C7=A(A(A(HC,K(d.pel,an.pel)),K(d.lum,an.lum)),K(d.thr,an.thr));const c=S(C7,K(d.thr,an.shDrop));return {L:A(c,K(N(lat),an.wSh)),R:A(c,K(N(lat),-an.wSh)),C7}}
// solución de d por bisección
function bisect(f,a,b,n=40){let fa=f(a);if(fa*f(b)>0)return Math.abs(fa)<Math.abs(f(b))?a:b;for(let i=0;i<n;i++){const m=(a+b)/2,fm=f(m);if(fa*fm<=0)b=m;else{a=m;fa=fm}}return (a+b)/2}
// cuerda: polea fija P, mano H(d) se mueve con el carro: r(d)=Ls+d
function strapD(P,H0,Ls){const r=d=>L(S(P,A(H0,[-d,0,0])))-Ls-d;return r(0)<=0?0:bisect(r,0,RF.travel)}

/* ---------- Ejercicios ---------- */
const EXS=[];
const reg=(o)=>EXS.push(o);
const RSET=["resortes","barra","apoyacabezas","tope"];

reg({id:"footwork",n:"Footwork (dedos/arcos)",m:"R",set:[...RSET,"pelota","variante"],def:{rojo:2,azul:1},var:[["base","Boca arriba (clásico)",[]],["cuna","Tronco inclinado con cuña (adaptada)",["embarazo"]]],
 fases:["Rodillas flexionadas, carro en el tope","Empuje: extensión de rodillas y caderas","Piernas casi extendidas"],
 pose(an,c,t){const h=RF.head[c.apoyacabezas],barZ=RF.zc+RF.fbH[c.barra],lat=[0,1,0];
  const inc=c.variante=="cuna"?22:0,tr=sag(180-inc);const d=DIRS({pel:tr,lum:tr,thr:tr,head:sag(180-Math.max(h,inc+5))});
  const sc=an.H/1.7,ankOff=[-.05*sc,0,-.075*sc],Ltr=an.pel+an.lum+an.thr;
  const place=dd=>{const cr=RF.cr0-dd,C7=[cr+.18,0,RF.zc+an.back+Ltr*Math.sin(inc*Math.PI/180)],HC=hcFromC7(an,C7,d);return HC};
  const reach=.985*(an.th+an.shk);
  const dist=dd=>{const HC=place(dd),hip=hipsOf(an,HC,lat).L,ank=A([RF.fbx,an.wHip,barZ],ankOff);return L(S(ank,hip))};
  const dEnd=dist(0)>=reach?0:bisect(x=>dist(x)-reach,0,RF.travel);
  const dd=dEnd*smooth(t),HC=place(dd),hp=hipsOf(an,HC,lat);
  const known=[],unk=[];
  for(const s of["L","R"]){const y=(s=="L"?1:-1)*an.wHip,bar=[RF.fbx,y,barZ],ank=A(bar,ankOff);
    legTo(an,hp,d,s,ank,[0,0,1],N(S(A(bar,[.01,0,.06*sc]),ank)));
    unk.push({seg:"ft"+s,pt:bar,dirs:[push([-1,0,0]),free([0,0,1],3)],name:"Pie en la barra "+s})}
  both(d,"ua",[1,0,-.02]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope));
  known.push({seg:"thr",pt:sk.p.C7,F:[F,0,0],name:"Hombreras (resortes)"});
  unk.push({seg:"pel",pt:A(sk.seg[0].com,[0,0,-an.back]),dirs:pad(),name:"Apoyo pelvis"},{seg:"lum",pt:A(sk.seg[1].com,[0,0,-an.back]),dirs:pad(),name:"Apoyo zona lumbar"},{seg:"thr",pt:A(sk.seg[2].com,[0,0,-an.back]),dirs:pad(),name:"Apoyo espalda alta"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["head","uaL","faL","hdL","uaR","faR","hdR"],wedge:inc?{inc,from:sk.p.HC,to:sk.p.C7}:null}}});

reg({id:"rbridge",n:"Bridging (Reformer)",m:"R",set:[...RSET,"variante"],def:{rojo:2},var:[["base","Boca arriba (clásico)",[]],["cuna","Tronco inclinado con cuña (adaptada)",["embarazo"]]],
 fases:["Pelvis apoyada","Elevación de la pelvis en bloque","Puente arriba + empuje del carro"],
 pose(an,c,t){const h=RF.head[c.apoyacabezas],barZ=RF.zc+RF.fbH[c.barra],lat=[0,1,0];
  const lift=smooth(Math.min(1,t/.6))*28,dd=t>.6?.14*smooth((t-.6)/.4):0;
  const inc=c.variante=="cuna"?18:0,cr=RF.cr0-dd,C7=[cr+.18,0,RF.zc+an.back+(inc?.12:0)];const td=sag(180+lift-inc);const d=DIRS({pel:td,lum:td,thr:td,head:sag(180-h)});
  const HC=hcFromC7(an,C7,d),hp=hipsOf(an,HC,lat),known=[],unk=[];
  for(const s of["L","R"]){const y=(s=="L"?1:-1)*an.wHip,bar=[RF.fbx,y,barZ],ank=A(bar,[-.01,0,.03]);
    legTo(an,hp,d,s,ank,[0,0,1],N([.25,0,1]));unk.push({seg:"ft"+s,pt:bar,dirs:[push([-1,0,0]),free([0,0,1],2)],name:"Talón en la barra "+s})}
  both(d,"ua",[1,0,-.03]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope));known.push({seg:"thr",pt:sk.p.C7,F:[F,0,0],name:"Hombreras (resortes)"});
  unk.push({seg:"thr",pt:A(sk.p.C7,[0,0,-an.back]),dirs:pad(),name:"Carro (escápulas)"},{seg:"thr",pt:A(sk.seg[2].com,[0,0,-an.back]),dirs:pad(),name:"Carro (espalda alta)"});
  if(lift<3)unk.push({seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:pad(),name:"Carro (pelvis)"},{seg:"lum",pt:A(sk.seg[1].com,[0,0,-an.back]),dirs:pad(),name:"Carro (zona lumbar)"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["head","uaL","faL","hdL","uaR","faR","hdR"]}}});

reg({id:"rhundred",n:"Hundred (Reformer)",m:"R",set:[...RSET,"correas","piernas","variante"],def:{azul:1,verde:1},var:[["base","Cabeza y hombros elevados (clásico)",[]],["cabeza","Cabeza apoyada, sin flexión de tronco (adaptada)",["hernia","osteoporosis","diastasis","suelo"]]],
 fases:["Brazos arriba con las correas","Bombeo de brazos hacia abajo","Brazos junto a la cadera"],
 pose(an,c,t){const lat=[0,1,0],flexT=c.variante=="cabeza"?0:32;
  const d=DIRS({thr:sag(180-flexT),head:sag(180-flexT-(flexT?18:RF.head[c.apoyacabezas||"medio"]))});
  const legA=c.piernas=="mesa"?null:(c.piernas=="baja"?25:50);
  const P=RF.pulley,Ls=RF.strap[c.correas];
  const armA=lerp(28,6,smooth(t));          // ángulo del brazo respecto de la horizontal (hacia los pies)
  const pose0=dd=>{const cr=RF.cr0-dd,HC=[cr+.18+an.pel+an.lum+an.thr*.6,0,RF.zc+an.back];return HC};
  const handAt=(HC)=>{const sh=shOf(an,HC,lat,d);const u=sag(armA);return {L:A(sh.L,K(u,an.ua+an.fa+an.hd*.4)),R:A(sh.R,K(u,an.ua+an.fa+an.hd*.4)),sh}};
  const h0=handAt(pose0(0));const dd=Math.max(strapD([P[0],P[1],P[2]],h0.L,Ls),0);
  const HC=pose0(dd),h=handAt(HC),known=[],unk=[];
  for(const s of["L","R"]){const u=sag(armA);d["ua"+s]=u;d["fa"+s]=u;d["hd"+s]=u}
  if(legA==null){both(d,"th",sag(90));both(d,"shk",[1,0,0]);both(d,"ft",[1,0,.2])}else{both(d,"th",sag(legA));both(d,"shk",sag(legA));both(d,"ft",sag(legA+20))}
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope));
  for(const s of["L","R"]){const pl=[P[0],(s=="L"?1:-1)*P[1],P[2]],hd=sk.p["ha"+s];if(dd>0)known.push({seg:"hd"+s,pt:hd,F:K(N(S(pl,hd)),F/2),name:"Correa "+s})}
  unk.push({seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Carro (pelvis)"},{seg:"thr",pt:A(sk.p.XI,[0,0,-an.back]),dirs:padF(),name:"Carro (espalda baja)"});
  if(!flexT){const sg=sk.seg.find(x=>x.id=="thr");unk.push({seg:"thr",pt:A(sg.com,[0,0,-an.back]),dirs:pad(),name:"Carro (espalda alta)"},{seg:"thr",pt:A(sk.p.C7,[-.02,0,0]),dirs:[push([1,0,0])],name:"Hombreras"})}
  return {sk,known,unk,carriage:dd,springF:F,ropes:true,rest:flexT?[]:["head"]}}});

reg({id:"rowing",n:"Rowing de frente a las poleas",m:"R",set:[...RSET.filter(x=>x!="apoyacabezas"),"correas"],def:{azul:1},
 fases:["Brazos adelante","Remo: codos hacia atrás","Codos flexionados junto al tronco"],
 pose(an,c,t){const lat=[0,-1,0],P=RF.pulley,Ls=RF.strap[c.correas]-.25;
  const lean=lerp(0,8,smooth(t));const up=sag(90+lean);const d=DIRS({pel:up,lum:up,thr:up,head:up});
  both(d,"th",[-1,0,0]);both(d,"shk",[-1,0,0]);both(d,"ft",[0,0,1]);
  const shF=lerp(80,-10,smooth(t)),elb=lerp(0,105,smooth(t));
  const place=dd=>[RF.cr0-dd+.62,0,RF.zc+.07];
  const ua=N(rot([0,0,-1],[0,1,0],shF)),fa=N(rot(ua,[0,1,0],elb));both(d,"ua",ua);both(d,"fa",fa);both(d,"hd",fa);
  const sk0=build(an,place(0),lat,d),dd=strapD([P[0],P[1],P[2]],sk0.p.haL,Ls);
  const HC=place(dd),sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  for(const s of["L","R"]){const hd=sk.p["ha"+s];const pq=[P[0],Math.sign(hd[1])*P[1],P[2]];if(dd>0)known.push({seg:"hd"+s,pt:hd,F:K(N(S(pq,hd)),F/2),name:"Correa "+s})}
  unk.push({seg:"pel",pt:A(HC,[0,0,-.07]),dirs:padF(),name:"Carro (asiento)"});
  return {sk,known,unk,carriage:dd,springF:F,ropes:true,rest:["thL","shkL","ftL","thR","shkR","ftR"]}}});

reg({id:"elephant",n:"Elephant",m:"R",set:["resortes","barra","tope","variante"],def:{rojo:1,azul:1},var:[["redonda","Espalda redonda (clásico)",[]],["plana","Espalda plana (adaptada)",["hernia","osteoporosis"]]],gid:()=>"elephant",
 fases:["Pelvis arriba, carro en el tope","Las piernas empujan el carro hacia atrás","Rango final de extensión de cadera"],
 pose(an,c,t){const lat=[0,1,0],barZ=RF.zc+RF.fbH[c.barra],dd=.26*smooth(t);
  const cr=RF.cr0-dd,ft=[cr+.20,0,RF.zc+an.ankH],hand=[RF.fbx,0,barZ+.02];
  const round=c.variante!="plana",Ll=an.th+an.shk,La=(an.pel+an.lum+an.thr-an.shDrop)*(round?.93:1)+an.ua+an.fa+an.hd*.4;
  const apex=ik2(ft,hand,Ll,La,[0,0,1]).mid;
  const legd=N(S(ft,apex)),trd=N(S(hand,apex));
  const d=DIRS({pel:trd,lum:trd,thr:trd,head:trd});both(d,"th",legd);both(d,"shk",legd);both(d,"ft",[1,0,0]);both(d,"ua",trd);both(d,"fa",trd);both(d,"hd",trd);
  if(round){d.pel=N(rot(trd,lat,-8));d.lum=N(rot(trd,lat,14));d.thr=N(rot(trd,lat,30));d.head=N(rot(trd,lat,45));
    const sh=shOf(an,apex,lat,d);for(const s of["L","R"])armTo(an,sh[s],d,s,[hand[0],(s=="L"?1:-1)*an.wSh,hand[2]],[1,0,0])}
  const sk=build(an,apex,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  for(const s of["L","R"]){known.push({seg:"ft"+s,pt:A(sk.p["an"+s],[0,0,-an.ankH]),F:[F/2,0,0],name:"Pie en el carro (resortes)"});
    unk.push({seg:"ft"+s,pt:A(sk.p["an"+s],[.05,0,-an.ankH]),dirs:pad(),name:"Pie en el carro "+s},{seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Mano en la barra "+s})}
  return {sk,known,unk,carriage:dd,springF:F}}});

reg({id:"kneestretch",n:"Knee Stretches",m:"R",set:["resortes","barra","tope","variante"],def:{rojo:1,azul:1},var:[["redonda","Espalda redonda (clásico)",[]],["plana","Espalda plana (adaptada)",["hernia","osteoporosis"]],["corto","Rango corto (adaptada; la almohadilla no se simula)",["rodilla"]],["liviano","Resorte liviano, codos sin bloquear (adaptada)",["hombro"],{count:{azul:1}}]],gid:()=>"kneestretch",
 fases:["Rodillas bajo la cadera","Las caderas empujan el carro hacia atrás","Rango final"],
 pose(an,c,t){const lat=[0,1,0],barZ=RF.zc+RF.fbH[c.barra],dd=(c.variante=="corto"?.10:.22)*smooth(t);
  const cr=RF.cr0-dd,knee=[cr+.16+an.shk,0,RF.zc+.05],hand=[RF.fbx,0,barZ+.02];
  const La=an.ua+an.fa+an.hd*.4;
  const mk=phi=>{const th=sag(phi);const d=DIRS({});both(d,"th",K(th,-1));both(d,"shk",[-1,0,0]);both(d,"ft",[0,0,-1]);
    const HC=A(knee,K(th,an.th));const tilt=sag(lerp(15,20,t));d.pel=tilt;if(c.variante=="plana"){const fl=sag(lerp(5,8,t));d.pel=fl;d.lum=fl;d.thr=fl;d.head=N(rot(fl,[0,1,0],8))}else{d.lum=N(rot(tilt,[0,1,0],12));d.thr=N(rot(d.lum,[0,1,0],18));d.head=N(rot(d.thr,[0,1,0],15))}
    return {d,HC}};
  const f=phi=>{const {d,HC}=mk(phi),sh=shOf(an,HC,lat,d);return L(S(hand,sh.L))-La};
  const phi=bisect(f,40,140);const {d,HC}=mk(phi),sh=shOf(an,HC,lat,d);
  for(const s of["L","R"])armTo(an,sh[s],d,s,[hand[0],(s=="L"?1:-1)*an.wSh,hand[2]],[1,0,0]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  for(const s of["L","R"]){known.push({seg:"shk"+s,pt:sk.p["kn"+s],F:[F/2,0,0],name:"Rodilla/pie contra las hombreras (resortes)"});
    unk.push({seg:"shk"+s,pt:sk.p["kn"+s],dirs:pad(),name:"Rodilla en el carro "+s},{seg:"ft"+s,pt:sk.p["an"+s],dirs:pad(),name:"Pie en el carro"},{seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Mano en la barra "+s})}
  return {sk,known,unk,carriage:dd,springF:F}}});

reg({id:"longstretch",n:"Long Stretch (plancha)",m:"R",set:["resortes","barra","tope"],def:{rojo:1},
 fases:["Plancha, hombros sobre las manos","El carro se aleja: hombros por detrás de las manos","Rango final"],
 pose(an,c,t){const lat=[0,1,0],barZ=RF.zc+RF.fbH[c.barra],dd=.22*smooth(t);
  const cr=RF.cr0-dd,toe=[cr+.12,0,RF.zc+.03],hand=[RF.fbx,0,barZ+.02];
  const Lb=an.ft*.75+an.shk+an.th+an.pel+an.lum+an.thr-an.shDrop,La=an.ua+an.fa+an.hd*.4;
  const r=ik2(toe,hand,Lb,La,[0,0,1]);const bd=N(S(r.mid,toe)),ad=N(S(hand,r.mid));
  const d=DIRS({pel:bd,lum:bd,thr:bd,head:bd});both(d,"th",K(bd,-1));both(d,"shk",K(bd,-1));both(d,"ft",N(A(K(bd,-1),[0,0,-1.4])));both(d,"ua",ad);both(d,"fa",ad);both(d,"hd",ad);
  const HC=A(r.mid,K(bd,-(an.pel+an.lum+an.thr-an.shDrop)));
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  for(const s of["L","R"]){known.push({seg:"ft"+s,pt:sk.p["to"+s],F:[F/2,0,0],name:"Pies contra las hombreras (resortes)"});
    unk.push({seg:"ft"+s,pt:sk.p["to"+s],dirs:pad(),name:"Pies en el carro "+s},{seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Mano en la barra "+s})}
  return {sk,known,unk,carriage:dd,springF:F}}});

reg({id:"mermaidr",n:"Mermaid (Reformer)",m:"R",set:["resortes","barra","tope"],def:{amarillo:1},
 fases:["Sentado de lado, brazo en la barra","Empuje del carro con inclinación lateral","Inclinación lateral máxima"],
 pose(an,c,t){const lat=[-1,0,0],barZ=RF.zc+RF.fbH[c.barra],beta=32*smooth(t),hand=[RF.fbx,-.05,barZ+.02];
  const La=an.ua+an.fa+an.hd*.4,ext=lerp(.80,.99,smooth(t));
  const mk=(off,dd)=>{const HC=[RF.cr0-dd+off,0,RF.zc+.09];const d=DIRS({});
    d.pel=[0,0,1];d.lum=N(rot([0,0,1],[0,1,0],beta*.45));d.thr=N(rot([0,0,1],[0,1,0],beta));d.head=N(rot([0,0,1],[0,1,0],beta*1.1));
    both(d,"th",[0,1,0]);d.shkL=[1,0,0];d.shkR=[-1,0,0];both(d,"ft",[0,1,0]);
    d.uaL=N(rot([0,0,1],[0,1,0],beta+30));d.faL=d.uaL;d.hdL=d.uaL;return {HC,d}};
  const shR=(off,dd)=>{const {HC,d}=mk(off,dd);return shOf(an,HC,lat,d).R};
  const off=bisect(o=>L(S(hand,shR(o,0)))-La*.8,.2,1.2);
  const dd=bisect(x=>L(S(hand,shR(off,x)))-La*ext,0,.6);
  const {HC,d}=mk(off,dd);const sh=shOf(an,HC,lat,d);armTo(an,sh.R,d,"R",hand,[0,0,1]);
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  known.push({seg:"pel",pt:A(HC,[0,0,-.09]),F:[F,0,0],name:"Asiento en el carro (resortes)"});
  unk.push({seg:"hdR",pt:sk.p.haR,dirs:grip(),name:"Mano en la barra"},{seg:"pel",pt:A(HC,[0,0,-.09]),dirs:[push([0,0,1]),free([0,1,0],4)],name:"Asiento en el carro"});
  return {sk,known,unk,carriage:dd,springF:F,rest:["thL","shkL","ftL","thR","shkR","ftR"]}}});

reg({id:"shortboxround",n:"Short Box (Round / Flat Back)",m:"R",set:["barra","cajon","variante"],def:{rojo:2},var:[["redonda","Round Back: espalda redonda",[]],["plana","Flat Back: espalda plana (adaptada)",["hernia"]]],gid:c=>c.variante=="plana"?"shortboxflat":"shortboxround",
 fases:["Sentado alto en el cajón","Rodar hacia atrás (en C o con espalda plana)","Rango final"],
 pose(an,c,t){const lat=[0,1,0],barZ=RF.zc+RF.fbH[c.barra],top=RF.zc+RF.box[c.cajon],s=smooth(t);
  let ap=62*s,al=ap-16*s,at=al-14*s,ah=at-16*s;if(c.variante=="plana"){ap=al=at=38*s;ah=at-5*s}
  const d=DIRS({pel:sag(90+ap),lum:sag(90+al),thr:sag(90+at),head:sag(90+ah)});
  const strap=[RF.fbx-.03,0,barZ+.05];const reach=.96*(an.th+an.shk);
  const HC=[strap[0]-Math.sqrt(Math.max(.01,reach*reach-(top+.08-strap[2])**2)),0,top+.08];
  const hp=hipsOf(an,HC,lat);
  for(const s2 of["L","R"])legTo(an,hp,d,s2,[strap[0],(s2=="L"?1:-1)*an.wHip,strap[2]],[0,0,1],[0,0,1]);
  const arm=N(A(sag(0),K(d.thr,.2)));both(d,"ua",arm);both(d,"fa",arm);both(d,"hd",arm);
  const sk=build(an,HC,lat,d),known=[],unk=[];
  unk.push({seg:"pel",pt:A(HC,[-.02,0,-.08]),dirs:padF(),name:"Cajón (asiento)"});
  for(const s2 of["L","R"])unk.push({seg:"ft"+s2,pt:sk.p["an"+s2],dirs:grip(),name:"Pies bajo la correa "+s2});
  return {sk,known,unk,carriage:0,springF:0,box:"short"}}});

reg({id:"sidesplits",n:"Side Splits",m:"R",set:["resortes","tope","variante"],def:{rojo:1},var:[["base","Rango completo",[]],["corto","Poco rango, resorte firme (adaptada)",["tobillo"]]],
 fases:["De pie, un pie en la plataforma y otro en el carro","Abducción: el carro se aleja","Rango final de apertura"],
 pose(an,c,t){const lat=[-1,0,0],dd=(c.variante=="corto"?.10:.30)*smooth(t);
  const pf=[RF.plat[0]+.10,0,RF.platZ],cf=[RF.cr0+RF.Lc-.18-dd,0,RF.zc];
  const Ll=an.th+an.shk+an.ankH;const mid=A(K(A(pf,cf),.5),[0,0,0]);const half=L(S(pf,cf))/2-an.wHip;
  const h=Math.sqrt(Math.max(.05,Ll*Ll-half*half));const HC=[mid[0],0,Math.max(pf[2],cf[2])+h-.01];
  const d=DIRS({pel:[0,0,1],lum:[0,0,1],thr:[0,0,1],head:[0,0,1]});const hp=hipsOf(an,HC,lat);
  const legR=N(S(A(pf,[0,0,an.ankH]),hp.R)),legL=N(S(A(cf,[0,0,an.ankH]),hp.L));
  d.thR=legR;d.shkR=legR;d.thL=legL;d.shkL=legL;both(d,"ft",[0,1,0]);
  d.uaL=N([-1,0,-.2]);d.faL=d.uaL;d.hdL=d.uaL;d.uaR=N([1,0,-.2]);d.faR=d.uaR;d.hdR=d.uaR;
  const sk=build(an,HC,lat,d),F=springN(c,dd+preload(c.tope)),known=[],unk=[];
  known.push({seg:"ftL",pt:A(sk.p.anL,[0,0,-an.ankH]),F:[F,0,0],name:"Pie en el carro (resortes)"});
  unk.push({seg:"ftR",pt:A(sk.p.anR,[0,0,-an.ankH]),dirs:[push([0,0,1]),free([1,0,0],3),free([0,1,0],3)],name:"Pie en la plataforma"},
    {seg:"ftL",pt:A(sk.p.anL,[0,0,-an.ankH]),dirs:[push([0,0,1]),free([0,1,0],3)],name:"Pie en el carro"});
  return {sk,known,unk,carriage:dd,springF:F,unilateral:true}}});

reg({id:"sls",n:"Single Leg Stretch (Mat)",m:"M",set:[],def:{},
 fases:["Rodilla derecha al pecho, izquierda extendida","Cambio de piernas","Rodilla izquierda al pecho, derecha extendida"],
 pose(an,c,t){const lat=[0,1,0],s=smooth(t);
  const d=DIRS({thr:sag(180-35),head:sag(180-35-20)});
  const bent=[100,-15],ext=[35,35];
  const L1=[lerp(ext[0],bent[0],s),lerp(ext[1],bent[1],s)],R1=[lerp(bent[0],ext[0],s),lerp(bent[1],ext[1],s)];
  d.thL=sag(L1[0]);d.shkL=sag(L1[1]);d.thR=sag(R1[0]);d.shkR=sag(R1[1]);d.ftL=sag(L1[1]+70);d.ftR=sag(R1[1]+70);
  const HC=[1.2,0,an.back],sk0=build(an,HC,lat,d);
  for(const sd of["L","R"]){const kn=s>.5?sk0.p.knL:sk0.p.knR;armTo(an,sk0.p["sh"+sd],d,sd,A(kn,[-.05,(sd=="L"?1:-1)*.08,.02]),[0,0,1])}
  const sk=build(an,HC,lat,d),unk=[{seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Colchoneta (pelvis)"},{seg:"lum",pt:A(sk.p.XI,[0,0,-an.back]),dirs:padF(),name:"Colchoneta (espalda baja)"}];
  return {sk,known:[],unk,carriage:0,springF:0,unilateral:true}}});

reg({id:"swanprep",n:"Swan Prep / Esfinge (Mat)",m:"M",set:[],def:{},
 fases:["Esfinge: antebrazos apoyados, codos bajo los hombros","Más extensión: la zona lumbar se suma","Extensión máxima tolerada"],
 pose(an,c,t){const lat=[0,-1,0],s=smooth(t),HC=[1.2,0,an.back];
  const mk=th=>DIRS({pel:[-1,0,0],lum:sag(180-14*s),thr:sag(180-th),head:sag(180-th-8)});
  const target=an.ua*.97+.03;const th=bisect(x=>shOf(an,HC,lat,mk(x)).L[2]-target,0,80);
  const d=mk(th);both(d,"th",[1,0,0]);both(d,"shk",[1,0,0]);both(d,"ft",[.3,0,-1]);
  const sh=shOf(an,HC,lat,d);
  for(const sd of["L","R"]){const shp=sh[sd],dz=Math.min(an.ua*.99,shp[2]-.03),el=[shp[0]-Math.sqrt(Math.max(0,an.ua*an.ua-dz*dz)),shp[1],shp[2]-dz];
    d["ua"+sd]=N(S(el,shp));d["fa"+sd]=[-1,0,0];d["hd"+sd]=[-1,0,0]}
  const sk=build(an,HC,lat,d),unk=[{seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Colchoneta (pelvis)"}];
  for(const sd of["L","R"])unk.push({seg:"ua"+sd,pt:sk.p["el"+sd],dirs:[push([0,0,1]),free([1,0,0],50)],name:"Antebrazo en el suelo "+sd});
  return {sk,known:[],unk,carriage:0,springF:0,rest:["thL","shkL","ftL","thR","shkR","ftR","faL","hdL","faR","hdR"]}}});

reg({id:"legsprings",n:"Leg Springs (Torre)",m:"T",set:["torre"],def:{},
 fases:["Piernas verticales en los resortes","Bajar las piernas extendiendo la cadera","Piernas a 35° de la camilla"],
 pose(an,c,t){const lat=[0,1,0],s=smooth(t),ang=lerp(90,35,s);
  const d=DIRS({});both(d,"th",sag(ang));both(d,"shk",sag(ang));both(d,"ft",sag(ang+70));
  const C7=[.38,0,TW.zt+an.back],HC=hcFromC7(an,C7,d),sh=shOf(an,HC,lat,d);
  const post=[TW.post,0,TW.zt+.25];for(const sd of["L","R"])armTo(an,sh[sd],d,sd,[post[0]+.03,(sd=="L"?1:-1)*.22,post[2]],[0,0,1]);
  const sk=build(an,HC,lat,d),known=[],unk=[];const anc=TW.anchor[c.anclaje||"alta"];let Fs=0;
  for(const sd of["L","R"]){const a=[TW.post,(sd=="L"?1:-1)*.2,TW.zt+anc],f=sk.p["an"+sd],ext=L(S(a,f))-TW.rest;
    const v=(c.tkg&&c.tkg[c.tres])||DEF_TOWER[c.tres||"liviano"],kg=ext>0?v[0]+(v[1]-v[0])*Math.min(1.2,ext/TW.travel):0;Fs+=kg*G;
    known.push({seg:"ft"+sd,pt:f,F:K(N(S(a,f)),kg*G),name:"Resorte "+sd,anchor:a})}
  unk.push({seg:"pel",pt:A(HC,[0,0,-an.back]),dirs:padF(),name:"Camilla (pelvis)"},{seg:"lum",pt:A(sk.seg[1].com,[0,0,-an.back]),dirs:pad(),name:"Camilla (zona lumbar)"},{seg:"thr",pt:A(sk.seg[2].com,[0,0,-an.back]),dirs:pad(),name:"Camilla (espalda)"});
  for(const sd of["L","R"])unk.push({seg:"hd"+sd,pt:sk.p["ha"+sd],dirs:grip(),name:"Manos en los parantes"});
  return {sk,known,unk,carriage:0,springF:Fs,tower:true,rest:["head"]}}});

window.SIME={EXS,RF,TW,SPRING_COLORS,DEF_SPRINGS,DEF_TOWER,springN,preload};
window.SIMH={DIRS,both,push,free,grip,pad,padF,hcFromC7,hipsOf,shOf,legTo,armTo,bisect,strapD,smooth,reg};
})();
