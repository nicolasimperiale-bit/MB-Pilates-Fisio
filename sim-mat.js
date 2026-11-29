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

/* =====================  MAT 3: BOCA ABAJO, CUADRUPEDIA, DE LADO Y DE PIE  ===================== */
(function(){
const {A,S,K,D,N,L,X,sag,rot,lerp,build,limbDirs}=window.SIMM;
const {DIRS,both,push,free,pad,padF,hipsOf,shOf,legTo,armTo,bisect,smooth,reg}=window.SIMH;
const deg=Math.PI/180,sm=smooth,L1=(a,b)=>t=>lerp(a,b,sm(t)),C=v=>()=>v,PR=[0,-1,0],SUP=[0,1,0];
/* Apoyo en el suelo en tres pasos:
   1) los apoyos principales (main) se bajan hasta el suelo; 2) brazos o piernas que van al suelo se ubican (ik); 3) se listan los apoyos que tocan.
   Cada apoyo: {seg, p(sk), off (grosor), base (altura de la superficie), main, always, dirs, n} */
function onFloor(an,HC0,lat,d,cts,o={}){
  let sk=build(an,HC0,lat,d);
  const mains=cts.filter(c=>c.main),lo=Math.min(...mains.map(c=>c.p(sk)[2]-(c.off||0)-(c.base||0)));
  const HC=A(HC0,[0,0,-lo]);if(o.ik)o.ik(d,HC);sk=build(an,HC,lat,d);
  const unk=[];cts.forEach(c=>{const p=c.p(sk),z=p[2]-(c.off||0)-(c.base||0);if(c.always||Math.abs(z)<.035)unk.push({seg:c.seg,pt:S(p,[0,0,c.off||0]),dirs:c.dirs||padF(),name:c.n})});
  const r={sk,known:[],unk,carriage:0,springF:0,rest:o.rest||[],balls:[]};if(o.after)o.after(r);return r}
const P=k=>sk=>sk.p[k],segCom=id=>sk=>sk.seg.find(s=>s.id==id).com;
const heel=s=>sk=>A(sk.p["an"+s],K(N(S(sk.p["to"+s],sk.p["an"+s])),-.04)),toe=s=>P("to"+s);
const feetCts=(an,main)=>["L","R"].flatMap(s=>[{seg:"ft"+s,p:heel(s),off:an.ankH,main,n:"Talón "+s},{seg:"ft"+s,p:toe(s),off:.0,main,n:"Punta de pie "+s}]);
const R=(id,n,fases,pose,extra={})=>reg(Object.assign({id,n,m:"M",set:extra.var?["variante"]:[],def:{},fases,pose},extra));
const handTo=(an,d,lat,HC,s,T,bend)=>{const sh=shOf(an,HC,lat,d)[s];armTo(an,sh,d,s,T,bend||[1,0,0])};

/* ---------- Boca abajo (cabeza hacia -x) ---------- */
function prone(an,c,t,o){const e=o.ext?o.ext(t):0,lp=o.pillow?8:0;
  const d=DIRS({pel:N(rot([-1,0,0],PR,-lp)),lum:N(rot([-1,0,0],PR,-e*.35+lp*.5)),thr:N(rot([-1,0,0],PR,-e)),head:N(rot([-1,0,0],PR,-e-8))});
  for(const s of["L","R"]){const g=(o.legs&&(o.legs[s]||o.legs))||{};const a=g.a?g.a(t):0,k=g.k?g.k(t):0;const th=N(rot([1,0,0],PR,-a));d["th"+s]=th;d["shk"+s]=N(rot(th,PR,-k));d["ft"+s]=N(A(d["shk"+s],[0,0,-.8]))}
  if(o.arms)o.arms(d,t);
  const pb=o.pillow?.06:0,cts=[{seg:"pel",p:P("HC"),off:an.back,main:true,base:pb,n:o.pillow?"Almohada bajo la pelvis":"Colchoneta (pelvis)"},{seg:"lum",p:segCom("lum"),off:an.back,main:true,base:pb,n:"Colchoneta (abdomen)"},{seg:"thr",p:segCom("thr"),off:an.back*.9,n:"Colchoneta (pecho)"}];
  ["L","R"].forEach(s=>cts.push({seg:"th"+s,p:P("kn"+s),off:an.back*.7,n:"Muslo "+s},{seg:"ft"+s,p:P("an"+s),off:an.ankH,n:"Pie "+s}));
  (o.hands||[]).forEach(s=>cts.push({seg:o.forearm?"ua"+s:"hd"+s,p:P(o.forearm?"el"+s:"ha"+s),off:.02,always:true,n:o.forearm?"Antebrazo en el suelo":"Mano en el suelo",dirs:[push([0,0,1]),free([1,0,0],50)]}));
  return onFloor(an,[1.25,0,.3],PR,d,cts,{rest:o.rest||[],ik:o.ik?(d2,HC)=>o.ik(d2,HC,t):null})}
const armsFwd=(d,f)=>{const u=sag(180-(f||0));both(d,"ua",u);both(d,"fa",u);both(d,"hd",u)};
R("swan","Swan",["Boca abajo, manos bajo los hombros","Extender la columna empujando con las manos","Extensión amplia"],
  function(an,c,t){const corto=c.variante=="corto";return prone(an,c,t,{ext:L1(0,corto?18:45),hands:["L","R"],
    ik:(d,HC)=>{for(const s of["L","R"]){const sh=shOf(an,HC,PR,d)[s];handTo(an,d,PR,HC,s,[sh[0]+.06,sh[1]*1.1,.02],[1,0,.4])}}})},
  {var:[["base","Extensión amplia (clásico)",[]],["corto","Rango corto tipo Swan Prep, solo extensión dorsal (adaptada)",["lumbalgia","hiperlordosis"]]]});
R("dart","Dart",["Boca abajo, brazos al costado","Elevar levemente el pecho llevando las escápulas atrás","Arriba"],
  function(an,c,t){if(c.variante=="cuadrupedia")return quad(an,c,t,{tExt:L1(0,15)});return prone(an,c,t,{ext:L1(0,c.variante=="almohada"?8:18),pillow:c.variante=="almohada",arms:(d)=>{const u=N([1,0,.15]);both(d,"ua",u);both(d,"fa",u);both(d,"hd",u)}})},
  {var:[["base","Boca abajo (clásico)",[]],["almohada","Almohada bajo el abdomen, solo la parte alta (adaptada)",["estenosis"]],["cuadrupedia","En cuadrupedia: extensión dorsal sin apoyar el abdomen (adaptada)",["embarazo"]]]});
R("slkick","Single Leg Kick",["Boca abajo sobre los antebrazos","Patada: llevar el talón hacia el glúteo","Cambio de pierna"],
  function(an,c,t){const alm=c.variante=="almohada";return prone(an,c,t,{ext:C(alm?0:18),pillow:alm,legs:{L:{k:t=>lerp(5,120,Math.sin(t*Math.PI))},R:{k:C(5)}},hands:["L","R"],forearm:true,rest:["faL","hdL","faR","hdR"],
    ik:(d,HC)=>{const sh=shOf(an,HC,PR,d);for(const s of["L","R"]){const h=Math.max(.05,sh[s][2]-.03),dz=Math.min(an.ua*.99,h);d["ua"+s]=N([Math.sqrt(Math.max(0,an.ua*an.ua-dz*dz))*-1,0,-dz]);d["fa"+s]=[-1,0,0];d["hd"+s]=[-1,0,0]}}})},
  {var:[["base","Pecho elevado sobre antebrazos (clásico)",[]],["almohada","Almohada bajo el abdomen, sin elevar el pecho (adaptada)",["estenosis"]]]});
R("dlkick","Double Leg Kick",["Boca abajo, manos detrás de la espalda","Patada doble y luego extensión del tronco","Extensión con brazos atrás"],
  function(an,c,t){return prone(an,c,t,{ext:t=>t<.5?0:lerp(0,30,sm((t-.5)*2)),legs:{k:t=>t<.5?lerp(0,120,sm(t*2)):lerp(120,0,sm((t-.5)*2))},arms:(d)=>{const u=N([1,0,.35]);both(d,"ua",u);both(d,"fa",u);both(d,"hd",u)}})});
R("swimming","Swimming",["Boca abajo, brazos y piernas largos elevados","Brazo y pierna opuestos arriba","Cambio de lado"],
  function(an,c,t){if(c.variante=="cuadrupedia")return quad(an,c,t,{alt:true});return prone(an,c,t,{ext:C(12),legs:{L:{a:t=>10+8*Math.sin(t*Math.PI*2)},R:{a:t=>10-8*Math.sin(t*Math.PI*2)}},
    arms:(d,t)=>{const a=8*Math.sin(t*Math.PI*2);d.uaL=sag(180-14+a);d.uaR=sag(180-14-a);d.faL=d.uaL;d.faR=d.uaR;d.hdL=d.uaL;d.hdR=d.uaR}})},
  {var:[["base","Boca abajo (clásico)",[]],["cuadrupedia","En cuadrupedia (como Bird Dog) (adaptada)",["estenosis","embarazo"]]]});
R("rocking","Rocking",["Boca abajo tomando los tobillos","Mecerse en extensión","Rango final"],
  function(an,c,t){return prone(an,c,t,{ext:L1(30,45),legs:{a:L1(10,25),k:C(120)},arms:(d)=>{const u=N([1,0,.45]);both(d,"ua",u);both(d,"fa",u);both(d,"hd",u)}})},{nota:"Mecerse es dinámico: se muestra la carga de sostener la extensión. Las manos toman los tobillos (fuerza interna)."});
R("pextension","Extensión de espalda sobre fitball",["Abdomen sobre la pelota, pies en el suelo","Extender la columna dorsal","Extensión final"],
  function(an,c,t){const corto=c.variante=="corto",e=lerp(-10,corto?5:20,sm(t)),lat=PR,top=.62;
   const d=DIRS({pel:N(rot([-1,0,0],lat,30)),lum:N(rot([-1,0,0],lat,30-(corto?0:e*.4))),thr:N(rot([-1,0,0],lat,30-e)),head:N(rot([-1,0,0],lat,30-e-10))});
   const HC=[1.25,0,top+an.back*.3];const hp=hipsOf(an,HC,lat);for(const s of["L","R"])legTo(an,hp,d,s,[1.25+.75*(an.th+an.shk),(s=="L"?-1:1)*an.wHip,an.ankH],[0,0,1],[0,0,-1]);
   armsFwd(d,-40);const sk=build(an,HC,lat,d),unk=[{seg:"pel",pt:A(sk.p.HC,[0,0,-an.back*.3]),dirs:padF(),name:"Pelota (pelvis)"},{seg:"lum",pt:A(sk.p.OM,[-.02,0,-an.back*.8]),dirs:pad(),name:"Pelota (abdomen)"}];
   ["L","R"].forEach(s=>unk.push({seg:"ft"+s,pt:A(sk.p["an"+s],[0,0,-an.ankH]),dirs:padF(),name:"Pie en el suelo "+s}));
   return {sk,known:[],unk,carriage:0,springF:0,rest:[],balls:[{c:[1.25,0,top-.3],r:.3}]}},
  {var:[["base","Extensión dorsal completa",[]],["corto","Zona lumbar sobre la curva, solo dorsal y rango corto (adaptada)",["estenosis"]]]});

/* ---------- Cuadrupedia: rodillas bajo la cadera, manos bajo los hombros ---------- */
function quad(an,c,t,o){const lat=PR,sf=o.sf?o.sf(t):0,te=o.tExt?o.tExt(t):0,hov=o.hover?o.hover(t):0;
  const Ltr=an.pel+an.lum+an.thr-an.shDrop,tilt=Math.asin(Math.max(-.5,Math.min(.6,((an.ua+an.fa)*.97+.03-(an.th+.045+hov))/Ltr)))/deg,b=N(rot([-1,0,0],lat,-tilt));
  const d=DIRS({pel:N(rot(b,lat,sf*.4)),lum:N(rot(b,lat,sf*.3)),thr:N(rot(b,lat,sf*.3-te)),head:N(rot(b,lat,sf*.4-te-10))});
  both(d,"th",[0,0,-1]);both(d,"shk",N([1,0,hov*2.5]));both(d,"ft",[0,0,-1]);
  const up=o.alt?sm(t):0;if(o.alt){d.thR=N(rot([0,0,-1],lat,-90*up));d.shkR=N(rot(d.thR,lat,90*(1-up)))}
  if(o.thread)d.latSh=N(rot(lat,d.thr,o.thread(t)));
  const cts=[];["L","R"].forEach(s=>{if(!(o.alt&&s=="R"))cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,base:hov,main:true,n:"Rodilla "+s},{seg:"ft"+s,p:P("an"+s),off:.04,n:"Empeine "+s})});
  const freeArm=o.alt?"L":o.thread?"R":null;
  ["L","R"].forEach(s=>{if(s!=freeArm)cts.push({seg:"fa"+s,p:P("wr"+s),off:.03,always:true,n:"Mano "+s})});
  return onFloor(an,[1.3,0,.6],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);
    for(const s of["L","R"]){if(s==freeArm)continue;armTo(an,sh[s],d2,s,[sh[s][0],sh[s][1],.03],[1,0,0]);d2["hd"+s]=[-1,0,0]}
    if(o.alt){const u=N(rot([0,0,-1],lat,90*up));d2.uaL=u;d2.faL=u;d2.hdL=u}
    if(o.thread){const r=o.thread(t),u=N(A([0,0,-1],K(lat,-Math.sin(r*deg)*1.2)));d2.uaR=u;d2.faR=u;d2.hdR=u}}})}
