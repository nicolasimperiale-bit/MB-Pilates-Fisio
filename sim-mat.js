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
