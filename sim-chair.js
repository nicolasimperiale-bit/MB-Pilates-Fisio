/* MB Pilates Fisio — Simulador: ejercicios de Chair (Wunda Chair).
   Asiento entre x≈0,05 y 0,55 (alto CH.zs). El pedal está adelante (x≈-0,08) y baja desde CH.up hasta CH.down.
   Los resortes empujan el pedal hacia arriba: la fuerza crece linealmente al bajarlo (valores editables). */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build}=window.SIMM;
const {EXS}=window.SIME;
const {DIRS,both,push,free,grip,pad,padF,hipsOf,shOf,legTo,armTo,bisect,smooth,reg}=window.SIMH;
const G=9.81,deg=Math.PI/180,sm=smooth,L1=(a,b)=>t=>lerp(a,b,sm(t)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const CH={zs:.58,x0:.05,x1:.55,w:.6,px:-.08,up:.45,down:.15,hz:1.0,hx:.05};
const DEF_CHAIR={liviano:[3,8],pesado:[5,13]};
const CHRES={"1l":["liviano"],"2l":["liviano","liviano"],"lp":["liviano","pesado"],"2p":["pesado","pesado"]};
const pz=p=>lerp(CH.up,CH.down,cl(p,0,1)),pOf=z=>cl((CH.up-z)/(CH.up-CH.down),0,1);
// fuerza total (N) del pedal en la posición p (0 arriba → 1 abajo)
function pedalN(c,p){const ks=CHRES[c.chres||"2l"]||CHRES["2l"];let kg=0;ks.forEach(k=>{const v=(c.ckg&&c.ckg[k])||DEF_CHAIR[k];kg+=v[0]+(v[1]-v[0])*cl(p,0,1)});return kg*G}
// cargas del pedal repartidas entre los puntos que lo empujan
function pedal(c,sk,ends,p,label,segs){const F=pedalN(c,p),known=ends.map((k,i)=>({seg:segs?segs[i]:(k.startsWith("ha")?"hd":"ft")+k.slice(-1),pt:sk.p[k],F:[0,0,F/ends.length],name:label+(ends.length>1?" "+k.slice(-1):"")}));
  // el roce con el pedal no se modela (lo aportan los demás apoyos): el pedal empuja hacia arriba
  return {known,unk:[],F}}
// apoyos: cada uno con su superficie z; los principales fijan la altura del cuerpo
function place(an,HC0,lat,d,cts,o={}){let sk=build(an,HC0,lat,d);const mains=cts.filter(c=>c.main);
  const dz=mains.length?Math.max(...mains.map(c=>c.z+(c.off||0)-c.p(sk)[2])):0;const HC=A(HC0,[0,0,dz]);if(o.ik)o.ik(d,HC);sk=build(an,HC,lat,d);
  const unk=[];cts.forEach(c=>{const p=c.p(sk),z=p[2]-(c.off||0)-c.z;if(c.always||Math.abs(z)<.035)unk.push({seg:c.seg,pt:S(p,[0,0,c.off||0]),dirs:c.dirs||padF(),name:c.n})});
  return {sk,unk,HC}}
const P=k=>sk=>sk.p[k];
const out=(r,ped,extra)=>Object.assign({sk:r.sk,known:ped?ped.known:[],unk:r.unk.concat(ped?ped.unk:[]),carriage:0,springF:ped?ped.F:0,chair:true,rest:[]},extra||{});
const C=(id,n,fases,pose,extra={})=>reg(Object.assign({id,n,m:"C",set:["chair"].concat(extra.var?["variante"]:[]),def:{},fases,pose},extra));
const ankOn=(an,ft,toe)=>toe?A(ft,[0,0,an.ankH*.6]):A(ft,[0,0,an.ankH]);
const seatCts=(an,d)=>[{seg:"pel",p:sk=>A(sk.p.HC,K(d.pel,-an.back*.85)),z:CH.zs,main:true,n:"Asiento (isquiones)"}].concat(["L","R"].map(s=>({seg:"th"+s,p:sk=>{const h=sk.p["hip"+s],k=sk.p["kn"+s],f=cl((CH.x0+.03-h[0])/((k[0]-h[0])||-1e-6),0,.6);return A(h,K(S(k,h),f))},z:CH.zs,off:.07,dirs:pad(),n:"Asiento (muslo "+s+")"})));
const legsFwd=(an,hp,d,s,ank,fd)=>legTo(an,hp,d,s,ank,[0,0,1],fd||[-.35,0,-1]);

/* ---------- Sentado mirando al pedal ---------- */
// trunk: inclinación desde la vertical (+ adelante), flexión; pies: "ambos" | "R"
function seatedPedal(an,c,t,o){const lat=[0,-1,0],u=sm(t),tr=o.trunk(t),pel=N(rot([0,0,1],lat,tr.p||0)),lum=N(rot(pel,lat,tr.lf||0)),thr=N(rot(lum,lat,tr.tf||0));
  const d=DIRS({pel,lum,thr,head:N(rot(thr,lat,tr.h||0))});const HC0=[o.x||.17,0,CH.zs+.1];
  const p=o.p(t),z=pz(p),feet=o.feet||["L","R"];
  const r=place(an,HC0,lat,d,seatCts(an,d),{ik:(d2,HC)=>{const hp=hipsOf(an,HC,lat);
    ["L","R"].forEach(s=>{const y=hp[s][1];if(feet.includes(s)){const fd=o.toe?N([-.6,0,-.8]):N([-1,0,-.15]),ball=[CH.px+(o.fx||0),y,z+.02],T=o.toe?S(ball,K(fd,an.ft*.8)):A(ball,[0,0,an.ankH*.6]);legsFwd(an,hp,d2,s,T,fd)}
      else if(o.other)o.other(d2,hp,s)});
    if(o.arms)o.arms(d2,HC,lat,z)}});
  const ped=feet.length?pedal(c,r.sk,feet.map(s=>(o.toe?"to":"an")+s),p,"Pedal en los pies",feet.map(s=>"ft"+s)):null;
  if(o.handsPed){const ph=pedal(c,r.sk,["haL","haR"],p,"Pedal en las manos");return out(r,ph,{pedal:z,rest:o.rest||[]})}
  return out(r,ped,{pedal:z,rest:o.rest||[]})}
const armsSeat=(an)=>(d,HC,lat)=>{const sh=shOf(an,HC,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[HC[0]+.05,sh[s][1]*1.25,CH.zs+.1],[1,0,0]))};
C("chfootwork","Footwork en Chair",["Sentado alto, pies en el pedal arriba","Bajar el pedal con los dedos","Pedal abajo"],
  function(an,c,t){return seatedPedal(an,c,t,{trunk:()=>({p:-3}),p:L1(0,1),toe:true,arms:armsSeat(an),rest:["hdL","hdR"]})});