R("birddog","Bird Dog / Cuadrupedia",["Cuadrupedia, columna neutra","Extender brazo y pierna opuestos","Brazo y pierna largos"],function(an,c,t){return quad(an,c,t,{alt:true})});
R("catcow","Cat-Cow",["Cuadrupedia neutra","Flexión (gato)","Extensión (vaca)"],function(an,c,t){return quad(an,c,t,{sf:t=>25*Math.sin(t*Math.PI*2)})});
R("quadhover","Quadruped Hover",["Cuadrupedia","Despegar las rodillas del suelo","Rodillas a 3 cm"],function(an,c,t){return quad(an,c,t,c.variante=="rodillas"?{}:{hover:L1(0,.03)})},
  {var:[["base","Rodillas despegadas (clásico)",[]],["rodillas","Rodillas apoyadas, carga parcial en brazos (adaptada)",["hombro"]]]});
R("thread","Thread the Needle",["Cuadrupedia","Pasar un brazo por debajo rotando la columna dorsal","Rotación máxima"],function(an,c,t){return quad(an,c,t,{thread:L1(0,40)})});
R("shell","Rest Position / Shell Stretch",["Sentado sobre los talones","Tronco apoyado sobre los muslos","Descanso"],
  function(an,c,t){const alm=c.variante=="almohada",lat=PR,phi=(alm?45:18)*deg,K0=[1.4,0,.045];
   const th=[Math.cos(phi),0,Math.sin(phi)],HC=A(K0,K(th,an.th));const b=(alm?28:12)*deg,tr=N([-Math.cos(b),0,-Math.sin(b)]);
   const d=DIRS({pel:tr,lum:tr,thr:tr,head:N(A(tr,[0,0,-.3]))});both(d,"th",K(th,-1));both(d,"shk",[1,0,0]);both(d,"ft",[0,0,-1]);
   const cts=[];["L","R"].forEach(s=>cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,main:true,n:"Rodillas"},{seg:"ft"+s,p:P("an"+s),off:.04,always:true,n:"Empeines"},{seg:"hd"+s,p:P("ha"+s),off:.02,always:true,n:"Manos"}));
   cts.push({seg:"thr",p:segCom("thr"),off:0,always:true,n:"Pecho sobre los muslos"},{seg:"lum",p:segCom("lum"),off:0,always:true,n:alm?"Almohada bajo el abdomen":"Abdomen sobre los muslos"});
   return onFloor(an,HC,lat,d,cts,{ik:(d2,H)=>{const sh=shOf(an,H,lat,d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[sh[s][0]-.35,sh[s][1],.02],[0,0,1])},rest:["head"]})},
  {var:[["base","Clásico",[]],["almohada","Almohada: menos flexión de rodilla y de cadera (adaptada)",["rodilla","cadera"]]]});

