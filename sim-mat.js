/* MB Pilates Fisio — Simulador: ejercicios de Mat (tandas).
   Tanda Mat 1: boca arriba en la colchoneta (abdominales, piernas, puentes, inversiones y rotaciones). */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build}=window.SIMM;
const {DIRS,both,push,free,grip,pad,padF,hipsOf,legTo,bisect,smooth,reg}=window.SIMH;
const deg=Math.PI/180,lat=[0,1,0],sm=smooth;
const CUNA=["cuna","Tronco inclinado con cuña (adaptada)",["embarazo"]];
const L1=(a,b)=>t=>lerp(a,b,sm(t)),C=v=>()=>v;
const HEADDOWN_PATS=["hernia","osteoporosis","cervicalgia","diastasis","suelo"];

/* o: flexT(t) cabeza/hombros elevados (°), lumF(t) imprint (°), rotT(t) rotación del tronco (°),
      legs:{L:{a,k,ab,rx},R:{...}} o {plant:true} pies apoyados, arms:"rest"|"head"|{f,e} (por lado opcional),
      bridge(t) elevación de pelvis (°), inv:{lift,flex} inversión, ball:{...} */
function matSup(an,c,t,o){
  const inc=c.variante=="cuna"?22:0,headDown=c.variante=="cabeza"||inc>0;
  let flexT=headDown?0:(o.flexT?o.flexT(t):0);const lumF=o.lumF?o.lumF(t):0,rotT=o.rotT?o.rotT(t):0;
  const Ltr=an.pel+an.lum+an.thr,baseZ=an.back+(o.sacro||0);
  const tr=sag(180-inc),known=[],unk=[],rest=[],balls=[];
  let d,HC,C7;
  if(o.bridge||o.inv){const lift=o.bridge?o.bridge(t):o.inv.lift(t),fl=o.inv?o.inv.flex(t):0;C7=[.85,0,an.back];
    const up=sag(lift),td=K(up,-1);d=DIRS({pel:N(rot(td,lat,-fl*.6)),lum:td,thr:N(rot(td,lat,fl*.4)),head:sag(180)});HC=A(C7,K(up,Ltr))}
  else{d=DIRS({pel:N(rot(tr,lat,-lumF*.5)),lum:N(rot(tr,lat,lumF*.5)),thr:flexT?sag(180-inc-flexT):tr});d.head=flexT?sag(180-inc-flexT-18):sag(180-inc-5);
    HC=[1.25,0,baseZ];if(inc)HC[2]=an.back}
  if(rotT)d.latSh=N(rot(lat,d.thr,rotT));
  // piernas
  const leg=(s,g)=>{const a=g.a(t),k=g.k?g.k(t):0,ab=g.ab?g.ab(t):0;let th=N([Math.cos(a*deg),(s=="L"?1:-1)*Math.sin(ab*deg),Math.sin(a*deg)]);let sh=N(rot(th,lat,k));
    if(g.rx){const r=g.rx(t);th=N(rot(th,[1,0,0],r));sh=N(rot(sh,[1,0,0],r))}d["th"+s]=th;d["shk"+s]=sh;d["ft"+s]=N(rot(sh,lat,-75))};
  const lg=o.legs||{plant:true};
  const planted=[];
  for(const s of["L","R"]){const g=lg[s]||lg;
    if(g.plant){planted.push(s);const fx=(g.fx?g.fx(t):.56)*(an.th+an.shk),hp=hipsOf(an,HC,lat)[s],y=hp[1]+(g.open?(s=="L"?1:-1)*g.open(t):0);
      const bx=(o.bridge||o.inv)?C7[0]+Ltr:HC[0];
      const T=o.ball&&o.ball.feet?[bx+fx+.15,y,o.ball.top+an.ankH*.4]:[bx+fx,y,an.ankH];
      legTo(an,hipsOf(an,HC,lat),d,s,T,[0,0,1],[1,0,.2]);if(g.rx){const r=g.rx(t);d["th"+s]=N(rot(d["th"+s],[1,0,0],r));d["shk"+s]=N(rot(d["shk"+s],[1,0,0],r))}}
    else leg(s,g)}
  // brazos
  const am=o.arms||"rest";
  if(am=="rest"){both(d,"ua",[1,0,-.02]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0])}
  else if(am=="head"){for(const s of["L","R"]){const sg=s=="L"?1:-1,lt=d.latSh||lat;d["ua"+s]=N(A(K(lt,sg*.85),K(d.thr,.45)));d["fa"+s]=N(A(K(lt,-sg*.8),K(d.thr,.55)));d["hd"+s]=d["fa"+s]}}
  else for(const s of["L","R"]){const g=am[s]||am,f=g.f(t),e=g.e?g.e(t):0;const ua=sag(f);d["ua"+s]=g.side?N(A(K(lat,(s=="L"?1:-1)*g.side),[Math.cos(f*deg),0,Math.sin(f*deg)])):ua;d["fa"+s]=N(rot(d["ua"+s],lat,-e));d["hd"+s]=d["fa"+s]}
  const sk=build(an,HC,lat,d),sg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));
  // apoyos en la colchoneta (o en la cuña)
  if(o.bridge||o.inv){const lift=o.bridge?o.bridge(t):o.inv.lift(t);unk.push({seg:"thr",pt:A(sk.p.C7,[0,0,-an.back]),dirs:padF(),name:"Colchoneta (escápulas)"});
    if(lift<10)unk.push({seg:"pel",pt:A(sg.pel.com,[0,0,-an.back]),dirs:padF(),name:"Colchoneta (pelvis)"},{seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Colchoneta (zona lumbar)"});
    else unk.push({seg:"thr",pt:A(sg.thr.com,[0,0,-an.back]),dirs:pad(),name:"Colchoneta (espalda alta)"});rest.push("head")}
  else{const w=o.sacro?0:.09;   // la espalda es ancha: apoyos a ambos lados resisten el rolido
    [-1,1].forEach(sd=>unk.push({seg:"pel",pt:A(sg.pel.com,[0,sd*w,-baseZ]),dirs:padF(),name:o.sacro?"Pelota bajo el sacro":"Colchoneta (pelvis)"}));
    unk.push({seg:"lum",pt:A(sg.lum.com,[0,0,-an.back]),dirs:pad(),name:"Colchoneta (zona lumbar)"});
    if(!flexT){[-1,1].forEach(sd=>unk.push({seg:"thr",pt:A(sg.thr.com,[0,sd*.11,-an.back]),dirs:pad(),name:inc?"Cuña (espalda)":"Colchoneta (espalda alta)"}));rest.push("head")}
    else unk.push({seg:"thr",pt:A(sk.p.XI,[0,0,-an.back]),dirs:pad(),name:"Colchoneta (espalda baja)"})}
  planted.forEach(s=>unk.push({seg:"ft"+s,pt:A(sk.p["an"+s],[0,0,-an.ankH*(o.ball&&o.ball.feet?.4:1)]),dirs:padF(),name:o.ball&&o.ball.feet?"Pie sobre la pelota "+s:"Pie en el suelo "+s}));
  if(am=="rest")rest.push("uaL","faL","hdL","uaR","faR","hdR");
  if(o.armsFloor)["L","R"].forEach(s=>unk.push({seg:"fa"+s,pt:sk.p["wr"+s],dirs:padF(),name:"Brazos en el suelo "+s}));
  if(o.ball){if(o.ball.feet)balls.push({c:[C7[0]+Ltr+.56*(an.th+an.shk)+.15,0,o.ball.top-.3],r:.3});
    if(o.ball.sacro)balls.push({c:[HC[0],0,.09],r:.09});if(o.ball.hands){const m=K(A(sk.p.haL,sk.p.knR),.5);balls.push({c:m,r:.13})}}
  return {sk,known,unk,carriage:0,springF:0,rest,balls,wedge:inc?{inc,from:sk.p.HC,to:sk.p.C7}:null}}
const M=(id,n,fases,o,extra={})=>reg(Object.assign({id,n,m:"M",set:extra.var?["variante"]:[],def:{},fases,pose(an,c,t){return matSup(an,c,t,o)}},extra));
const TAB={a:C(90),k:C(90)};

/* ---------- Abdominales con cabeza elevada ---------- */
M("hundred","The Hundred",["Cabeza y hombros elevados, piernas a 45°","Bombeo de brazos con respiración","Brazos junto a la cadera"],
  {flexT:C(30),lumF:C(8),legs:{a:C(45),k:C(0)},arms:{f:t=>lerp(12,2,(Math.sin(t*Math.PI*4)+1)/2)}},
  {var:[["base","Clásico",[]],["cabeza","Cabeza apoyada y piernas en mesa (adaptada)",HEADDOWN_PATS],CUNA],
   poseVar:{cabeza:{legs:TAB,arms:{f:t=>lerp(12,2,(Math.sin(t*Math.PI*4)+1)/2)}}}});
M("arohundred","Hundred con aro entre tobillos",["Cabeza elevada, aro entre los tobillos","Bombeo de brazos presionando el aro","Final"],
  {flexT:C(30),lumF:C(8),legs:{a:C(45),k:C(0)},arms:{f:t=>lerp(12,2,(Math.sin(t*Math.PI*4)+1)/2)}},
  {var:[["base","Clásico",[]],["cabeza","Cabeza apoyada, sin elevar el tronco (adaptada)",["cervicalgia"]]],nota:"El aro entre los tobillos suma trabajo de aductores (no cuantificado)."});
M("chestlift","Chest Lift",["Boca arriba, rodillas flexionadas","Elevar cabeza y hombros","Arriba"],
  {flexT:L1(0,32),lumF:L1(0,8),arms:"head"},
  {var:[["base","Elevación clásica",[]],["cabeza","Cabeza apoyada, solo activación abdominal (adaptada)",["hernia","osteoporosis","cervicalgia"]]]});
M("obliquecurl","Oblique Curl",["Boca arriba, manos detrás de la cabeza","Elevar y rotar hacia la rodilla contraria","Arriba en rotación"],
  {flexT:L1(0,30),lumF:L1(0,6),rotT:L1(0,25),arms:"head"},
  {var:[["base","Clásico",[]],["cabeza","Cabeza apoyada, rotación mínima desde las costillas (adaptada)",["cervicalgia"]]]});
M("crisscross","Criss-Cross",["Cabeza elevada, una rodilla al pecho","Rotar hacia la rodilla contraria cambiando de pierna","Lado opuesto"],
  {flexT:C(32),lumF:C(8),rotT:L1(-25,25),arms:"head",legs:{L:{a:L1(100,20),k:L1(110,0)},R:{a:L1(20,100),k:L1(0,110)}}});
M("dls","Double Leg Stretch",["Recogido: rodillas al pecho, cabeza elevada","Extender brazos y piernas","Brazos y piernas largos"],
  {flexT:C(32),lumF:C(8),legs:{a:L1(115,35),k:L1(110,0)},arms:{f:L1(35,160),e:L1(40,0)}},
  {var:[["base","Clásico",[]],["cabeza","Cabeza apoyada, columna neutra, rango corto (adaptada)",["hernia","osteoporosis","cervicalgia"]],["alto","Piernas más altas, rango corto (adaptada)",["hiperlordosis"]]],
   poseVar:{alto:{flexT:C(32),lumF:C(10),legs:{a:L1(115,65),k:L1(110,0)},arms:{f:L1(35,140),e:L1(40,0)}}}});
M("scissors","Single Straight Leg (Scissors)",["Una pierna arriba tomada, la otra larga","Cambio de piernas en tijera","Lado opuesto"],
  {flexT:C(32),lumF:C(8),legs:{L:{a:L1(100,25),k:C(0)},R:{a:L1(25,100),k:C(0)}},arms:{f:C(60),e:C(60)}},
  {var:[["base","Clásico",[]],["rodilla","Cabeza apoyada y rodilla flexionada (adaptada)",["hernia","ciatica","osteoporosis"]],["alto","Piernas más altas y cabeza apoyada (adaptada)",["hiperlordosis"]]],
   poseVar:{rodilla:{legs:{L:{a:L1(90,45),k:C(90)},R:{a:L1(45,90),k:C(90)}},arms:"rest"},alto:{legs:{L:{a:L1(100,60),k:C(0)},R:{a:L1(60,100),k:C(0)}},arms:"rest"}}});
M("lowerlift","Double Straight Leg / Lower Lift",["Piernas verticales, manos detrás de la cabeza","Bajar las piernas sin despegar la zona lumbar","Piernas a 35°"],
  {flexT:C(30),lumF:C(10),legs:{a:L1(90,35),k:C(0)},arms:"head"},
  {var:[["base","Clásico",[]],["corto","Cabeza apoyada, rodillas flexionadas y rango corto (adaptada)",["lumbalgia"]]],poseVar:{corto:{legs:{a:L1(90,65),k:C(60)},arms:"rest"}}});

/* ---------- Estabilidad lumbopélvica (cabeza apoyada) ---------- */
const EMB=e=>Object.assign({var:[["base","Boca arriba (clásico)",[]],CUNA]},e||{});
M("deadbug","Dead Bug / Toe Taps",["Piernas en mesa, brazos al techo","Extender brazo y pierna opuestos","Brazo y pierna largos"],
  {legs:{L:TAB,R:{a:L1(90,15),k:L1(90,0)}},arms:{L:{f:L1(90,170)},R:{f:C(90)}}},EMB());
M("pdeadbug","Dead Bug con fitball",["Pelota entre manos y rodillas","Extender brazo y pierna opuestos","Brazo y pierna largos"],
  {legs:{L:TAB,R:{a:L1(90,15),k:L1(90,0)}},arms:{L:{f:C(90)},R:{f:L1(90,170)}},ball:{hands:true}},EMB({nota:"La presión contra la pelota es fuerza interna: no se suma al cálculo."}));
M("ptoetaps","Toe Taps con pelota bajo el sacro",["Pelvis sobre la pelota, piernas en mesa","Bajar un pie a tocar el suelo","Toque"],
  {sacro:.09,legs:{L:TAB,R:{a:L1(90,40),k:L1(90,110)}},ball:{sacro:true}},EMB());
M("heelslide","Heel Slides",["Rodillas flexionadas, pies apoyados","Deslizar un talón hasta extender la pierna","Pierna larga"],
  {legs:{L:{plant:true},R:{plant:true,fx:t=>lerp(.56,.97,sm(t))}}},EMB());
M("breath","Respiración + suelo pélvico",["Rodillas flexionadas, respiración costal","Exhalación con activación","Final"],{},{nota:"La activación del suelo pélvico y del transverso no genera momentos articulares visibles en el modelo."});
M("pelvictilt","Pelvic Tilt / Imprint",["Pelvis neutra","Báscula posterior (imprint)","Imprint"],{lumF:L1(0,12)},EMB());
M("kneefolds","Knee Folds / Tabletop",["Pies apoyados","Llevar una rodilla a mesa","Pierna en mesa"],{legs:{L:{plant:true},R:{a:L1(40,90),k:L1(100,90)}}},EMB());
M("kneestirs","Knee Stirs",["Piernas en mesa","Círculos pequeños con las rodillas juntas","Rodillas hacia un lado"],{legs:{a:t=>90+10*Math.sin(t*Math.PI*2),k:C(90),rx:t=>12*Math.cos(t*Math.PI*2)}},EMB());
M("armarcs","Arm Arcs / Ribcage Arms",["Brazos al techo","Llevar los brazos por encima de la cabeza","Brazos atrás sin abrir costillas"],{arms:{f:L1(90,170)}},EMB());
M("legcircle","Single Leg Circle",["Una pierna vertical","Círculo: bajar y llevar hacia afuera","Fin del círculo"],
  {legs:{L:{plant:true},R:{a:t=>lerp(90,60,(1-Math.cos(t*Math.PI*2))/2),k:C(0),rx:t=>-20*Math.sin(t*Math.PI*2)}},armsFloor:true},EMB());
M("corkscrew","Corkscrew",["Piernas verticales juntas","Círculo de ambas piernas hacia un lado","Lado opuesto"],
  {legs:{a:t=>lerp(90,55,(1-Math.cos(t*Math.PI*2))/2),k:C(0),rx:t=>25*Math.sin(t*Math.PI*2)},armsFloor:true});
M("windshield","Windshield Wipers / Rotación supina",["Piernas en mesa","Dejar caer las rodillas hacia un lado","Rotación máxima"],
  {legs:{a:C(90),k:C(90),rx:L1(0,45)},armsFloor:true},
  {nota:"El modelo mantiene la pelvis fija: el trabajo de los oblicuos para controlar la caída de las piernas está subestimado.",var:[["base","Piernas en mesa (clásico)",[]],["corto","Pies apoyados, rango corto, rodillas separadas (adaptada)",["hernia","osteoporosis","cadera"]],CUNA],
   poseVar:{corto:{legs:{plant:true,open:C(.06),rx:L1(0,15)},armsFloor:true}}});

/* ---------- Puentes ---------- */
M("bridge","Shoulder Bridge / Puente",["Pelvis apoyada","Elevar la pelvis","Puente arriba"],{bridge:L1(0,28)},EMB());
M("slbridge","Single Leg Bridge",["Puente en neutro","Extender una pierna sin que caiga la pelvis","Pierna extendida"],
  {bridge:C(24),legs:{L:{plant:true},R:{a:t=>lerp(40,-24+24,sm(t)),k:L1(90,0)}}},EMB());
M("aroaddbridge","Puente con aro entre rodillas",["Pelvis apoyada, aro entre las rodillas","Elevar la pelvis apretando el aro","Puente arriba"],{bridge:L1(0,26)},EMB({nota:"El aro entre las rodillas suma trabajo de aductores (no cuantificado)."}));
M("pbridge","Puente con pies sobre fitball",["Talones sobre la pelota","Elevar la pelvis","Puente arriba"],{bridge:L1(0,24),ball:{feet:true,top:.6}},EMB());

/* ---------- Inversiones ---------- */
M("rollover","Roll Over",["Piernas verticales","Rodar hasta llevar las piernas por encima de la cabeza","Pies hacia el suelo detrás de la cabeza"],
  {inv:{lift:L1(0,70),flex:L1(0,45)},legs:{a:L1(90,190),k:C(0)},arms:"rest",armsFloor:true});
M("jackknife","Jackknife",["Piernas por encima de la cabeza","Subir las piernas al techo con la pelvis en el aire","Piernas verticales"],
  {inv:{lift:L1(70,85),flex:L1(45,10)},legs:{a:L1(190,92),k:C(0)},arms:"rest",armsFloor:true});

// variantes que cambian la postura
window.SIME.EXS.filter(e=>e.m=="M"&&e.poseVar&&!e._pv).forEach(e=>{e._pv=1;const p0=e.pose;e.pose=function(an,c,t){const pv=e.poseVar[c.variante];if(!pv)return p0.call(this,an,c,t);return matSup(an,c,t,pv)}});
})();