C("chslfoot","Single Leg Pumping (Chair)",["Sentado alto, un pie en el pedal","Bajar el pedal con una pierna","Pedal abajo"],
  function(an,c,t){return seatedPedal(an,c,t,{trunk:()=>({p:-3}),p:L1(0,1),toe:true,feet:["R"],arms:armsSeat(an),rest:["hdL","hdR"],
    other:(d,hp,s)=>{const v=[-1,0,0];d["th"+s]=v;d["shk"+s]=N([-.3,0,-1]);d["ft"+s]=N([-1,0,.2])}})});
C("chtwist","Seated Spine Twist (Chair)",["Sentado alto, brazos cruzados","Rotar el tronco sin flexionar","Rotación final"],
  function(an,c,t){const rotA=lerp(0,c.variante=="corto"?20:40,sm(t));const r=seatedPedal(an,c,t,{trunk:()=>({p:0}),p:()=>0,feet:[],other:(d,hp,s)=>{d["th"+s]=[-1,0,0];d["shk"+s]=N([-.2,0,-1]);d["ft"+s]=N([-1,0,.3])},
    arms:(d,HC,lat)=>{const ls=N(rot(lat,[0,0,1],rotA));d.latSh=ls;const f=N(X(ls,[0,0,1]));["L","R"].forEach(s=>{d["ua"+s]=N(A(K(f,.5),[0,0,-1]));const v=N(A(K(ls,s=="L"?-1:1),[0,0,.25]));d["fa"+s]=v;d["hd"+s]=v})}});return r},
  {var:[["base","Rotación completa",[]],["corto","Rango corto de rotación",[]]]});