/* ---------- Planchas boca abajo ---------- */
function plank(an,c,t,o){const lat=PR,kn=o.knees,arm=o.elbow?o.elbow(t):0,fore=o.forearm;
  const sB=o.ball||0,hB=o.hands||0;
  const Lb=(kn?an.th:an.th+an.shk+an.ft*.6)+an.pel+an.lum+an.thr-an.shDrop,Lh=fore?an.ua:(an.ua+an.fa)*(1-.35*Math.sin(arm*deg/2)**2);
  const a=Math.asin(Math.max(-.6,Math.min(.99,(Lh+hB-sB)/Lb)))+(o.ang?o.ang(t):0)*deg;const sup=N([-Math.cos(a),0,Math.sin(a)]);
  const d=DIRS({pel:sup,lum:sup,thr:sup,head:N(rot(sup,lat,-10))});const leg=K(sup,-1);both(d,"th",leg);both(d,"shk",kn?[1,0,0]:leg);both(d,"ft",kn?[0,0,-1]:N(A(leg,[0,0,-1.3])));
  if(o.lift){const r=o.lift(t);d.thR=N(rot(leg,lat,r));d.shkR=d.thR;d.ftR=N(A(d.thR,[0,0,-1]))}
  const cts=[];["L","R"].forEach(s=>{if(o.lift&&s=="R")return;if(kn)cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,main:true,n:"Rodilla "+s},{seg:"ft"+s,p:P("an"+s),off:.04,n:"Empeine "+s});
    else cts.push({seg:"ft"+s,p:P("to"+s),off:.01,base:sB,main:true,n:sB?"Pies sobre la pelota":"Punta de pie "+s})});
  if(o.ballThighs)["L","R"].forEach(s=>cts.push({seg:"th"+s,p:P("kn"+s),off:.06,base:o.ballThighs,main:true,n:"Muslos sobre la pelota"}));
  ["L","R"].forEach(s=>cts.push({seg:fore?"ua"+s:"hd"+s,p:P(fore?"el"+s:"ha"+s),off:.02,base:hB,always:true,n:hB?"Manos en la pared/barra":fore?"Antebrazo":"Mano "+s}));
  return onFloor(an,[1.2,0,.6],lat,d,cts,{rest:fore?["faL","hdL","faR","hdR"]:[],ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);
     for(const s of["L","R"]){if(fore){const dz=Math.min(an.ua*.99,Math.max(.02,sh[s][2]-.03));d2["ua"+s]=N([-Math.sqrt(Math.max(0,an.ua*an.ua-dz*dz)),0,-dz]);d2["fa"+s]=[-1,0,0];d2["hd"+s]=[-1,0,0]}
       else armTo(an,sh[s],d2,s,[sh[s][0]-.02,sh[s][1],hB+.02],[1,0,0])}},
    after:r=>{if(sB||o.ballThighs){const p=r.sk.p[sB?"toL":"knL"];r.balls=[{c:[p[0]+.03,0,(sB||o.ballThighs)-.3],r:.3}]}}})}