/* =====================  MAT 2: SENTADOS Y RODANDO  ===================== */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build}=window.SIMM;
const {DIRS,both,push,free,pad,padF,hipsOf,legTo,bisect,smooth,reg}=window.SIMH;
const deg=Math.PI/180,lat=[0,1,0],sm=smooth,L1=(a,b)=>t=>lerp(a,b,sm(t)),C=v=>()=>v;
const G=9.81;
/* o.trunk(t)->{p,lf,tf,hd}: p = inclinación hacia atrás desde la vertical (90 = acostado), lf/tf flexión lumbar/dorsal
   o.legs: "floor" | {plant:fx} | {L:{a,k,ab,rx},R:{...}} | "fold"   o.arms: "head" | "back" | "rest" | {f,e,side}   o.rot, o.side, o.balance, o.seat */
function matSeat(an,c,t,o){
  const tr=o.trunk(t),pel=sag(90+tr.p),lum=N(rot(pel,lat,tr.lf||0)),thr=N(rot(lum,lat,tr.tf||0));
  const d=DIRS({pel,lum,thr,head:N(rot(thr,lat,tr.hd!=null?tr.hd:8))});
  if(o.side){const b=o.side(t);d.lum=N(rot(d.lum,[1,0,0],-b*.4));d.thr=N(rot(d.thr,[1,0,0],-b));d.head=N(rot(d.head,[1,0,0],-b*1.1))}
  if(o.rot){d.latSh=N(rot(lat,d.thr,o.rot(t)))}
  const lg=o.legs||"floor",restL=[];
  if(lg=="floor"){both(d,"th",[1,0,0]);both(d,"shk",[1,0,0]);both(d,"ft",[0,0,1]);restL.push("thL","shkL","ftL","thR","shkR","ftR")}
  else if(lg=="fold"){d.thL=N([.7,.7,0]);d.shkL=N([-.6,.8,0]);d.thR=N([.85,.5,0]);d.shkR=N([-.5,.85,0]);both(d,"ft",[0,0,1]);restL.push("thL","shkL","ftL","thR","shkR","ftR")}
  const plantS=lg.plant?["L","R"]:["L","R"].filter(s=>lg[s]&&lg[s].plant);const plantFx=s=>{const p=lg.plant||lg[s].plant;return p.fx?p.fx(t):.62};
  if(!lg.plant&&lg!="floor"&&lg!="fold")for(const s of["L","R"]){const g=lg[s]||lg;if(g.plant)continue;if(g.floor){d["th"+s]=[1,0,0];d["shk"+s]=[1,0,0];d["ft"+s]=[0,0,1];restL.push("th"+s,"shk"+s,"ft"+s);continue}
    const a=g.a(t),k=g.k?g.k(t):0,ab=g.ab?g.ab(t):0;let th=N([Math.cos(a*deg),(s=="L"?1:-1)*Math.sin(ab*deg),Math.sin(a*deg)]),sh=N(rot(th,lat,k));
    if(g.rx){const r=g.rx(t);th=N(rot(th,[1,0,0],r));sh=N(rot(sh,[1,0,0],r))}d["th"+s]=th;d["shk"+s]=sh;d["ft"+s]=N(rot(sh,lat,-75))}
  const am=o.arms||"rest";
  const setArms=()=>{if(am=="head"){for(const s of["L","R"]){const sg=s=="L"?1:-1,lt=d.latSh||lat;d["ua"+s]=N(A(K(lt,sg*.85),K(d.thr,.45)));d["fa"+s]=N(A(K(lt,-sg*.8),K(d.thr,.55)));d["hd"+s]=d["fa"+s]}}
    else if(am=="rest"){both(d,"ua",N([.2,0,-1]));both(d,"fa",N([1,0,-.3]));both(d,"hd",[1,0,0])}
    else if(am!="back")for(const s of["L","R"]){const g=am[s]||am,f=g.f(t),e=g.e?g.e(t):0,sd=g.side?g.side(t):0;const lt=d.latSh||lat;
      const ua=N(A(K(sag(f),Math.cos(sd*deg)),K(lt,(s=="L"?1:-1)*Math.sin(sd*deg))));d["ua"+s]=ua;d["fa"+s]=N(rot(ua,lat,-e));d["hd"+s]=d["fa"+s]}};
  setArms();
  let HC=[1.0,0,.1];
  const mk=()=>{if(plantS.length||am=="back"){const sk0=build(an,HC,lat,d);
      for(const s of plantS){const fx=plantFx(s)*(an.th+an.shk);legTo(an,hipsOf(an,HC,lat),d,s,[HC[0]+fx,(s=="L"?1:-1)*an.wHip,an.ankH],[0,0,1],[1,0,.2])}
      if(am=="back")for(const s of["L","R"]){const sh=sk0.p["sh"+s],hand=[sh[0]-.18,sh[1]*1.2,0.02],r=window.SIMM.limbDirs(sh,hand,an.ua,an.fa,[1,0,0]);d["ua"+s]=r[0];d["fa"+s]=r[1];d["hd"+s]=r[1]}}
    return build(an,HC,lat,d)};
  // punto más bajo de la parte posterior de la columna (o el asiento)
  const back=sk=>{const P=sk.p,seg=Object.fromEntries(sk.seg.map(x=>[x.id,x]));const post=(p,u)=>S(p,K(N(X(lat,u)),an.back));
    return [{k:"pel",p:A(P.HC,K(d.pel,-an.back*.85)),n:"Colchoneta (isquiones)"},{k:"pel",p:A(post(P.HC,d.pel),K(d.pel,-.03)),n:"Colchoneta (sacro)"},{k:"lum",p:post(P.OM,d.lum),n:"Colchoneta (zona lumbar)"},{k:"thr",p:post(P.XI,d.thr),n:"Colchoneta (espalda media)"},{k:"thr",p:post(A(P.XI,K(d.thr,an.thr*.6)),d.thr),n:"Colchoneta (espalda alta)"}]};
  let sk=mk();
  const floorZ=o.seat||0;
  const place=()=>{const cand=back(sk).map(q=>q.p[2]);if(restL.length)cand.push(sk.p.anL[2]-.04,sk.p.knL[2]-.05);
    const mz=Math.min(...cand);HC=A(HC,[0,0,floorZ-mz]);sk=mk()};
  place();
  if(o.balance){// rodar el cuerpo sobre la columna hasta que el centro de masa quede sobre el apoyo
    const base={...d};const com=sk2=>{let m=0,x=0;sk2.seg.forEach(s=>{m+=s.m;x+=s.m*s.com[0]});return x/m};
    const f=r=>{for(const k in base)if(Array.isArray(base[k])&&k!="latSh")d[k]=N(rot(base[k],lat,r));HC=[1.0,0,.1];sk=mk();place();const b=back(sk),lo=b.reduce((m,q)=>q.p[2]<m.p[2]?q:m,b[0]);return com(sk)-lo.p[0]};
    const r=bisect(f,-60,60);f(r)}
  const known=[],unk=[],rest=[...restL];
  back(sk).forEach(q=>{if(q.p[2]<floorZ+.03)unk.push({seg:q.k,pt:q.p,dirs:padF(),name:o.seat?"Pelota (asiento)":q.n})});
  plantS.forEach(s=>{if(sk.p["an"+s][2]<an.ankH+.04)unk.push({seg:"ft"+s,pt:A(sk.p["an"+s],[0,0,-an.ankH]),dirs:padF(),name:"Pie en el suelo "+s})});
  if(am=="back")["L","R"].forEach(s=>unk.push({seg:"hd"+s,pt:sk.p["ha"+s],dirs:padF(),name:"Mano en el suelo "+s}));
  if(am=="rest")rest.push("faL","hdL","faR","hdR","uaL","uaR");
  if(!unk.length)unk.push({seg:"pel",pt:back(sk)[0].p,dirs:padF(),name:"Colchoneta"});
  const balls=o.seat?[{c:[HC[0],0,o.seat-.3],r:.3}]:[];
  return {sk,known,unk,carriage:0,springF:0,rest,balls}}
