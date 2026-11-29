/* MB Pilates Fisio — Simulador: ejercicios de Torre (Cadillac).
   La torre está en el extremo x≈0. Resortes: barra de empuje (push-through) con resortes desde arriba,
   resortes de brazos y de piernas desde los parantes. Tensión lineal según el estiramiento (editable). */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build,limbDirs}=window.SIMM;
const {EXS,TW,DEF_TOWER}=window.SIME;
const {DIRS,both,push,free,grip,pad,padF,hipsOf,shOf,legTo,armTo,bisect,smooth,reg}=window.SIMH;
const G=9.81,deg=Math.PI/180,sm=smooth,L1=(a,b)=>t=>lerp(a,b,sm(t)),C=v=>()=>v,zt=TW.zt;
const TOP=s=>[TW.post,(s=="L"?1:-1)*.3,zt+1.4],MID=s=>[TW.post,(s=="L"?1:-1)*.28,zt+.95];
const CUNA=["cuna","Tronco inclinado con cuña (adaptada)",["embarazo"]];
// fuerza de un resorte de la torre desde el anclaje A hasta el punto P
function spr(c,Ap,P,n){const v=(c.tkg&&c.tkg[c.tres||"liviano"])||DEF_TOWER[c.tres||"liviano"],ext=L(S(Ap,P))-TW.rest,kg=ext>0?v[0]+(v[1]-v[0])*Math.min(1.2,ext/TW.travel):0;return {F:K(N(S(Ap,P)),kg*G),kg}}
function springs(c,sk,ends,anc,label){const known=[];let F=0;ends.forEach((k,i)=>{const s=k.slice(-1),p=sk.p[k],r=spr(c,anc(s),p);F+=r.kg*G;known.push({seg:(k.startsWith("ha")?"hd":"ft")+s,pt:p,F:r.F,name:label+" "+s,anchor:anc(s)})});return {known,F}}
// apoyo sobre la camilla: apoyos principales bajan a la camilla, después las extremidades (ik)
function onTable(an,HC0,lat,d,cts,o={}){let sk=build(an,HC0,lat,d);
  const mains=cts.filter(c=>c.main),lo=Math.min(...mains.map(c=>c.p(sk)[2]-(c.off||0)));const HC=A(HC0,[0,0,zt-lo]);if(o.ik)o.ik(d,HC);sk=build(an,HC,lat,d);
  const unk=[];cts.forEach(c=>{const p=c.p(sk),z=p[2]-(c.off||0)-zt;if(c.always||Math.abs(z)<.035)unk.push({seg:c.seg,pt:S(p,[0,0,c.off||0]),dirs:c.dirs||padF(),name:c.n})});
  return {sk,unk}}
const P=k=>sk=>sk.p[k],segCom=id=>sk=>sk.seg.find(s=>s.id==id).com;
const T=(id,n,fases,pose,extra={})=>reg(Object.assign({id,n,m:"T",set:["torre"].concat(extra.var?["variante"]:[]),def:{},fases,pose},extra));
const out=(r,known,F,extra)=>Object.assign({sk:r.sk,known,unk:r.unk,carriage:0,springF:F,tower:true,rest:[]},extra||{});

/* ---------- Sentado mirando a la torre (Roll Back Bar, Push Through, Teaser) ---------- */
// p: inclinación hacia atrás (alejándose de la torre), lf/tf flexión; manos al anclaje dado
function seatedTower(an,c,t,o){const lat=[0,-1,0],tr=o.trunk(t),pel=sag(90-tr.p),lum=N(rot(pel,lat,tr.lf||0)),thr=N(rot(lum,lat,tr.tf||0));
  const d=DIRS({pel,lum,thr,head:N(rot(thr,lat,10))});
  if(o.legsUp){const a=o.legsUp(t);both(d,"th",sag(180-a));both(d,"shk",sag(180-a));both(d,"ft",sag(180-a+70))}else{both(d,"th",[-1,0,0]);both(d,"shk",[-1,0,0]);both(d,"ft",[0,0,1])}
  const post=(p,u)=>S(p,K(N(X(lat,u)),an.back));
  const cts=[{seg:"pel",p:sk=>A(sk.p.HC,K(d.pel,-an.back*.85)),main:true,n:"Camilla (isquiones)"},{seg:"pel",p:sk=>post(sk.p.HC,d.pel),main:true,n:"Camilla (sacro)"},{seg:"lum",p:sk=>post(sk.p.OM,d.lum),main:true,n:"Camilla (zona lumbar)"},{seg:"thr",p:sk=>post(sk.p.XI,d.thr),main:true,n:"Camilla (espalda)"}];
  if(!o.legsUp)["L","R"].forEach(s=>cts.push({seg:"shk"+s,p:P("an"+s),off:.04,n:"Piernas en la camilla"}));
  const r=onTable(an,[.95,0,zt+.1],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);for(const s of["L","R"]){const Hh=o.hand(s,t,sh[s]);armTo(an,sh[s],d2,s,Hh,[0,0,-1])}}});
  const sp=springs(c,r.sk,["haL","haR"],o.anc,"Resorte de la barra");return out(r,sp.known,sp.F,{rest:o.legsUp?[]:["thL","shkL","ftL","thR","shkR","ftR"],bar:o.bar?K(A(r.sk.p.haL,r.sk.p.haR),.5):null})}