R("legpullfront","Leg Pull Front / Plancha",["Plancha frontal","Elevar una pierna","Pierna arriba"],
  function(an,c,t){return plank(an,c,t,c.variante=="rodillas"?{knees:true,forearm:true}:{lift:L1(0,20)})},
  {var:[["base","Plancha con elevación de pierna (clásico)",[]],["rodillas","Plancha en antebrazos con rodillas apoyadas (adaptada)",["hombro","diastasis"]]]});
R("pushup","Pilates Push Up",["Plancha con brazos extendidos","Flexionar los codos","Abajo"],
  function(an,c,t){return c.variante=="pared"?plank(an,c,t,{hands:.95,elbow:L1(0,70)}):plank(an,c,t,{elbow:L1(0,85)})},
  {var:[["base","En el suelo (clásico)",[]],["pared","Contra la pared o una barra alta (adaptada)",["hombro","diastasis"]]],nota:"En la variante contra la pared, el apoyo de las manos se toma a 95 cm de altura."});
R("pplank","Plancha con pies sobre fitball",["Plancha con los pies sobre la pelota","Mantener la columna neutra","Final"],
  function(an,c,t){if(c.variante=="corta")return plank(an,c,t,{ballThighs:.6});if(c.variante=="rodillas")return plank(an,c,t,{knees:true});return plank(an,c,t,{ball:.6})},
  {var:[["base","Pies sobre la pelota (clásico)",[]],["corta","Palanca corta: pelota bajo los muslos (adaptada)",["lumbalgia"]],["rodillas","Plancha de rodillas en el suelo, sin pelota (adaptada)",["osteoporosis"]]]});