const MS=(id,n,fases,o,extra={})=>reg(Object.assign({id,n,m:"M",set:extra.var?["variante"]:[],def:{},fases,pose(an,c,t){const pv=extra.poseVar&&extra.poseVar[c.variante];return matSeat(an,c,t,pv||o)}},extra));
const ARMS_FWD={f:C(10)};

MS("rollup","Roll Up",["Acostado, brazos por encima de la cabeza","Rodar hacia arriba vértebra a vértebra","Sentado, flexión hacia adelante"],
  {trunk:t=>{const u=sm(t);return {p:lerp(88,-15,u),lf:22*Math.sin(u*Math.PI)+8*u,tf:25*Math.sin(u*Math.PI)+15*u}},arms:{f:L1(175,0)}});
MS("neckpull","Neck Pull",["Acostado, manos detrás de la cabeza","Rodar hacia arriba con las manos en la nuca","Sentado en flexión"],
  {trunk:t=>{const u=sm(t);return {p:lerp(88,-10,u),lf:22*Math.sin(u*Math.PI)+8*u,tf:25*Math.sin(u*Math.PI)+15*u}},arms:"head"});
MS("rolldown","Half Roll Back / Roll Down",["Sentado, rodillas flexionadas, brazos adelante","Rodar hacia atrás a mitad de camino","Rango final"],
  {trunk:t=>({p:L1(0,38)(t),lf:L1(5,28)(t),tf:L1(5,22)(t)}),legs:{plant:{}},arms:ARMS_FWD});