T("rollbackbar","Roll Back Bar",["Sentado mirando la torre, manos en la barra","Rodar hacia atrás asistido por los resortes","Rango final en flexión"],
  function(an,c,t){return seatedTower(an,c,t,{trunk:t=>({p:L1(0,45)(t),lf:L1(5,30)(t),tf:L1(5,25)(t)}),anc:MID,bar:true,hand:(s,t,sh)=>A(sh,[-(an.ua+an.fa)*.92,0,-.05])})});
T("pushthrough","Push Through sentado",["Sentado alto, manos en la barra arriba","Empujar la barra adelante y abajo en flexión","Flexión final"],
  function(an,c,t){return seatedTower(an,c,t,{trunk:t=>({p:L1(0,-20)(t),lf:L1(0,20)(t),tf:L1(0,28)(t)}),anc:TOP,bar:true,hand:(s,t,sh)=>A(sh,[-lerp(.25,.5,sm(t)),(s=="L"?1:-1)*.05,lerp(.4,.05,sm(t))])})});
T("tteaser","Teaser con Push Through",["Acostado sosteniendo la barra","Subir a la V asistido por los resortes","Equilibrio en V"],
  function(an,c,t){return seatedTower(an,c,t,{trunk:t=>({p:L1(80,40)(t),lf:L1(0,10)(t),tf:L1(0,12)(t)}),legsUp:L1(5,48),anc:TOP,bar:true,hand:(s,t,sh)=>A(sh,[-(an.ua+an.fa)*.9*Math.cos(lerp(40,20,sm(t))*deg),0,(an.ua+an.fa)*.9*Math.sin(lerp(40,20,sm(t))*deg)])})});