R("prollout","Roll Out en fitball (rodillas)",["De rodillas, antebrazos sobre la pelota","Rodar la pelota hacia adelante","Rango final"],
  function(an,c,t){const lat=PR,u=sm(t),a=lerp(62,35,u)*deg,sup=N([-Math.cos(a),0,Math.sin(a)]);const d=DIRS({pel:sup,lum:sup,thr:sup,head:sup});both(d,"th",K(sup,-1));both(d,"shk",[1,0,0]);both(d,"ft",[0,0,-1]);
   const cts=[];["L","R"].forEach(s=>cts.push({seg:"shk"+s,p:P("kn"+s),off:.045,main:true,n:"Rodilla"},{seg:"ft"+s,p:P("an"+s),off:.04,always:true,n:"Empeine"},{seg:"fa"+s,p:P("wr"+s),off:0,always:true,n:"Antebrazos sobre la pelota"}));
   let ball=null;return onFloor(an,[1.4,0,.5],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);const f=lerp(75,150,u);for(const s of["L","R"]){const ua=N(rot([0,0,-1],lat,f-90));d2["ua"+s]=N(rot(K(sup,-1),lat,-f));d2["fa"+s]=N(rot(d2["ua"+s],lat,-70));d2["hd"+s]=d2["fa"+s]}},
     after:r=>{const w=r.sk.p.wrL;r.balls=[{c:[w[0]-.05,0,w[2]-.3],r:.3}]}})});