C("chspinestretch","Spine Stretch en Chair",["Sentado alto, manos en el pedal","Rodar la columna hacia adelante bajando el pedal","Flexión final"],
  function(an,c,t){const flat=c.variante=="plana";return seatedPedal(an,c,t,{x:.2,trunk:t=>flat?({p:L1(20,55)(t)}):({p:L1(8,28)(t),lf:L1(5,18)(t),tf:L1(10,35)(t),h:L1(0,15)(t)}),p:L1(0,flat?.55:.8),feet:[],handsPed:true,
    other:(d,hp,s)=>{d["th"+s]=[-1,0,0];d["shk"+s]=N([-.2,0,-1]);d["ft"+s]=N([-1,0,.3])},
    arms:(d,HC,lat,z)=>{const sh=shOf(an,HC,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[CH.px,sh[s][1]*.8,z+.07],[0,0,-1]))}})},
  {var:[["base","Flexión articulada (clásico)",[]],["plana","Espalda plana: bisagra de cadera (adaptada)",["hernia","osteoporosis"]]],nota:"En Spine Stretch los pies quedan colgando o sobre un taco: el modelo no les da apoyo."});
C("chteaser","Teaser en Chair",["Sentado en el piso frente a la chair, pies en el pedal, tronco atrás","Subir a la V empujando el pedal","V sostenida"],
  function(an,c,t){const u=sm(t),lat=[0,1,0],rec=lerp(62,38,u),lf=lerp(5,12,u),tf=lerp(5,10,u),pel=sag(90+rec),lum=sag(90+rec-lf),thr=sag(90+rec-lf-tf),d=DIRS({pel,lum,thr,head:sag(90+rec-lf-tf-15)});
    const p=lerp(0,c.variante=="rodillas"?.25:.45,u),z=pz(p),legL=(an.th+an.shk)*(c.variante=="rodillas"?.8:.98),hx=CH.px-.03-Math.sqrt(Math.max(.04,legL*legL-Math.pow(z+an.ankH*.6-.1,2)));
    const post=(q,v)=>S(q,K(N(X(lat,v)),an.back));
    const cts=[{seg:"pel",p:sk=>A(sk.p.HC,K(d.pel,-an.back*.85)),z:0,main:true,n:"Piso (isquiones)"},{seg:"pel",p:sk=>post(sk.p.HC,d.pel),z:0,main:true,n:"Piso (sacro)"},{seg:"lum",p:sk=>post(sk.p.OM,d.lum),z:0,main:true,n:"Piso (zona lumbar)"}];
    const r=place(an,[hx,0,.1],lat,d,cts,{ik:(d2,HC)=>{const hp=hipsOf(an,HC,lat);["L","R"].forEach(s=>legTo(an,hp,d2,s,[CH.px-.03,hp[s][1],z+an.ankH*.6],[0,0,1],N([.5,0,1])));
      const v=N(S([CH.px,0,z+.25],shOf(an,HC,lat,d2).C7));both(d2,"ua",v);both(d2,"fa",v);both(d2,"hd",v)}});
    const ped=pedal(c,r.sk,["anL","anR"],p,"Pedal en los pies");return out(r,ped,{pedal:z})},
  {var:[["base","Piernas largas",[]],["rodillas","Rodillas flexionadas (más fácil)",[]]],nota:"Versión en el piso con los pies en el pedal: el resorte asiste a las piernas."});
function C0(v){return ()=>v}