/* ---------- Boca arriba ---------- */
// cabeza hacia la torre (Arm Springs, Breathing) o hacia el otro lado (Tower, Bridging)
function supineT(an,c,t,o){const towardTower=o.headTower,dirX=towardTower?-1:1,inc=c.variante=="cuna"?22:0;
  const lat=towardTower?[0,1,0]:[0,-1,0];
  const lift=o.lift?o.lift(t):0,fl=o.flex?o.flex(t):0;let d;
  const C7=[towardTower?.45:1.55,0,zt+an.back+(inc?(an.pel+an.lum+an.thr)*Math.sin(inc*deg):0)];
  if(lift){const up=N([-dirX*Math.cos(lift*deg),0,Math.sin(lift*deg)]),td=K(up,-1);d=DIRS({pel:N(rot(td,lat,-fl*.6)),lum:td,thr:N(rot(td,lat,fl*.4)),head:[dirX,0,0]})}
  else{const tr=N([dirX*Math.cos(inc*deg),0,Math.sin(inc*deg)]);d=DIRS({pel:tr,lum:tr,thr:tr,head:N(A(tr,[0,0,inc?.3:.1]))})}
  const HC=lift?A(C7,K(N([-dirX*Math.cos(lift*deg),0,Math.sin(lift*deg)]),an.pel+an.lum+an.thr)):S(S(S(C7,K(d.thr,an.thr)),K(d.lum,an.lum)),K(d.pel,an.pel));
  for(const s of["L","R"]){const g=o.legs[s]||o.legs;if(g.plant||o.legs.feetTo)continue;const a=g.a(t),k=g.k?g.k(t):0,ab=g.ab?g.ab(t):0;
    let th=N([-dirX*Math.cos(a*deg),(s=="L"?1:-1)*dirX*Math.sin(ab*deg)*-1,Math.sin(a*deg)]);d["th"+s]=th;d["shk"+s]=N(rot(th,lat,k));d["ft"+s]=N(rot(d["shk"+s],lat,-75))}
  if(o.arms)o.arms(d,t,lat,dirX);else{both(d,"ua",[-dirX,0,-.02]);both(d,"fa",[-dirX,0,0]);both(d,"hd",[-dirX,0,0])}
  if(o.legs.feetTo){const hp=hipsOf(an,HC,lat);for(const s of["L","R"])legTo(an,hp,d,s,o.legs.feetTo(s,t),[0,0,1],[0,0,1])}
  const sk=build(an,HC,lat,d),sg=Object.fromEntries(sk.seg.map(x=>[x.id,x])),unk=[];
  unk.push({seg:"thr",pt:A(sk.p.C7,[0,0,-an.back]),dirs:padF(),name:inc?"Cuña (escápulas)":"Camilla (escápulas)"});
  if(!lift||lift<8){[-1,1].forEach(w=>unk.push({seg:"pel",pt:A(sg.pel.com,[0,w*.09,-an.back]),dirs:padF(),name:"Camilla (pelvis)"}));unk.push({seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Camilla (zona lumbar)"},{seg:"thr",pt:A(sg.thr.com,[0,0,-an.back]),dirs:pad(),name:inc?"Cuña (espalda)":"Camilla (espalda alta)"})}
  const rest=["head"].concat(o.arms||lift>=8?[]:["uaL","faL","hdL","uaR","faR","hdR"]);
  const sp=o.ends?springs(c,sk,o.ends,o.anc,o.label||"Resorte"):{known:[],F:0};
  if(o.handsPost)["L","R"].forEach(s=>unk.push({seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Manos en los parantes"}));
  if(lift>=8&&!o.arms&&!o.handsPost)["L","R"].forEach(s=>unk.push({seg:"fa"+s,pt:A(sk.p["wr"+s],[0,0,-.03]),dirs:padF(),name:"Brazos presionando la camilla"}));
  return Object.assign({sk,known:sp.known,unk,carriage:0,springF:sp.F,tower:true,rest,wedge:inc?{inc,from:sk.p.HC,to:sk.p.C7}:null},o.bar?{bar:K(A(sk.p[o.bar[0]],sk.p[o.bar[1]]),.5)}:{})}
const armsOverhead=(f)=>(d,t,lat,dirX)=>{const a=f(t);const u=N([-dirX*Math.cos(a*deg)*-1,0,Math.sin(a*deg)]);for(const s of["L","R"]){const v=N([dirX*Math.cos(a*deg),0,Math.sin(a*deg)]);d["ua"+s]=v;d["fa"+s]=v;d["hd"+s]=v}};
T("armsprings","Arm Springs en supino",["Brazos arriba hacia los resortes","Presión hacia abajo hasta la cadera","Brazos junto al cuerpo"],
  function(an,c,t){return supineT(an,c,t,{headTower:true,legs:{a:C(90),k:C(90)},arms:(d,t,lat,dirX)=>{const a=lerp(120,8,sm(t));const v=N([-dirX*Math.cos(a*deg),0,Math.sin(a*deg)]);both(d,"ua",v);both(d,"fa",v);both(d,"hd",v)},ends:["haL","haR"],anc:MID,label:"Resorte de brazos"})},
  {var:[["base","Boca arriba (clásico)",[]],CUNA]});
T("tbreathing","Breathing (Torre)",["Pies en los resortes, piernas arriba","Elevar pelvis y piernas a inversión","Inversión"],
  function(an,c,t){return supineT(an,c,t,{headTower:true,lift:L1(0,75),flex:L1(0,20),legs:{a:t=>lerp(80,90,sm(t)),k:C(0)},ends:["anL","anR"],anc:s=>[.85,(s=="L"?1:-1)*.2,zt+2.2],label:"Resorte de piernas (desde el techo)",handsPost:true,
    arms:(d,t,lat,dirX)=>{const v=N([-1,0,.15]);both(d,"ua",v);both(d,"fa",v);both(d,"hd",v)}})});
T("towerex","Tower",["Pies en la barra, rodillas flexionadas","Articular la columna hacia arriba","Inversión con piernas largas"],
  function(an,c,t){return supineT(an,c,t,{headTower:false,lift:L1(0,45),flex:L1(0,35),legs:{a:t=>lerp(55,85,sm(t)),k:L1(80,0)},ends:["anL","anR"],anc:s=>[1.1,(s=="L"?1:-1)*.2,zt+2.1],label:"Resorte de la barra (la barra empuja los pies hacia abajo)",bar:["anL","anR"]})});
T("bridget","Puente con barra (Torre)",["Pies en la barra","Elevar la pelvis","Puente arriba"],
  function(an,c,t){const r=supineT(an,c,t,{headTower:false,lift:L1(0,26),legs:{feetTo:(s,t)=>[.45,(s=="L"?1:-1)*.1,zt+.42]},ends:["anL","anR"],anc:TOP,label:"Resorte de la barra",bar:["anL","anR"]});
    ["L","R"].forEach(s=>r.unk.push({seg:"ft"+s,pt:r.sk.p["an"+s],dirs:[push([1,0,0]),free([0,0,1],10)],name:"Pies en la barra "+s}));return r},
  {var:[["base","Boca arriba (clásico)",[]],CUNA]});

/* ---------- Leg Springs de lado ---------- */
T("tsidelegs","Leg Springs de lado (Torre)",["De lado, resorte en el pie de arriba","Bajar la pierna contra el resorte","Pierna abajo"],
  function(an,c,t){const lat=[0,0,1],d=DIRS({});const ab=lerp(35,5,sm(t));
   d.thL=N(rot([1,0,0],[0,1,0],-ab));d.shkL=d.thL;d.ftL=[0,-1,0];d.thR=[1,0,0];d.shkR=[1,0,0];d.ftR=[0,-1,0];
   d.uaR=[-1,0,0];d.faR=N([0,-1,.3]);d.hdR=d.faR;d.uaL=N([.1,-1,-.6]);d.faL=N([0,-.3,-1]);d.hdL=d.faL;
   const cts=[];[-1,1].forEach(w=>cts.push({seg:"pel",p:sk=>A(sk.p.hipR,[0,w*.08,0]),off:.07,main:true,n:"Cadera de abajo"},{seg:"thr",p:sk=>A(sk.seg.find(x=>x.id=="thr").com,[0,w*.09,-an.wSh*.85]),main:true,n:"Costado del tórax"}));
   cts.push({seg:"shkR",p:P("knR"),off:.05,n:"Pierna de abajo"});
   const r=onTable(an,[.45+an.pel+an.lum+an.thr,0,zt+.3],lat,d,cts);const sp=springs(c,r.sk,["anL"],s=>[TW.post,0,zt+TW.anchor[c.anclaje||"alta"]],"Resorte de piernas");
   return out(r,sp.known,sp.F,{rest:["head","uaR","faR","hdR","thR","shkR","ftR"]})});

/* ---------- Cat Stretch y Swan (manos en la barra) ---------- */
T("catstretcht","Cat Stretch (Torre)",["De rodillas, manos en la barra","Redondear la columna empujando la barra abajo","Flexión y extensión"],
  function(an,c,t){const lat=[0,-1,0],low=c.variante=="baja",u=sm(t);const sf=lerp(0,35,u);
   const b=sag(180-lerp(low?20:35,low?8:15,u)),d=DIRS({pel:N(rot(b,lat,sf*.3)),lum:N(rot(b,lat,sf*.6)),thr:N(rot(b,lat,sf)),head:N(rot(b,lat,sf+15))});
   both(d,"th",[0,0,-1]);both(d,"shk",[1,0,0]);both(d,"ft",[0,0,-1]);
   const cts=[];["L","R"].forEach(s=>cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,main:true,n:"Rodilla "+s},{seg:"ft"+s,p:P("an"+s),off:.04,dirs:pad(),n:"Empeine "+s}));
   const r=onTable(an,[1.15,0,zt+.5],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[.38,sh[s][1],low?Math.min(sh[s][2]-.05,zt+lerp(.45,.3,u)):zt+lerp(.75,.45,u)],[0,0,-1])}});
   const sp=springs(c,r.sk,["haL","haR"],TOP,"Resorte de la barra");return out(r,sp.known,sp.F,{bar:K(A(r.sk.p.haL,r.sk.p.haR),.5)})},
  {var:[["base","Clásico",[]],["baja","Barra por debajo de la altura del hombro (adaptada)",["hombro"]]]});
T("swant","Swan en Torre (Prone Push Through)",["Boca abajo mirando la torre, manos en la barra","Empujar la barra extendiendo la columna","Extensión"],
  function(an,c,t){const u=sm(t);if(c.variante=="rodillas"){const lat=[0,-1,0],e=lerp(0,20,u),up=sag(90+0);const d=DIRS({pel:up,lum:N(rot(up,lat,-e*.3)),thr:N(rot(up,lat,-e)),head:N(rot(up,lat,-e-5))});
     both(d,"th",[0,0,-1]);both(d,"shk",[1,0,0]);both(d,"ft",[0,0,-1]);const cts=[];["L","R"].forEach(s=>cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,main:true,n:"Rodilla "+s},{seg:"ft"+s,p:P("an"+s),off:.04,dirs:pad(),n:"Empeine "+s}));
     const r=onTable(an,[.9,0,zt+.5],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[.35,sh[s][1],zt+lerp(1.0,.85,u)],[0,0,-1])}});
     const sp=springs(c,r.sk,["haL","haR"],TOP,"Resorte de la barra");return out(r,sp.known,sp.F,{bar:K(A(r.sk.p.haL,r.sk.p.haR),.5)})}
   const lat=[0,-1,0],e=lerp(0,30,u),d=DIRS({pel:[-1,0,0],lum:N(rot([-1,0,0],lat,-e*.35)),thr:N(rot([-1,0,0],lat,-e)),head:N(rot([-1,0,0],lat,-e-8))});
   both(d,"th",[1,0,0]);both(d,"shk",[1,0,0]);both(d,"ft",N([.3,0,-1]));
   const cts=[{seg:"pel",p:P("HC"),off:an.back,main:true,n:"Camilla (pelvis)"},{seg:"lum",p:segCom("lum"),off:an.back,main:true,n:"Camilla (abdomen)"},{seg:"thr",p:segCom("thr"),off:an.back*.9,n:"Camilla (pecho)"}];
   ["L","R"].forEach(s=>cts.push({seg:"th"+s,p:P("kn"+s),off:an.back*.7,n:"Muslos"},{seg:"ft"+s,p:P("an"+s),off:an.ankH,n:"Pies"}));
   const r=onTable(an,[.75+an.pel+an.lum+an.thr,0,zt+.2],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[.3,sh[s][1],zt+lerp(.25,.45,u)],[0,0,1])}});
   const sp=springs(c,r.sk,["haL","haR"],TOP,"Resorte de la barra");return out(r,sp.known,sp.F,{bar:K(A(r.sk.p.haL,r.sk.p.haR),.5)})},
  {var:[["base","Boca abajo (clásico)",[]],["rodillas","Arrodillado empujando la barra, sin apoyar el abdomen (adaptada)",["embarazo"]]]});