R("legpullback","Leg Pull Back",["Plancha invertida, manos detrás","Elevar una pierna estirada","Pierna arriba"],
  function(an,c,t){const lat=SUP,Lb=an.th+an.shk+an.pel+an.lum+an.thr-an.shDrop,La=an.ua+an.fa,a=Math.asin(Math.min(.99,La/Lb)),sup=N([-Math.cos(a),0,Math.sin(a)]);
   const d=DIRS({pel:sup,lum:sup,thr:sup,head:sup});both(d,"th",K(sup,-1));both(d,"shk",K(sup,-1));both(d,"ft",N(A(K(sup,-1),[0,0,.8])));d.thR=N(rot(K(sup,-1),lat,-lerp(0,40,sm(t))));d.shkR=d.thR;
   const cts=[{seg:"ftL",p:P("anL"),off:.05,main:true,n:"Talón"},{seg:"hdL",p:P("haL"),off:.02,always:true,n:"Mano"},{seg:"hdR",p:P("haR"),off:.02,always:true,n:"Mano"}];
   return onFloor(an,[1.2,0,.5],lat,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,lat,d2);for(const s of["L","R"])armTo(an,sh[s],d2,s,[sh[s][0]+.03,sh[s][1],.02],[-1,0,0])}})});

/* ---------- De lado (sobre el lado derecho: el eje izquierdo apunta arriba, el frente hacia -y) ---------- */
function sideLying(an,c,t,o){const lat=[0,0,1];const d=DIRS({});o.body&&o.body(d,t,lat);
  for(const s of["L","R"]){const g=o.legs[s]||o.legs;const hf=g.hf?g.hf(t):0,k=g.k?g.k(t):0,ab=g.ab?g.ab(t):0;
    let th=N(rot([1,0,0],lat,-hf));th=N(rot(th,N(X(th,lat)),ab));d["th"+s]=th;d["shk"+s]=N(rot(th,lat,k));d["ft"+s]=N(rot(d["shk"+s],lat,-80))}
  d.uaR=N([-1,0,.0]);d.faR=N([0,-1,.3]);d.hdR=d.faR;
  const cts=[];[-1,1].forEach(w=>cts.push({seg:"pel",p:sk=>A(sk.p.hipR,[0,w*.08,0]),off:.07,main:true,n:"Cadera de abajo"},{seg:"thr",p:sk=>A(sk.seg.find(x=>x.id=="thr").com,[0,w*.09,-an.wSh*.85]),off:.0,main:true,n:"Costado del tórax"}));
  cts.push({seg:"shkR",p:P("knR"),off:.05,n:"Pierna de abajo"},{seg:"ftR",p:P("anR"),off:.04,n:"Pie de abajo"});
  if(!o.topArm)cts.push({seg:"hdL",p:P("haL"),off:.02,always:true,n:"Mano de arriba en el suelo"});
  return onFloor(an,[1.2,0,.3],lat,d,cts,{rest:["head","uaR","faR","hdR"].concat(o.restBottom?["thR","shkR","ftR"]:[]),ik:(d2,HC)=>{if(o.topArm)o.topArm(d2,t,lat);else{const sh=shOf(an,HC,lat,d2).L;armTo(an,sh,d2,"L",[sh[0]+.05,-.32,.02],[0,0,1])}}})}
R("sidekick","Side Kick Series",["De lado, piernas largas un poco adelante","Patada adelante y atrás con la pierna de arriba","Fin"],
  function(an,c,t){return sideLying(an,c,t,{legs:{L:{hf:t=>lerp(-15,60,(1-Math.cos(t*Math.PI*2))/2),ab:C(8)},R:{hf:C(20)}},restBottom:true})});
R("clam","Clam",["De lado, rodillas flexionadas","Abrir la rodilla de arriba","Apertura máxima"],
  function(an,c,t){return sideLying(an,c,t,{legs:{L:{hf:C(45),k:C(90),ab:L1(0,30)},R:{hf:C(45),k:C(90)}},restBottom:true})});
R("arosideleg","Side Leg Press con aro",["De lado, aro entre los tobillos","Presionar el aro hacia abajo","Presión"],
  function(an,c,t){return sideLying(an,c,t,{legs:{L:{hf:C(10),ab:L1(14,8)},R:{hf:C(10)}},restBottom:true})},{nota:"La presión contra el aro es fuerza interna: se muestra el sostén de la pierna."});
R("bookopening","Book Opening",["De lado, caderas y rodillas a 90°","Abrir el brazo de arriba rotando la columna dorsal","Apertura máxima"],
  function(an,c,t){return sideLying(an,c,t,{legs:{hf:C(90),k:C(90)},restBottom:true,body:(d,t,lat)=>{d.latSh=N(rot(lat,[-1,0,0],-lerp(0,70,sm(t))))},
    topArm:(d,t)=>{const r=lerp(0,140,sm(t)),u=N(rot([0,-1,0],[-1,0,0],r));d.uaL=u;d.faL=u;d.hdL=u}})});