MS("arorollback","Roll Back con aro",["Sentado, aro entre las manos al frente","Rodar hacia atrás presionando el aro","Rango final"],
  {trunk:t=>({p:L1(0,38)(t),lf:L1(5,28)(t),tf:L1(5,22)(t)}),legs:{plant:{}},arms:{f:C(15),e:C(25)}},{nota:"La presión contra el aro es fuerza interna: no se suma al cálculo."});
MS("teaser","Teaser",["Acostado","Elevar tronco y piernas a la V","Equilibrio en V"],
  {trunk:t=>({p:L1(85,35)(t),lf:L1(0,10)(t),tf:L1(0,12)(t)}),legs:{a:L1(5,50),k:C(0)},arms:{f:L1(170,50)},balance:true},
  {var:[["base","Clásico",[]],["simple","Single Leg Teaser / rodillas flexionadas, rango corto (adaptada)",["lumbalgia"]]],
   poseVar:{simple:{trunk:t=>({p:L1(85,50)(t),lf:L1(0,10)(t),tf:L1(0,12)(t)}),legs:{L:{plant:{}},R:{a:L1(30,45),k:L1(60,0)}},arms:{f:L1(170,40)}}}});
MS("slteaser","Single Leg Teaser",["Acostado, un pie apoyado","Rodar hacia la V con una pierna extendida","V con una pierna"],
  {trunk:t=>({p:L1(85,40)(t),lf:L1(0,10)(t),tf:L1(0,12)(t)}),legs:{L:{a:L1(35,35),k:L1(110,110)},R:{a:L1(35,48),k:L1(0,0)}},arms:{f:L1(170,45)},balance:true});