/* ---------- Mermaid y de pie ---------- */
T("mermaidt","Side Arm Sit / Mermaid (Torre)",["Sentado de lado, mano en la barra","Inclinación lateral hacia la torre bajando la barra","Inclinación máxima"],
  function(an,c,t){const lat=[-1,0,0],u=sm(t),b=lerp(0,30,u);const d=DIRS({pel:[0,0,1],lum:N(rot([0,0,1],[0,1,0],-b*.4)),thr:N(rot([0,0,1],[0,1,0],-b)),head:N(rot([0,0,1],[0,1,0],-b*1.1))});
   d.thL=N([.7,.7,0]);d.shkL=N([-.6,.8,0]);d.thR=N([.85,.5,0]);d.shkR=N([-.5,.85,0]);both(d,"ft",[0,0,1]);d.uaR=N([.3,0,-1]);d.faR=d.uaR;d.hdR=d.uaR;
   const cts=[{seg:"pel",p:sk=>A(sk.p.HC,[0,0,-an.back*.85]),main:true,n:"Camilla (asiento)"}];
   const r=onTable(an,[.7,0,zt+.1],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2).L;armTo(an,sh,d2,"L",[.25,0,zt+lerp(.95,.65,u)],[0,0,-1])}});
   const sp=springs(c,r.sk,["haL"],s=>TOP("L"),"Resorte de la barra");return out(r,sp.known,sp.F,{rest:["thL","shkL","ftL","thR","shkR","ftR"],bar:r.sk.p.haL})});