function sidePlankMat(an,c,t,o){const kn=o.knees,fore=o.forearm!==false;
  const Lb=(kn?an.th:an.th+an.shk)+an.pel+an.lum+an.thr-an.shDrop,La=fore?an.ua:an.ua+an.fa,lift=o.lift?o.lift(t):1;
  const a=Math.asin(Math.min(.99,La*lift/Lb)),sup=N([-Math.cos(a),0,Math.sin(a)]),latv=N(X(sup,[0,1,0]));
  const d=DIRS({pel:sup,lum:sup,thr:sup,head:sup});const leg=K(sup,-1);both(d,"th",leg);both(d,"shk",leg);if(kn){const sh=N(X(latv,leg));both(d,"shk",N(rot(leg,latv,90)))}both(d,"ft",[0,-1,0]);
  d.uaL=latv;d.faL=latv;d.hdL=latv;
  const cts=[{seg:kn?"shkR":"ftR",p:P(kn?"knR":"anR"),off:.04,main:true,n:kn?"Rodilla de abajo":"Pie de abajo"},{seg:fore?"faR":"hdR",p:P(fore?"elR":"haR"),off:.02,always:true,n:fore?"Antebrazo de abajo":"Mano de abajo"}];
  if(kn)cts.push({seg:"ftR",p:P("anR"),off:.04,n:"Pie de abajo"});
  return onFloor(an,[1.2,0,.5],latv,d,cts,{rest:fore?["faR","hdR"]:[],ik:(d2,HC)=>{const sh=shOf(an,HC,latv,d2).R;if(fore){const dz=Math.min(an.ua*.99,Math.max(.02,sh[2]-.03));d2.uaR=N([-Math.sqrt(Math.max(0,an.ua*an.ua-dz*dz))*.2,0,-dz]);d2.faR=[-1,0,0];d2.hdR=[-1,0,0]}else armTo(an,sh,d2,"R",[sh[0],sh[1],.02],[1,0,0])}})}
R("sideplankknee","Side Plank de rodillas",["De lado sobre antebrazo y rodillas","Elevar la cadera","Cadera alineada"],
  function(an,c,t){return sidePlankMat(an,c,t,{knees:true,lift:L1(.55,1)})},{var:[["base","Clásico",[]],["antebrazo","Apoyo en antebrazo, menos tiempo y sin dolor (adaptada)",["hombro"]]],nota:"La variante adaptada para hombro cambia sobre todo el tiempo de sostén: la postura simulada es la misma."});
R("sidebend","Side Bend / Plancha lateral",["Apoyo en la mano, cadera baja","Elevar a plancha lateral","Plancha lateral"],function(an,c,t){return sidePlankMat(an,c,t,{forearm:false,lift:L1(.75,1)})});
R("sidekneel","Side Kick Kneeling",["De rodillas de lado, una mano en el suelo","Patada de la pierna de arriba","Fin"],
  function(an,c,t){const sup=N([-.35,0,1]),latv=N(X(sup,[0,1,0])),kick=lerp(-20,50,(1-Math.cos(t*Math.PI*2))/2);const d=DIRS({pel:sup,lum:sup,thr:sup,head:sup});
   d.thR=[0,0,-1];d.shkR=[0,1,0];d.ftR=[0,0,-1];d.thL=N(A(rot(K(sup,-1),[0,1,0],-50),[0,-Math.sin(kick*deg)*.6,0]));d.shkL=d.thL;d.ftL=[0,-1,0];d.uaL=N([0,0,1]);d.faL=N([-1,0,.3]);d.hdL=d.faL;
   const cts=[{seg:"shkR",p:P("knR"),off:.045,main:true,n:"Rodilla de abajo"},{seg:"ftR",p:P("anR"),off:.04,always:true,n:"Pie de abajo"},{seg:"hdR",p:P("haR"),off:.02,always:true,n:"Mano de abajo"}];
   return onFloor(an,[1.2,0,.6],latv,d,cts,{ik:(d2,HC)=>{const sh=shOf(an,HC,latv,d2).R;armTo(an,sh,d2,"R",[sh[0]-.05,sh[1],.02],[1,0,0])}})});