/* ---------- Sentado en el asiento con el pedal al costado o atrás ---------- */
C("chmermaid","Mermaid en Chair",["Sentado de costado, inclinado, mano en el pedal arriba","Inclinarse más hacia el pedal bajándolo","Inclinación final"],
  function(an,c,t){const lat=[-1,0,0],u=sm(t),e=lerp(50,c.variante=="corto"?58:68,u),up=N(rot([0,0,1],[0,1,0],-e));const d=DIRS({pel:N(rot([0,0,1],[0,1,0],-e*.35)),lum:N(rot([0,0,1],[0,1,0],-e*.75)),thr:up,head:up});
    both(d,"th",[0,1,0]);both(d,"shk",N([0,.2,-1]));both(d,"ft",N([0,1,.2]));
    let z=CH.up,touch=true;
    const r=place(an,[.16,0,CH.zs+.1],lat,d,[seatCts(an,d)[0]],{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2),dx=CH.px-sh.L[0],ar=(an.ua+an.fa)*.97,zMin=sh.L[2]-Math.sqrt(Math.max(0,ar*ar-dx*dx))-.07;
      z=Math.max(pz(c.variante=="corto"?lerp(0,.5,u):lerp(0,1,u)),zMin);if(z>CH.up){touch=false}armTo(an,sh.L,d2,"L",[CH.px,sh.L[1],z+.07],[0,0,-1]);z=Math.min(z,CH.up);
      const v=N(A(up,[.3,0,0]));d2.uaR=v;d2.faR=v;d2.hdR=v}});
    const ph=touch?pedal(c,r.sk,["haL"],pOf(z),"Pedal en la mano"):null;["L","R"].forEach(s=>r.unk.push({seg:"th"+s,pt:A(r.sk.p["hip"+s],K(S(r.sk.p["kn"+s],r.sk.p["hip"+s]),.4)),dirs:pad(),name:"Asiento (muslo "+s+")"}));return out(r,ph,{pedal:z,rest:["shkL","ftL","shkR","ftR"]})},
  {var:[["base","Rango completo",[]],["corto","Rango corto de inclinación",[]]]});
C("chtriceps","Triceps Press (Chair)",["Sentado en el piso de espaldas a la chair, manos en el pedal","Bajar el pedal extendiendo los codos","Codos extendidos"],
  function(an,c,t){const lat=[0,-1,0],u=sm(t),d=DIRS({pel:[0,0,1],lum:[0,0,1],thr:[0,0,1],head:[0,0,1]});both(d,"th",[-1,0,0]);both(d,"shk",[-1,0,0]);both(d,"ft",[0,0,1]);
    const p=lerp(0,.95,u),z=pz(p);
    const cts=[{seg:"pel",p:sk=>A(sk.p.HC,[0,0,-an.back*.85]),z:0,main:true,n:"Piso (isquiones)"}].concat(["L","R"].map(s=>({seg:"shk"+s,p:P("an"+s),z:0,off:.045,dirs:padF(),n:"Talón "+s})));
    const r=place(an,[-.28,0,.1],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);["L","R"].forEach(s=>armTo(an,sh[s],d2,s,[CH.px,sh[s][1]*1.05,z+.07],[0,0,1]))}});
    const ph=pedal(c,r.sk,["haL","haR"],p,"Pedal en las manos");return out(r,ph,{pedal:z})},
  {nota:"Versión sentado en el piso de espaldas a la chair."});

/* ---------- Boca abajo sobre el asiento ---------- */
C("chswan","Swan en Chair",["Boca abajo sobre el asiento, manos en el pedal abajo","Extender la columna dejando subir el pedal","Extensión final"],
  function(an,c,t){const lat=[0,-1,0],u=sm(t),short=c.variante=="corto",e=lerp(-30,short?0:22,u);const fw=[-1,0,0];
    const d=DIRS({pel:N(rot(fw,lat,-Math.max(-8,e*.25))),lum:N(rot(fw,lat,-e*.55)),thr:N(rot(fw,lat,-e)),head:N(rot(fw,lat,-e-10))});
    both(d,"th",[1,0,0]);both(d,"shk",[1,0,0]);both(d,"ft",N([.3,0,-1]));
    const p=lerp(1,short?.55:.1,u),z=pz(p);
    const cts=[{seg:"pel",p:sk=>A(sk.p.HC,[0,0,-an.back]),z:CH.zs,main:true,n:"Asiento (pelvis)"},{seg:"lum",p:sk=>A(sk.p.OM,[0,0,-an.back]),z:CH.zs,dirs:pad(),n:"Asiento (abdomen)"}];
    const r=place(an,[.3,0,CH.zs+.1],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);["L","R"].forEach(s=>armTo(an,sh[s],d2,s,[CH.px,sh[s][1],z+.07],[1,0,0]))}});
    const ph=pedal(c,r.sk,["haL","haR"],p,"Pedal en las manos");return out(r,ph,{pedal:z})},
  {var:[["base","Rango completo",[]],["corto","Rango corto, sin extensión lumbar (adaptada)",["estenosis"]]],nota:"Piernas largas en el aire detrás del asiento."});