function standT(an,c,t,o){const lat=o.lat||[0,1,0],d=DIRS({});o.body(d,t,lat);const kn=o.knee?o.knee(t):0,HC0=[o.x||.6,0,zt+1],hp=hipsOf(an,HC0,lat),fwd=N(X(lat,[0,0,1]));
  for(const s of["L","R"]){const ch=(an.th+an.shk)*Math.cos(kn*deg/2)*.999,fa=Math.asin(Math.min(.9,an.ankH/an.ft))/deg;const st=o.stag?(s=="L"?o.stag:-o.stag):0,ch2=Math.sqrt(Math.max(.01,ch*ch-st*st));legTo(an,hp,d,s,A(hp[s],A(K(fwd,(o.back?o.back(t):0)+st),[0,0,-ch2])),fwd,N(A(K(fwd,Math.cos(fa*deg)),[0,0,-Math.sin(fa*deg)])))}
  const cts=[];["L","R"].forEach(s=>cts.push({seg:"ft"+s,p:sk=>A(sk.p["an"+s],K(N(S(sk.p["to"+s],sk.p["an"+s])),-.04)),off:an.ankH,main:true,n:"Talón "+s},{seg:"ft"+s,p:P("to"+s),off:0,main:true,dirs:pad(),n:"Punta de pie "+s}));
  const r=onTable(an,HC0,lat,d,cts,{ik:o.ik});const sp=springs(c,r.sk,["haL","haR"],o.anc,o.label);return out(r,sp.known,sp.F,o.bar?{bar:K(A(r.sk.p.haL,r.sk.p.haR),.5)}:{})}