/* ---------- De pie (mirando a +x) ---------- */
function stand(an,c,t,o){const lat=SUP;const d=DIRS({});o.body(d,t,lat);const kn=o.knee?o.knee(t):0,pf=o.pf?o.pf(t):0;
  const HC0=[1.2,0,1];const hp=hipsOf(an,HC0,lat);
  for(const s of["L","R"]){const ch=(an.th+an.shk)*Math.cos(kn*deg/2)*.999;const fa=Math.asin(Math.min(.9,an.ankH/an.ft))/deg+pf;legTo(an,hp,d,s,A(hp[s],[o.back||0,0,-ch]),[1,0,0],N([Math.cos(fa*deg),0,-Math.sin(fa*deg)]))}
  const cts=pf>5?["L","R"].map(s=>({seg:"ft"+s,p:toe(s),off:0,main:true,n:"Punta de pie "+s})):feetCts(an,true);
  if(o.wall)cts.push({seg:"thr",p:sk=>A(sk.seg.find(x=>x.id=="thr").com,[-an.back,0,0]),off:0,always:true,dirs:[push([1,0,0]),free([0,0,1],20)],n:"Pelota contra la pared"});
  return onFloor(an,HC0,lat,d,cts,{after:r=>{if(o.wall){const q=r.sk.seg.find(x=>x.id=="thr").com;r.balls=[{c:[q[0]-an.back-.1,0,q[2]],r:.1}]}}})}
const upr=(d,lat,tilt,fl)=>{const p=sag(90-tilt);d.pel=p;d.lum=N(rot(p,lat,fl*.4));d.thr=N(rot(p,lat,fl));d.head=N(rot(d.thr,lat,fl>30?20:0))};
const hang=d=>{both(d,"ua",[0,0,-1]);both(d,"fa",[0,0,-1]);both(d,"hd",[0,0,-1])};
R("chestexp","Chest Expansion / Retracción escapular",["De pie, brazos adelante","Llevar los brazos atrás abriendo el pecho","Brazos atrás"],
  function(an,c,t){return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,0,0);const u=N(rot([0,0,-1],[0,1,0],lerp(40,-25,sm(t))));both(d,"ua",u);both(d,"fa",u);both(d,"hd",u)}})},{nota:"Sin banda: se muestra el peso de los brazos. Con banda, la carga en hombros y escápulas aumenta."});
R("standroll","Standing Roll Down",["De pie","Rodar la columna hacia abajo","Abajo, brazos colgando"],function(an,c,t){const u=sm(t);return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,lerp(0,45,u),lerp(0,70,u));hang(d)},back:.1*u})});
R("heelraise","Heel Raises",["De pie","Subir los talones","Arriba"],function(an,c,t){const u=sm(t);return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,0,0);hang(d)},pf:L1(0,30),back:-an.ft*.55*u})});
R("squat","Pilates Squat / Sentadilla",["De pie","Flexionar rodillas y caderas","Abajo"],function(an,c,t){const u=sm(t);return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,lerp(0,35,u),0);both(d,"ua",[1,0,0]);both(d,"fa",[1,0,0]);both(d,"hd",[1,0,0])},knee:L1(0,90),back:.16*u})});
R("pwallsquat","Sentadilla en pared con fitball",["De pie, pelota entre la espalda y la pared","Flexionar rodillas","Abajo"],function(an,c,t){const u=sm(t);return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,0,0);hang(d)},knee:L1(0,85),back:.22*u,wall:true})});
R("hiphinge","Hip Hinge / Bisagra de cadera",["De pie","Inclinar el tronco desde la cadera en neutro","Bisagra"],
  function(an,c,t){const u=sm(t),rod=c.variante=="rodillas";return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,lerp(0,rod?40:60,u),0);hang(d)},knee:C(rod?30:10),back:.16*u})},
  {var:[["base","Clásico",[]],["rodillas","Rodillas flexionadas y rango corto (adaptada)",["ciatica"]]]});
R("arooverhead","Overhead Press con aro",["De pie, aro por encima de la cabeza","Presionar el aro con las costillas cerradas","Presión"],
  function(an,c,t){const pecho=c.variante=="pecho";return stand(an,c,t,{body:(d,t,lat)=>{upr(d,lat,0,0);if(pecho){both(d,"ua",N([.6,0,-.8]));both(d,"fa",N([.3,0,.95]));both(d,"hd",d.faL)}else{both(d,"ua",N([.15,0,1]));both(d,"fa",N([.1,0,1]));both(d,"hd",d.faL)}}})},
  {var:[["base","Por encima de la cabeza (clásico)",[]],["pecho","Aro frente al pecho, por debajo del hombro (adaptada)",["hombro"]]],nota:"La presión contra el aro es fuerza interna: se muestra el sostén de los brazos."});
})();