/* ---------- De pie ---------- */
function standCh(an,c,t,o){const lat=o.lat||[0,1,0],fwd=N(X(lat,[0,0,1])),d=DIRS({});o.body(d,t);const HC=o.HC(t),hp=hipsOf(an,HC,lat);const cts=[];let ped=null;
  for(const s of["L","R"]){const f=o.foot(s,t);if(!f)continue;const fa=(f.pf||0)*deg,fd=N(A(K(fwd,Math.cos(fa)),[0,0,-Math.sin(fa)]));
    const fy=f.y!=null?f.y:hp[s][1],toe=[f.x,fy,f.z],ank=f.pf>5?S(toe,K(fd,an.ft)):A([f.x-an.ft*.75,fy,f.z],[0,0,an.ankH]);
    const T=f.pf>5?ank:ank;legTo(an,hp,d,s,T,f.bend||fwd,f.pf>5?fd:N(A(fwd,[0,0,-an.ankH/an.ft])));}
  if(o.ik)o.ik(d,HC,lat);const sk=build(an,HC,lat,d);
  for(const s of["L","R"]){const f=o.foot(s,t);if(!f)continue;
    if(f.ped){ped=ped||[];ped.push(s)}
    else{const toeP=sk.p["to"+s];cts.push({seg:"ft"+s,pt:[toeP[0],toeP[1],f.z],dirs:f.pf>5?padF():pad(),name:(f.n||"Pie")+" (punta) "+s});
      if(!(f.pf>5))cts.push({seg:"ft"+s,pt:[sk.p["an"+s][0],sk.p["an"+s][1],f.z],dirs:padF(),name:(f.n||"Pie")+" (talón) "+s})}}
  (o.extra||[]).forEach(e=>cts.push(e(sk)));
  const pp=o.p?o.p(t):0,pd=ped?pedal(c,sk,ped.map(s=>"an"+s),pp,"Pedal en el pie"):null;
  return Object.assign(out({sk,unk:cts},pd,{pedal:pz(pp)}),o.rest?{rest:o.rest}:{})}
const armsDown=(d)=>{const v=[0,0,-1];both(d,"ua",v);both(d,"fa",v);both(d,"hd",v)};
const handsHips=(d,lat)=>{["L","R"].forEach(s=>{const o=s=="L"?1:-1;d["ua"+s]=N([0,o*.25*lat[1],-1]);d["fa"+s]=N([.6,-o*.5*lat[1],.3]);d["hd"+s]=d["fa"+s]})};
// pie sobre el pedal: el pedal sigue al pie mientras alcanza; si no, el pie se separa
function pedFoot(an,HC,s,lat,want,reach){const hp=hipsOf(an,HC,lat)[s],dx=CH.px-hp[0],dy=0,r=reach*(an.th+an.shk);const zMin=hp[2]-Math.sqrt(Math.max(0,r*r-dx*dx-dy*dy))-an.ankH;const z=Math.max(want,zMin);return {z:Math.min(CH.up,z),off:z>CH.up}}
C("chstandpump","Standing Leg Pump",["De pie frente a la chair, un pie en el pedal arriba","Bajar el pedal con la pierna de trabajo","Pedal abajo"],
  function(an,c,t){const u=sm(t),lat=[0,1,0],lean=lerp(10,c.variante=="manos"?28:16,u),tr=sag(90-lean);const HC=[-.42+lean*.004,.05,.92];
    return standCh(an,c,t,{lat,HC:()=>HC,p:L1(0,c.variante=="corto"?.5:1),body:(d)=>{d.pel=tr;d.lum=tr;d.thr=tr;d.head=sag(90-lean*.5);armsDown(d)},
      foot:(s,t)=>s=="L"?{x:HC[0]+.1,y:.08,z:0,n:"Piso"}:{ped:true},
      ik:(d,HC2)=>{const hp=hipsOf(an,HC2,lat);const z=pz(c.variante=="corto"?lerp(0,.5,u):lerp(0,1,u));legTo(an,hp,d,"R",[CH.px-.04,hp.R[1],z+an.ankH*.7],[1,0,.3],N([1,0,-.6]));
        if(c.variante=="manos"){const sh=shOf(an,HC2,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[CH.hx+.05,sh[s][1],CH.hz],[0,0,-1]))}},
      extra:c.variante=="manos"?[sk=>({seg:"hdL",pt:sk.p.haL,dirs:grip(),name:"Manos en las manijas"}),sk=>({seg:"hdR",pt:sk.p.haR,dirs:grip(),name:"Manos en las manijas"})]:[]})},
  {var:[["base","Sin apoyo de manos",[]],["manos","Con apoyo de manos en las manijas",[]],["corto","Rango corto de pedal",[]]]});