T("standarms","Standing Arm Springs",["De pie de espaldas a la torre, un pie adelante, brazos arriba","Bajar los brazos adelante contra los resortes","Brazos al frente"],
  function(an,c,t){return standT(an,c,t,{x:.6,anc:TOP,stag:.22,label:"Resorte de brazos",body:(d,t,lat)=>{const p=sag(90-8);d.pel=p;d.lum=p;d.thr=p;d.head=p;const a=lerp(150,20,sm(t)),w=N([Math.cos(a*deg),0,Math.sin(a*deg)]);both(d,"ua",w);both(d,"fa",w);both(d,"hd",w)}})});
T("tsquat","Squat con barra (Torre)",["De pie frente a la torre, manos en la barra","Sentadilla asistida por los resortes","Abajo"],
  function(an,c,t){const u=sm(t);return standT(an,c,t,{x:.85,lat:[0,-1,0],anc:TOP,label:"Resorte de la barra",bar:true,knee:L1(0,90),back:t=>.16*sm(t),
    body:(d,t,lat)=>{const p=N(rot([0,0,1],lat,lerp(0,30,u)));d.pel=p;d.lum=p;d.thr=p;d.head=p},
    ik:(d2,HC)=>{const sh=shOf(an,HC,[0,-1,0],d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[.35,sh[s][1],sh[s][2]-.05],[0,0,-1])}})});

/* ---------- Leg Springs (ya existente): variantes de la guía ---------- */
const ls=EXS.find(e=>e.id=="legsprings");
if(ls){ls.set=["torre","variante"];ls.var=[["base","Piernas largas (clásico)",[]],["rodillas","Rodillas flexionadas: ranas y círculos chicos (adaptada)",["ciatica"]],CUNA];
  const p0=ls.pose;ls.pose=function(an,c,t){
    if(c.variante=="rodillas")return supineT(an,c,t,{headTower:true,legs:{a:L1(70,40),k:L1(100,40),ab:C(20)},ends:["anL","anR"],anc:s=>[TW.post,(s=="L"?1:-1)*.2,zt+TW.anchor[c.anclaje||"alta"]],label:"Resorte",handsPost:true,arms:(d)=>{const v=N([-1,0,.15]);both(d,"ua",v);both(d,"fa",v);both(d,"hd",v)}});
    if(c.variante=="cuna")return supineT(an,c,t,{headTower:true,legs:{a:L1(80,40),k:C(0)},ends:["anL","anR"],anc:s=>[TW.post,(s=="L"?1:-1)*.2,zt+TW.anchor[c.anclaje||"alta"]],label:"Resorte",handsPost:true,arms:(d)=>{const v=N([-1,0,.35]);both(d,"ua",v);both(d,"fa",v);both(d,"hd",v)}});
    return p0.call(this,an,c,t)}}
})();