MS("openleg","Open Leg Rocker",["Equilibrio en V con piernas abiertas","Rodar hacia atrás","Volver al equilibrio"],
  {trunk:t=>({p:40,lf:20,tf:15}),legs:{a:C(58),k:C(0),ab:C(22)},arms:{f:C(52),side:C(18)},balance:true,roll:L1(0,40)},{nota:"Rodar es dinámico: se muestra el equilibrio en cada posición."});
MS("rolling","Rolling Like a Ball",["Bolita en equilibrio","Rodar hacia atrás sobre la columna","Volver"],
  {trunk:t=>({p:45,lf:35,tf:35,hd:30}),legs:{a:C(80),k:C(150)},arms:{f:C(20),e:C(80)},balance:true},{nota:"Rodar es dinámico: se muestra el equilibrio en cada posición."});
MS("seal","Seal",["Bolita con las manos en los pies","Rodar hacia atrás","Volver"],
  {trunk:t=>({p:45,lf:35,tf:35,hd:30}),legs:{a:C(70),k:C(130),ab:C(25)},arms:{f:C(-10),e:C(10)},balance:true},{nota:"Rodar es dinámico: se muestra el equilibrio en cada posición."});
MS("spinestretch","Spine Stretch Forward",["Sentado alto, piernas separadas","Flexión articulada hacia adelante","Flexión final"],
  {trunk:t=>({p:L1(0,-15)(t),lf:L1(0,25)(t),tf:L1(0,30)(t),hd:L1(5,20)(t)}),legs:{L:{floor:true},R:{floor:true}},arms:{f:C(5)}},
  {var:[["base","Flexión articulada (clásico)",[]],["cadera","Bisagra de cadera con columna neutra (adaptada)",["hernia","osteoporosis"]],["rodillas","Rodillas flexionadas, sin tensar el nervio (adaptada)",["ciatica"]]],
   poseVar:{cadera:{trunk:t=>({p:L1(0,-25)(t),lf:0,tf:0,hd:5}),legs:{L:{floor:true},R:{floor:true}},arms:{f:C(5)}},
            rodillas:{trunk:t=>({p:L1(0,-15)(t),lf:L1(0,20)(t),tf:L1(0,25)(t),hd:L1(5,15)(t)}),legs:{plant:{fx:C(.75)}},arms:{f:C(5)}}}});