C("chcalf","Calf Press de pie (Chair)",["De pie con el antepié en el pedal abajo, manos en las manijas","Subir los talones","Talones arriba"],
  function(an,c,t){const u=sm(t),lat=[0,1,0],pf=lerp(-12,c.variante=="corto"?15:30,u),fa=pf*deg,fwd=[1,0,0];
    const toeX=CH.px+.06,toeZ=CH.down;const fd=N([Math.cos(fa),0,-Math.sin(fa)]),ank=A(S([toeX,0,toeZ+.01],K(fd,an.ft*.78)),[0,0,an.ankH*.35]);
    const d=DIRS({pel:sag(88),lum:sag(88),thr:sag(88),head:[0,0,1]});const HC=A(ank,[.0,0,.97*(an.th+an.shk)]);
    const lg=["L","R"].map(s=>s);const hp=hipsOf(an,HC,lat);lg.forEach(s=>legTo(an,hp,d,s,[ank[0],hp[s][1],ank[2]],fwd,fd));
    const sh=shOf(an,HC,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[CH.hx,sh[s][1]*1.1,CH.hz],[0,0,-1]));const sk=build(an,HC,lat,d);
    const unk=[];["L","R"].forEach(s=>{unk.push({seg:"ft"+s,pt:[sk.p["to"+s][0],sk.p["to"+s][1],toeZ],dirs:padF(),name:"Antepié en el pedal "+s},{seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Manos en las manijas "+s})});
    return {sk,known:[],unk,carriage:0,springF:pedalN(c,1),chair:true,rest:[],pedal:CH.down}},
  {var:[["base","Rango completo",[]],["corto","Rango corto, sin subir del todo",[]]],nota:"El peso del cuerpo deja el pedal abajo (tope): el resorte no cambia la carga."});
// subir al asiento: pie de adelante en el asiento, pie de atrás en el pedal
function upFront(an,c,t,o){const u=sm(t),lat=[0,1,0],top=[.22,.1,CH.zs],legL=an.th+an.shk;
  const h=o.h(u),HC=[lerp(-.02,.17,o.fx?o.fx(u):u),0,CH.zs+an.ankH+h*legL];const lean=o.lean(u),tr=sag(90-lean);
  const d=DIRS({pel:tr,lum:tr,thr:tr,head:sag(90-lean*.4)});armsDown(d);
  const hp=hipsOf(an,HC,lat);legTo(an,hp,d,"L",[top[0]-an.ft*.7,hp.L[1],CH.zs+an.ankH],[1,0,0],N([1,0,-an.ankH/an.ft]));
  const pf=pedFoot(an,HC,"R",lat,pz(o.p(u)),.985);legTo(an,hp,d,"R",[CH.px-.03,hp.R[1],pf.z+an.ankH*.7],[1,0,0],N([1,0,-.7]));
  if(o.hands){const sh=shOf(an,HC,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[CH.hx,sh[s][1]*1.15,CH.hz],[0,0,-1]))}
  const sk=build(an,HC,lat,d);const unk=[{seg:"ftL",pt:[sk.p.toL[0],sk.p.toL[1],CH.zs],dirs:padF(),name:"Asiento (punta del pie)"},{seg:"ftL",pt:[sk.p.anL[0],sk.p.anL[1],CH.zs],dirs:padF(),name:"Asiento (talón)"}];
  if(o.hands)["L","R"].forEach(s=>unk.push({seg:"hd"+s,pt:sk.p["ha"+s],dirs:grip(),name:"Manos en las manijas "+s}));
  const p=pOf(pf.z),ped=pf.off?null:pedal(c,sk,["anR"],p,"Pedal en el pie de atrás");
  return {sk,known:ped?ped.known:[],unk:unk.concat(ped?ped.unk:[]),carriage:0,springF:ped?ped.F:0,chair:true,rest:[],pedal:pz(p)}}
C("chstepup","Going Up Front / Step Up",["Un pie en el asiento, el otro en el pedal abajo","Subir extendiendo la pierna de arriba","Arriba: el pedal llega al tope y el pie de atrás queda suelto"],
  function(an,c,t){const m=c.variante=="manos";return upFront(an,c,t,{h:u=>lerp(.5,.9,u),lean:u=>lerp(30,8,u),p:u=>lerp(1,0,u),hands:m})},
  {var:[["base","Sin apoyo de manos",[]],["manos","Con apoyo de manos en las manijas",[]]]});
C("chlunge","Lunge en Chair",["Un pie en el asiento, el otro en el pedal arriba","Bajar el pedal en estocada","Estocada abajo"],
  function(an,c,t){const sh=c.variante=="corto";return upFront(an,c,t,{h:u=>lerp(.8,sh?.7:.55,u),fx:u=>lerp(.6,.3,u),lean:u=>lerp(8,sh?14:22,u),p:u=>lerp(0,sh?.5:1,u),hands:true})},
  {var:[["base","Rango completo",[]],["corto","Rango corto de pedal, rodilla alineada (adaptada)",["rodilla"]]]});

/* ---------- Pike: de pie sobre el pedal, manos en el asiento ---------- */
C("chpike","Pike (Chair)",["De pie sobre el pedal abajo, manos en el asiento","Subir la pelvis en pica dejando subir el pedal","Pica arriba"],
  function(an,c,t){const u=sm(t),lat=[0,1,0],p=lerp(1,c.variante=="corto"?.6:.3,u),z=pz(p),arm=(an.ua+an.fa)*.97,legL=(an.th+an.shk)*.99,Ltr=an.pel+an.lum+an.thr;
    const hx=.3,ank=[CH.px-.02,0,z+an.ankH*.8],Fp=pedalN(c,p);
    // los hombros se adelantan o atrasan respecto de las manos hasta que el peso quede repartido entre manos y pedal
    const mk=dx=>{const C7=[hx+dx,0,CH.zs+.07+Math.sqrt(Math.max(.01,arm*arm-dx*dx))+an.shDrop*.5];
      const hcOf=a=>A(C7,K([-Math.cos(a*deg),0,Math.sin(a*deg)],Ltr)),a=bisect(x=>L(S(ank,hcOf(x)))-legL,-60,110);
      const HC=hcOf(a),td=N(S(C7,HC)),d=DIRS({pel:td,lum:td,thr:td,head:N(A(td,[0,0,-.5]))});
      const hp=hipsOf(an,HC,lat),fd=N([.6,0,-1]);["L","R"].forEach(s=>legTo(an,hp,d,s,[ank[0],hp[s][1],ank[2]],[1,0,0],fd));
      const sh=shOf(an,HC,lat,d);["L","R"].forEach(s=>armTo(an,sh[s],d,s,[hx,sh[s][1],CH.zs+.07],[-1,0,0]));const sk=build(an,HC,lat,d);
      const W=sk.seg.reduce((q,g)=>q+g.m,0),xc=sk.seg.reduce((q,g)=>q+g.m*g.com[0],0)/W;return {sk,HC,d,imb:W*G*(xc-hx)-Fp*(sk.p.anL[0]-hx)}};
    const dx=bisect(v=>mk(v).imb,-.3,.3),{sk,HC,d}=mk(dx);
    const unk=["L","R"].map(s=>({seg:"hd"+s,pt:sk.p["ha"+s],dirs:padF(),name:"Manos en el asiento "+s}));
    const ph=pedal(c,sk,["anL","anR"],p,"Pedal en los pies");return {sk,known:ph.known,unk:unk.concat(ph.unk),carriage:0,springF:ph.F,chair:true,rest:[],pedal:z}},
  {var:[["base","Pica completa",[]],["corto","Pica corta, pedal a mitad de recorrido",[]]],nota:"Ejercicio avanzado: casi todo el peso pasa a los brazos, por eso la exigencia de hombros es muy alta."});

window.SIMC={CH,DEF_CHAIR,CHRES,pedalN};
})();