MS("saw","Saw",["Sentado alto, brazos en T","Rotar y flexionar hacia el pie contrario","Alcance final"],
  {trunk:t=>({p:L1(0,-12)(t),lf:L1(0,15)(t),tf:L1(0,25)(t)}),rot:L1(0,40),legs:{L:{floor:true},R:{floor:true}},arms:{f:C(0),side:C(90)}},
  {var:[["base","Rotación + flexión (clásico)",[]],["neutra","Rotación en neutro, sentado alto (adaptada)",["hernia"]]],
   poseVar:{neutra:{trunk:t=>({p:0,lf:0,tf:0}),rot:L1(0,40),legs:{L:{floor:true},R:{floor:true}},arms:{f:C(0),side:C(90)}}}});
MS("spinetwist","Spine Twist",["Sentado alto, brazos en T","Rotación del tronco","Rotación máxima"],{trunk:t=>({p:0,lf:0,tf:0}),rot:L1(0,45),legs:{L:{floor:true},R:{floor:true}},arms:{f:C(0),side:C(90)}});
MS("mermaidm","Mermaid (Mat)",["Sentado de lado, brazo arriba","Inclinación lateral","Inclinación máxima"],{trunk:t=>({p:0,lf:0,tf:0}),side:L1(0,30),legs:"fold",arms:{L:{f:C(90),side:C(-30)},R:{f:C(-25),side:C(80)}}});
MS("hipcircles","Hip Circles",["Sentado, apoyo en las manos detrás, piernas en V","Círculo de piernas hacia un lado","Lado opuesto"],
  {trunk:t=>({p:35,lf:5,tf:0}),legs:{a:t=>lerp(45,25,(1-Math.cos(t*Math.PI*2))/2),k:C(0),rx:t=>25*Math.sin(t*Math.PI*2)},arms:"back"});
MS("arochest","Chest Press con aro",["Sentado alto, aro frente al pecho","Presionar el aro","Soltar"],{trunk:t=>({p:0,lf:0,tf:0}),legs:"fold",arms:{f:C(-5),e:L1(80,60)}},{nota:"La presión contra el aro es fuerza interna: se muestra el sostén de los brazos."});
MS("pseated","Sentado en fitball: marcha",["Sentado alto en la pelota, pies apoyados","Elevar un pie","Pie arriba"],
  {trunk:t=>({p:0,lf:0,tf:0}),seat:.6,legs:{L:{plant:{fx:C(.62)}},R:{a:L1(-25,15),k:L1(60,95)}},arms:{f:C(-80),side:C(25)}});
})();
