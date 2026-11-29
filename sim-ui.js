/* MB Pilates Fisio — Simulador: interfaz y vista 3D */
(function(){
const M=window.SIMM,E=window.SIME,APP=window.MBP,T3=window.THREE;
const {A,S,K,N,L,G}=M;
const $=id=>document.getElementById(id),esc=APP.esc;
const KEY="mbp-simulador-v1";
const MACH={elina:"Elina Pilates",bon:"Bon Pilates"};
const MAP_EX={footwork:"footwork",rbridge:"rbridge",rhundred:"rhundred",rowing:"rowing",elephant:"elephant",kneestretch:"kneestretch",longstretch:"longstretch",mermaidr:"mermaidr",shortboxround:"shortboxround",sidesplits:"sidesplits",sls:"sls",swanprep:"swanprep",legsprings:"legsprings"};
const MAXC={rojo:2,azul:1,verde:1,amarillo:1};
// ---------- estado ----------
let st={peso:62,altura:165,sexo:"F",pats:[],ex:"footwork",maq:"elina",barra:"media",apoyacabezas:"medio",tope:2,correas:"media",cajon:"baja",piernas:"alta",tres:"liviano",anclaje:"alta",chres:"2l",count:null,vel:1};
let kg={elina:{...E.DEF_SPRINGS},bon:{...E.DEF_SPRINGS},torre:{...E.DEF_TOWER},chair:{...window.SIMC.DEF_CHAIR},editado:false};
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.kg)kg={...kg,...o.kg}}catch(_){}
const saveKg=()=>{try{localStorage.setItem(KEY,JSON.stringify({kg}))}catch(_){}};
const exOf=()=>E.EXS.find(e=>e.id==st.ex);
let frames=[],u=0,playing=true,last=0;

// ---------- interfaz ----------
const sel=(id,opts,val)=>`<select id="${id}">${opts.map(([v,t])=>`<option value="${v}"${String(v)==String(val)?" selected":""}>${esc(t)}</option>`).join("")}</select>`;
function shell(){
  const P=APP.P,al=APP.alumnos();
  $("simroot").innerHTML=`
  <div class="simgrid">
   <div class="simside">
    <div class="form"><h3>1. Alumno</h3>
     ${al.length?`<label>Cargar desde un alumno${sel("s_al",[["","—"],...al.map(a=>[a.id,a.nombre])],"")}</label>`:""}
     <div class="simrow"><label>Peso (kg)<input id="s_peso" type="number" min="30" max="200" value="${st.peso}"></label>
     <label>Altura (cm)<input id="s_alt" type="number" min="120" max="210" value="${st.altura}"></label>
     <label>Sexo${sel("s_sexo",[["F","Femenino"],["M","Masculino"]],st.sexo)}</label></div>
     <label>Patologías <span class="count">(activan los avisos)</span></label>
     <div class="pick" id="s_pats">${P.map(p=>`<button type="button" data-sp="${p.id}" aria-pressed="${st.pats.includes(p.id)}">${esc(p.n.split(/[\/:]/)[0].trim())}</button>`).join("")}</div>
    </div>
    <div class="form"><h3>2. Ejercicio</h3>
     <label>Ejercicio<select id="s_ex">${[["R","Reformer"],["T","Torre"],["C","Chair"],["M","Mat"]].map(([m,t])=>`<optgroup label="${t}">${E.EXS.filter(e=>e.m==m).map(e=>`<option value="${e.id}"${e.id==st.ex?" selected":""}>${esc(e.n)}</option>`).join("")}</optgroup>`).join("")}</select></label>
     <div id="s_cfg"></div>
    </div>
    <details class="form evbox" id="s_kgbox"><summary>Tensiones de los resortes (kg)</summary><div id="s_kg"></div></details>
   </div>
   <div class="simmain">
    <div class="simview"><div class="s3dw"><div id="s_canvas" class="s3d"></div><div class="stip" id="s_tip" hidden></div>
     <div class="seg slay" id="s_capa"><button data-c="skin" aria-pressed="true">Piel</button><button data-c="musc" aria-pressed="false">Músculos</button><button data-c="bone" aria-pressed="false">Esqueleto</button><button data-c="both" aria-pressed="false">Músculos + esqueleto</button></div></div>
     <div class="simctl"><button class="btn" id="s_play">Pausa</button>
      <input id="s_t" type="range" min="0" max="200" value="0" aria-label="Fase del ejercicio">
      ${sel("s_vel",[["0.5","Lenta"],["1","Normal"],["1.6","Rápida"]],st.vel)}
      <span class="seg" id="s_vw"><button data-v="lat" aria-pressed="true">Lateral</button><button data-v="tres" aria-pressed="false">3/4</button><button data-v="front" aria-pressed="false">Frente</button><button data-v="top" aria-pressed="false">Arriba</button></span></div>
     <p class="simphase" id="s_phase"></p>
     <p class="hint" style="margin:0;padding:0 12px 10px">En «Músculos» los colores muestran el esfuerzo estimado (gris rosado = casi sin trabajo, verde → amarillo → rojo = más esfuerzo). Tocá un músculo para ver su nombre y su %.</p>
    </div>
    <div class="simres" id="s_res"></div>
    <p class="hint simdisc"><b>Estimación orientativa.</b> Modelo cuasi-estático 3D con segmentos corporales de de Leva (1996), resortes con tensión lineal y reparto de apoyos por mínimo esfuerzo muscular. No está validado con mediciones y no reemplaza la valoración clínica. El esfuerzo muscular se calcula contra valores de referencia aproximados de fuerza máxima en adultos sanos.</p>
   </div>
  </div>`;
  bind();cfgUI();kgUI();rebuild()}

function cfgUI(){const ex=exOf(),set=new Set(ex.set);if(!st.count||st._ex!=ex.id){st.count={rojo:0,azul:0,verde:0,amarillo:0,...ex.def};st._ex=ex.id}
  let h="";
  if(ex.m=="R"){h+=`<label>Máquina${sel("s_maq",Object.entries(MACH),st.maq)}</label>`;
    if(set.has("resortes"))h+=`<label>Resortes enganchados</label><div class="simsprings">${E.SPRING_COLORS.map(([c,n,col])=>`<label class="spr"><span class="sw" style="background:${col}"></span>${n}${sel("s_c_"+c,[...Array(MAXC[c]+1).keys()].map(i=>[i,String(i)]),st.count[c]||0)}</label>`).join("")}</div>`;
    if(set.has("barra"))h+=`<label>Barra de pies${sel("s_barra",[["baja","Baja"],["media","Media"],["alta","Alta"]],st.barra)}</label>`;
    if(set.has("apoyacabezas"))h+=`<label>Apoyacabezas${sel("s_head",[["plano","Plano"],["medio","Medio"],["alto","Alto"]],st.apoyacabezas)}</label>`;
    if(set.has("tope"))h+=`<label>Tope del carro (engranaje)${sel("s_tope",[[1,"1 (menos precarga)"],[2,"2"],[3,"3"],[4,"4 (más precarga)"]],st.tope)}</label>`;
    if(set.has("correas"))h+=`<label>Largo de correas${sel("s_corr",[["corta","Cortas"],["media","Medias"],["larga","Largas"]],st.correas)}</label>`;
    if(set.has("cajon"))h+=`<label>Altura del cajón${sel("s_caj",[["baja","Baja"],["alta","Alta"]],st.cajon)}</label>`;
    if(set.has("piernas"))h+=`<label>Piernas${sel("s_pier",[["mesa","En mesa"],["alta","Extendidas altas"],["baja","Extendidas bajas"]],st.piernas)}</label>`;
    if(set.has("pelota"))h+=`<label class="chk"><input type="checkbox" id="s_pel"${st.pelota?" checked":""}> Pelota entre rodillas</label>`}
  if(ex.m=="T")h+=`<label>Resorte de piernas${sel("s_tres",[["liviano","Liviano"],["pesado","Pesado"]],st.tres)}</label><label>Altura de enganche${sel("s_anc",[["alta","Alta"],["baja","Baja"]],st.anclaje)}</label>`;
  if(ex.m=="C")h+=`<label>Resortes del pedal${sel("s_chres",[["1l","1 liviano"],["2l","2 livianos"],["lp","1 liviano + 1 pesado"],["2p","2 pesados"]],st.chres)}</label>`;
  if(set.has("variante")&&ex.var)h+=`<label>Variante${sel("s_var",ex.var.map(v=>[v[0],v[1]+((v[2]||[]).length?" — "+v[2].map(pid=>{const p=APP.P.find(q=>q.id==pid);return p?p.n.split(/[\/:]/)[0].trim():pid}).join(", "):"")]),st.variante||ex.var[0][0])}</label>`;
  if(ex.m=="M")h+=`<p class="hint">Ejercicio de Mat: solo peso corporal.</p>`;
  h+=`<p class="hint">${esc(ex.fases.join(" → "))}</p>`;
  $("s_cfg").innerHTML=h;
  const on=(id,k,num)=>{const e=$(id);if(e)e.onchange=()=>{st[k]=num?+e.value:e.value;rebuild()}};
  on("s_maq","maq");on("s_var","variante");on("s_barra","barra");on("s_head","apoyacabezas");on("s_tope","tope",1);on("s_corr","correas");on("s_caj","cajon");on("s_pier","piernas");on("s_tres","tres");on("s_anc","anclaje");on("s_chres","chres");
  E.SPRING_COLORS.forEach(([c])=>{const e=$("s_c_"+c);if(e)e.onchange=()=>{st.count[c]=+e.value;rebuild()}});
  const pe=$("s_pel");if(pe)pe.onchange=()=>{st.pelota=pe.checked;rebuild()}}

function kgUI(){const row=(m,c,n,col,v)=>`<tr><td><span class="sw" style="background:${col}"></span>${n}</td><td><input type="number" step="0.5" min="0" max="80" data-kg="${m}.${c}.0" value="${v[0]}"></td><td><input type="number" step="0.5" min="0" max="120" data-kg="${m}.${c}.1" value="${v[1]}"></td></tr>`;
  $("s_kg").innerHTML=`<p class="hint">${kg.editado?"Valores editados por vos.":"<b>Valores genéricos</b>: reemplazalos por los del manual de tu máquina."} «En reposo» = carro en el tope; «Estirado» = recorrido completo del carro (${E.RF.travel*100} cm).</p>
  ${Object.entries(MACH).map(([m,n])=>`<h4>${n}</h4><table class="kgt"><tr><th>Resorte</th><th>En reposo</th><th>Estirado</th></tr>${E.SPRING_COLORS.map(([c,nn,col])=>row(m,c,nn,col,kg[m][c])).join("")}</table>`).join("")}
  <h4>Torre (resortes de piernas)</h4><table class="kgt"><tr><th>Resorte</th><th>En reposo</th><th>Estirado</th></tr>${row("torre","liviano","Liviano","#999",kg.torre.liviano)}${row("torre","pesado","Pesado","#555",kg.torre.pesado)}</table>
  <h4>Chair (resortes del pedal, cada uno)</h4><p class="hint">«En reposo» = pedal arriba; «Estirado» = pedal abajo.</p><table class="kgt"><tr><th>Resorte</th><th>En reposo</th><th>Estirado</th></tr>${row("chair","liviano","Liviano","#999",kg.chair.liviano)}${row("chair","pesado","Pesado","#555",kg.chair.pesado)}</table>
  <button class="btn" type="button" id="s_kgreset">Volver a los genéricos</button>`;
  $("s_kg").oninput=e=>{const k=e.target.dataset.kg;if(!k)return;const [m,c,i]=k.split(".");const v=parseFloat(e.target.value);if(isNaN(v))return;kg[m][c]=[...kg[m][c]];kg[m][c][+i]=v;kg.editado=true;saveKg();rebuild()};
  $("s_kgreset").onclick=()=>{kg={elina:{...E.DEF_SPRINGS},bon:{...E.DEF_SPRINGS},torre:{...E.DEF_TOWER},chair:{...window.SIMC.DEF_CHAIR},editado:false};saveKg();kgUI();rebuild()}}

function bind(){
  const al=$("s_al");if(al)al.onchange=()=>{const a=APP.alumnos().find(x=>x.id==al.value);if(a){st.pats=[...(a.pats||[])];$("s_pats").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",st.pats.includes(b.dataset.sp)));rebuild()}};
  $("s_peso").oninput=e=>{const v=+e.target.value;if(v>=30&&v<=200){st.peso=v;rebuild()}};
  $("s_alt").oninput=e=>{const v=+e.target.value;if(v>=120&&v<=210){st.altura=v;rebuild()}};
  $("s_sexo").onchange=e=>{st.sexo=e.target.value;rebuild()};
  $("s_pats").onclick=e=>{const b=e.target.closest("[data-sp]");if(!b)return;const id=b.dataset.sp;st.pats=st.pats.includes(id)?st.pats.filter(x=>x!=id):[...st.pats,id];b.setAttribute("aria-pressed",st.pats.includes(id));showFrame()};
  $("s_ex").onchange=e=>{st.ex=e.target.value;st.variante="";cfgUI();rebuild()};
  $("s_play").onclick=()=>{playing=!playing;$("s_play").textContent=playing?"Pausa":"Reproducir"};
  $("s_t").oninput=e=>{u=+e.target.value/100;playing=false;$("s_play").textContent="Reproducir";showFrame()};
  $("s_vel").onchange=e=>{st.vel=+e.target.value};
  $("s_capa").onclick=e=>{const b=e.target.closest("button");if(!b)return;$("s_capa").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x==b));scene3d.capa(b.dataset.c)};
  $("s_vw").onclick=e=>{const b=e.target.closest("button");if(!b)return;$("s_vw").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x==b));view(b.dataset.v)}}

// ---------- cálculo ----------
function cfgObj(){const ex=exOf(),variante=st.variante||(ex.var?ex.var[0][0]:""),vo=(ex.var||[]).find(v=>v[0]==variante);return {variante,count:ex.m=="R"?((vo&&vo[3]&&vo[3].count)||st.count):{},kg:kg[st.maq],barra:st.barra,apoyacabezas:st.apoyacabezas,tope:st.tope,correas:st.correas,cajon:st.cajon,piernas:st.piernas,tres:st.tres,anclaje:st.anclaje,tkg:kg.torre,chres:st.chres,ckg:kg.chair}}
function compute(t,an,ex,c){const r=ex.pose(an,c,t);const by=Object.fromEntries(r.sk.seg.map(s=>[s.id,s]));
  const known=[...r.known];(r.rest||[]).forEach(id=>known.push({seg:id,pt:by[id].com,F:[0,0,by[id].m*G],rest:1}));
  const eq=M.minEffort(r.sk,known,r.unk,an);const a=M.analyze(r.sk,[...known,...eq.forces],an);
  return {t,r,eq,a}}
function rebuild(){const ex=exOf(),an=M.anthro(st.altura,st.peso,st.sexo),c=cfgObj();frames=[];
  try{for(let i=0;i<=40;i++)frames.push(compute(i/40,an,ex,c))}catch(err){console.error(err);$("s_res").innerHTML='<p class="empty">No se pudo calcular esta combinación.</p>';return}
  st.an=an;scene3d.machine(ex,c,frames[0]);showFrame()}

// ---------- avisos por patología ----------
const sup=f=>{const sk=f.r.sk,pel=N(S(sk.p.OM,sk.p.HC)),lat=N(S(sk.p.hipL,sk.p.hipR)),ant=M.X(lat,pel);return Math.abs(pel[2])<.3?(ant[2]>.7?"supino":ant[2]<-.7?"prono":""):""};
const grpE=(f,keys)=>Math.max(0,...f.a.groups.filter(g=>keys.includes(g.g)).map(g=>Math.max(g.L,g.R,g.C)));
const RULES={
 lumbalgia:f=>{const s=f.a.spine;return s.bw>1.5?`Compresión lumbar estimada alta (${s.bw.toFixed(1)}× peso corporal).`:grpE(f,["lext","abd"])>50?"Exigencia alta de la musculatura del tronco.":""},
 hernia:f=>{const s=f.a.spine,fl=s.lf+s.tf;return (fl>15||s.lf>10)?`Flexión de columna de ${fl.toFixed(0)}° (lumbar ${s.lf.toFixed(0)}°, dorsal ${s.tf.toFixed(0)}°) con compresión lumbar estimada de ${s.comp.toFixed(0)} N.`:s.bw>1.5?`Compresión lumbar alta (${s.bw.toFixed(1)}× peso).`:""},
 estenosis:f=>f.a.spine.lf<-8?`Extensión lumbar de ${(-f.a.spine.lf).toFixed(0)}°: suele empeorar los síntomas.`:"",
 ciatica:f=>{const g=f.a.angles;const bad=["L","R"].find(s=>g["hip"+s]>70&&g["knee"+s]<20);return bad?`Cadera flexionada ${g["hip"+bad].toFixed(0)}° con rodilla extendida: tensión neural de la cadena posterior.`:""},
 osteoporosis:f=>{const s=f.a.spine,fl=s.lf+s.tf;return (Math.abs(s.rot||0)>15&&fl>8)?`Rotación de ${Math.abs(s.rot).toFixed(0)}° combinada con flexión de ${fl.toFixed(0)}°.`:fl>15?`Flexión de columna de ${fl.toFixed(0)}° (lumbar ${s.lf.toFixed(0)}°, dorsal ${s.tf.toFixed(0)}°).`:s.bw>1.2?`Compresión lumbar estimada de ${s.bw.toFixed(1)}× el peso corporal.`:""},
 cervicalgia:f=>grpE(f,["nflex","next"])>15?`El cuello sostiene la cabeza (${grpE(f,["nflex","next"]).toFixed(0)}% de su fuerza estimada).`:"",
 hombro:f=>{const g=f.a.angles,e=grpE(f,["shflex","shext","shabd","shadd"]);return (Math.max(g.shL,g.shR)>90&&e>15)?`Brazo por encima de 90° con carga (${e.toFixed(0)}% del hombro).`:e>40?`Carga alta en el hombro (${e.toFixed(0)}%).`:""},
 rodilla:f=>{const g=f.a.angles,q=grpE(f,["quad"]);return (Math.max(g.kneeL,g.kneeR)>60&&q>15)?`Flexión de rodilla de ${Math.max(g.kneeL,g.kneeR).toFixed(0)}° con cuádriceps al ${q.toFixed(0)}%.`:""},
 cadera:f=>{const g=f.a.angles,h=Math.max(g.hipL,g.hipR);return h>90?`Flexión de cadera de ${h.toFixed(0)}° (revisar pautas si hay prótesis por vía posterior).`:""},
 embarazo:f=>{const p=sup(f);return p=="supino"?"Boca arriba: limitar el tiempo desde el 2.º trimestre.":p=="prono"?"Boca abajo: no apto en el embarazo.":grpE(f,["abd","abds"])>30?"Exigencia abdominal alta.":""},
 diastasis:f=>{const e=grpE(f,["abd","abds"]);return e>30?`Exigencia abdominal del ${e.toFixed(0)}%: controlar la línea alba.`:""},
 suelo:f=>{const e=grpE(f,["abd","abds"]);return e>40?`Exigencia abdominal del ${e.toFixed(0)}%: posible pico de presión intraabdominal.`:""},
 hiperlordosis:f=>f.a.spine.lf<-10?`Extensión lumbar de ${(-f.a.spine.lf).toFixed(0)}°.`:"",
 hipercifosis:f=>f.a.spine.tf>15?`Flexión dorsal de ${f.a.spine.tf.toFixed(0)}°.`:"",
 escoliosis:f=>Math.abs(f.a.spine.rot||0)>15?`Rotación del tronco de ${Math.abs(f.a.spine.rot).toFixed(0)}°: revisar hacia qué lado según la curva.`:Math.abs(f.a.spine.ll)>10?`Inclinación lateral lumbar de ${Math.abs(f.a.spine.ll).toFixed(0)}°: revisar hacia qué lado según la curva.`:grpE(f,["latf"])>20?"Trabajo asimétrico del tronco.":"",
 tobillo:f=>grpE(f,["pf","df"])>40?`Carga alta en el tobillo (${grpE(f,["pf","df"]).toFixed(0)}%).`:""};

// ---------- mostrar resultados ----------
const lvl=p=>p<30?"ok":p<60?"co":"no";
const bar=(p)=>`<span class="sbar"><i class="${lvl(p)}" style="width:${Math.min(100,p).toFixed(0)}%"></i></span>`;
function showFrame(){if(!frames.length)return;const tt=u<1?u:2-u,i=Math.round(tt*40),f=frames[i],ex=exOf(),a=f.a;
  $("s_t").value=Math.round(u*100);
  const ph=tt<.15?0:tt>.85?2:1;$("s_phase").innerHTML=`<b>${u<1?"Ida":"Vuelta"} · ${Math.round(tt*100)}%</b> — ${esc(ex.fases[ph])}${f.r.carriage?` · carro a ${(f.r.carriage*100).toFixed(0)} cm del tope`:""}`;
  scene3d.frame(f);
  // articulaciones
  const rows={};a.joints.forEach(j=>{(rows[j.k]=rows[j.k]||{n:j.n,v:[]}).v.push(j)});
  const tot=a.joints.reduce((s,j)=>s+j.Nm,0)||1;
  const pl=j=>{const v=[Math.abs(j.sag),Math.abs(j.fro),Math.abs(j.tra)],m=v.indexOf(Math.max(...v));return ["sagital","frontal","rotación"][m]};
  const jt=Object.values(rows).map(r=>{const nm=r.v.reduce((s,j)=>s+j.Nm,0),pct=nm/tot*100;
    const val=r.v.length>1?`${r.v[0].Nm.toFixed(0)} / ${r.v[1].Nm.toFixed(0)}`:r.v[0].Nm.toFixed(0);
    return {n:r.n,val,pct,pl:pl(r.v.reduce((m,j)=>j.Nm>m.Nm?j:m,r.v[0])),two:r.v.length>1}}).sort((x,y)=>y.pct-x.pct);
  const grp=a.groups.map(g=>({n:g.n,v:Math.max(g.L,g.R,g.C),side:g.C?"":(g.L&&g.R?(Math.abs(g.L-g.R)>5?`izq ${g.L.toFixed(0)}% · der ${g.R.toFixed(0)}%`:"ambos lados"):g.L?"izquierda":"derecha")})).filter(g=>g.v>=2).sort((x,y)=>y.v-x.v);
  const sp=a.spine,pos=(v,lat)=>Math.abs(v)<8?"neutra":v>0?`flexión ${v.toFixed(0)}°`:`extensión ${(-v).toFixed(0)}°`;
  const latS=Math.abs(sp.ll)>4?` · inclinación lateral ${Math.abs(sp.ll).toFixed(0)}° hacia la ${sp.ll>0?"izquierda":"derecha"}`:"";
  const BW=st.an.M*G;
  const ext=[...f.r.known.filter(k=>!k.rest&&k.name),...f.eq.forces.filter(x=>L(x.F)>2)].map(x=>{const n=L(x.F);return `<li>${esc(x.name||"Apoyo")}: <b>${n.toFixed(0)} N</b> <span class="count">(${(n/G).toFixed(1)} kg · ${(n/BW*100).toFixed(0)}% del peso)</span></li>`}).join("");
  // avisos
  const pats=st.pats.map(id=>APP.P.find(p=>p.id==id)).filter(Boolean);
  const c0=cfgObj(),gid=ex.gid?ex.gid(c0):(MAP_EX[ex.id]||ex.id),vcur=(ex.var||[]).find(v=>v[0]==c0.variante),adFor=vcur?(vcur[2]||[]):[];let alertN=0;
  const baseGid=ex.gid&&ex.var?ex.gid({variante:ex.var[0][0]}):gid;
  const rkOf=(p,id)=>p.no.includes(id)?"no":p.ad.includes(id)?"ad":p.ok.includes(id)?"ok":p.co.includes(id)?"co":"";
  const warn=pats.map(p=>{const fn=RULES[p.id]||(()=>"");const now=fn(f);let peak=null;frames.forEach(fr=>{if(!peak&&fn(fr))peak=fr});
    const rk=rkOf(p,gid),rkB=rkOf(p,baseGid),isAd=adFor.includes(p.id);
    const pr=APP.basis?APP.basis(p.id,baseGid,"no"):null;           // principio con fuente que desaconseja este tipo de movimiento
    const prH=pr?`<div class="wpr">Principio: ${esc(pr.t)} <span class="count">${APP.srcL(pr)}</span></div>`:"";
    let head="",body="";
    if(rkB=="ad"&&isAd)head=`<div class="wbox okb"><b>✓ Estás simulando la versión ADAPTADA para ${esc(p.n)}</b><div>${esc(p.adt[baseGid])}</div></div>`;
    else if(rk=="no"){head=`<div class="wbox no"><b>⚠ La guía indica EVITAR este ejercicio en ${esc(p.n)}.</b>${prH}</div>`;alertN++}
    else if(rkB=="ad"){const av=(ex.var||[]).find(v=>(v[2]||[]).includes(p.id));
      head=`<div class="wbox ad"><b>La guía indica ADAPTARLO en ${esc(p.n)}. Ahora estás viendo la versión SIN adaptar.</b><div>Adaptación: ${esc(p.adt[baseGid])}</div>${prH}${av?`<button class="btn" type="button" data-adapt="${av[0]}">Simular la versión adaptada: ${esc(av[1].replace(/ \(adaptada\)/,""))}</button>`:'<div class="count">Esta adaptación no cambia la postura simulada (por ejemplo, una almohadilla o el tiempo de exposición): aplicala en la práctica.</div>'}</div>`;alertN++}
    else if(pr&&!adFor.length){head=`<div class="wbox ad"><b>Este movimiento choca con un principio para ${esc(p.n)}.</b>${prH}</div>`;alertN++}
    const lbl={ok:"Principal en la guía",co:"Complementario en la guía",ad:"Adaptable en la guía",no:"Evitar en la guía","":"Sin clasificar en la guía"}[rk];
    if(now){body=`<span class="wnow">⚠ Cálculo en esta fase: ${esc(now)}</span>`;alertN++}
    else if(peak)body=`<span class="count">Cálculo: en esta fase no supera los umbrales; cerca del ${Math.round(peak.t*100)}% del recorrido: ${esc(fn(peak))}</span>`;
    else body=`<span class="count">Cálculo: ${isAd?"con la versión adaptada ":""}no supera los umbrales de alerta en ningún momento con estos ajustes${!isAd&&(rk=="no"||rk=="ad")?", pero la indicación de la guía se mantiene":""}.</span>`;
    return `<li><b>${esc(p.n)}</b> <span class="rk ${rk}">${lbl}</span>${head}${body}</li>`}).join("");
  if(adFor.length)$("s_phase").innerHTML+=` <span class="wad">✓ Versión adaptada para: ${esc(adFor.map(pid=>{const p=APP.P.find(q=>q.id==pid);return p?p.n.split(/[\/:]/)[0].trim():pid}).join(", "))}</span>`;
  if(alertN)$("s_phase").innerHTML+=` <span class="wflag">⚠ ${alertN} aviso${alertN>1?"s":""} por patología (ver abajo)</span>`;
  $("s_res").onclick=e=>{const b=e.target.closest("[data-adapt]");if(!b)return;st.variante=b.dataset.adapt;cfgUI();rebuild()};
  $("s_res").innerHTML=`
   <div class="scard"><h3>Articulaciones</h3><p class="hint">Momento articular en Nm${jt.some(j=>j.two)?" (izq / der)":""} y % del total de carga articular en esta fase.</p>
    <table class="stab"><tr><th>Articulación</th><th>Nm</th><th>% carga</th><th>Plano</th></tr>${jt.map(j=>`<tr><td>${esc(j.n)}</td><td>${j.val}</td><td>${bar(j.pct)} ${j.pct.toFixed(0)}%</td><td class="count">${j.pl}</td></tr>`).join("")}</table></div>
   <div class="scard"><h3>Grupos musculares</h3><p class="hint">% de esfuerzo estimado respecto de su fuerza máxima de referencia.</p>
    ${grp.map(g=>`<div class="sg"><span>${esc(g.n)}${g.side?` <small class="count">${g.side}</small>`:""}</span>${bar(g.v)}<b title="${g.v>100?"Supera la fuerza máxima de referencia: con estos ajustes el ejercicio es muy exigente o el modelo sobreestima":""}">${g.v>100?"&gt;100":g.v.toFixed(0)}%</b></div>`).join("")||'<p class="count">Esfuerzo muscular mínimo.</p>'}</div>
   <div class="scard"><h3>Columna</h3><ul class="sl">
    <li>Lumbar: <b>${pos(sp.lf)}</b>${latS}</li>${Math.abs(sp.rot||0)>5?`<li>Rotación del tronco: <b>${Math.abs(sp.rot).toFixed(0)}°</b></li>`:""}<li>Dorsal: <b>${pos(sp.tf)}</b>${Math.abs(sp.tl)>4?` · inclinación ${Math.abs(sp.tl).toFixed(0)}°`:""}</li><li>Cervical: <b>${pos(sp.cf)}</b></li>
    <li>Compresión lumbar estimada: <b>${sp.comp.toFixed(0)} N</b> <span class="count">(${sp.bw.toFixed(2)}× peso corporal)</span> ${bar(sp.bw/2.5*100)}</li>
    <li>Corte lumbar estimado: <b>${sp.shear.toFixed(0)} N</b></li></ul></div>
   <div class="scard"><h3>Fuerzas externas</h3><p class="hint">Flechas en el 3D: <b style="color:#d33">rojo</b> resortes, <b style="color:#2b6fd6">azul</b> apoyos.</p><ul class="sl">${ex.nota?`<li>${esc(ex.nota)}</li>`:""}${st.pelota&&ex.id=="footwork"?'<li>Pelota entre rodillas: suma trabajo de aductores (no cuantificado en el modelo).</li>':""}${f.r.springF?`<li>Resortes: <b>${f.r.springF.toFixed(0)} N</b> <span class="count">(${(f.r.springF/G).toFixed(1)} kg)</span></li>`:""}${ext}</ul></div>
   <div class="scard wide"><h3>Avisos por patología</h3>${pats.length?`<ul class="sl">${warn}</ul>`:'<p class="count">Marcá patologías en el paso 1 para ver avisos y cómo figura el ejercicio en la guía.</p>'}</div>`}

// ---------- 3D ----------
const scene3d=(()=>{let R,sc,cam,root,mach,body,arrows,car,ropes=[],springs=[],tsprings=[],W=0,Hh=0;
  let az=-90,el=12,dist=3.6,tgt=[1.25,0,.55],anat=null,cur=null,tipM=null,tbar=null,ped=null,cspr=[];
  const ray=new T3.Raycaster(),mv=new T3.Vector2();
  function jointsVis(){const v=st.capa||"skin";Object.values(body.userData.j).forEach(sp=>sp.visible=v=="skin"||v=="bone")}
  function capa(v){st.capa=v;if(anat)anat.setView(v);if(body)jointsVis();tipM=null;$("s_tip").hidden=true}
  function tipShow(m){const t=$("s_tip");t.hidden=false;const v=m.userData.eff||0,sd=m.userData.side;
    t.innerHTML=`<b>${esc(m.userData.name)}</b>${sd=="L"?" izq.":sd=="R"?" der.":""}<br>Esfuerzo estimado: <b>${v.toFixed(0)}%</b>`}
  function pick(e){if(!anat||!(st.capa=="musc"||st.capa=="both"))return;const r=R.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(mv,cam);const hit=ray.intersectObjects(anat.muscles.filter(m=>m.visible),false)[0];
    if(hit){tipM=hit.object;tipShow(tipM)}else{tipM=null;$("s_tip").hidden=true}}
  const mat=c=>new T3.MeshStandardMaterial({color:c,roughness:.7,metalness:.05});
  const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||"#b4476e";
  const box=(x,y,z,sx,sy,sz,m)=>{const b=new T3.Mesh(new T3.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);return b};
  const cyl=(m,r)=>new T3.Mesh(new T3.CylinderGeometry(r,r,1,14),m);
  const place=(mesh,p,q)=>{const d=S(q,p),l=L(d)||1e-6;mesh.position.set((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);mesh.scale.set(1,l,1);
    mesh.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),new T3.Vector3(d[0]/l,d[1]/l,d[2]/l))};
  const line=(col)=>{const g=new T3.BufferGeometry();g.setAttribute("position",new T3.Float32BufferAttribute([0,0,0,0,0,0],3));return new T3.Line(g,new T3.LineBasicMaterial({color:col}))};
  const setLine=(ln,p,q)=>{const a=ln.geometry.attributes.position;a.setXYZ(0,...p);a.setXYZ(1,...q);a.needsUpdate=true};
  function init(){const el0=$("s_canvas");R=new T3.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));el0.appendChild(R.domElement);
    sc=new T3.Scene();cam=new T3.PerspectiveCamera(40,1,.05,50);cam.up.set(0,0,1);
    sc.add(new T3.HemisphereLight(0xffffff,0xb9a3ac,1.1));const dl=new T3.DirectionalLight(0xffffff,1.3);dl.position.set(2,-3,4);sc.add(dl);
    const fl=new T3.Mesh(new T3.PlaneGeometry(8,6),new T3.MeshStandardMaterial({color:0xf3e7ec,roughness:1}));fl.position.set(1.2,0,0);sc.add(fl);
    root=new T3.Group();sc.add(root);
    // control de cámara
    let drag=null;const c=R.domElement;
    let down=null;c.addEventListener("pointerdown",e=>{drag=[e.clientX,e.clientY];down=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)});
    c.addEventListener("pointerup",e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6)pick(e);down=null});
    c.addEventListener("pointermove",e=>{if(!drag)return;az-=(e.clientX-drag[0])*.4;el=Math.max(-5,Math.min(85,el+(e.clientY-drag[1])*.3));drag=[e.clientX,e.clientY];camSet()});
    c.addEventListener("pointerup",()=>drag=null);c.addEventListener("pointercancel",()=>drag=null);
    c.addEventListener("wheel",e=>{e.preventDefault();dist=Math.max(1.5,Math.min(8,dist*(e.deltaY>0?1.1:.9)));camSet()},{passive:false});
    new ResizeObserver(size).observe(el0);size();requestAnimationFrame(loop)}
  function size(){const e=$("s_canvas");if(!e||!R)return;W=e.clientWidth;Hh=e.clientHeight;R.setSize(W,Hh,false);R.domElement.style.width="100%";R.domElement.style.height="100%";cam.aspect=W/Math.max(1,Hh);cam.updateProjectionMatrix();camSet()}
  function camSet(){const a=az*Math.PI/180,e=el*Math.PI/180;cam.position.set(tgt[0]+dist*Math.cos(e)*Math.cos(a),tgt[1]+dist*Math.cos(e)*Math.sin(a),tgt[2]+dist*Math.sin(e));cam.lookAt(tgt[0],tgt[1],tgt[2])}
  function view(v){({lat:()=>{az=-90;el=10},tres:()=>{az=-55;el=28},front:()=>{az=0;el=12},top:()=>{az=-90;el=80}})[v]();camSet()}
  function loop(ts){requestAnimationFrame(loop);const vis=$("v-sim")&&!$("v-sim").hidden;if(!vis)return;
    if(playing&&frames.length){u=(u+(ts-last)/1000*.28*st.vel)%2;showFrame()}last=ts;R.render(sc,cam)}
  function machine(ex,c,f0){if(!R)init();if(mach)root.remove(mach);mach=new T3.Group();root.add(mach);ropes=[];springs=[];tsprings=[];car=null;tbar=null;ped=null;cspr=[];
    const wood=mat(0xd8c3a5),metal=mat(0x9aa0a6),pad=mat(0x3d3d45),RF=E.RF;
    if(ex.m=="R"){const z0=RF.zc-.08;
      mach.add(box(1.2,.33,z0-.06,2.45,.06,.08,wood),box(1.2,-.33,z0-.06,2.45,.06,.08,wood));
      [[.02,.33],[.02,-.33],[2.4,.33],[2.4,-.33]].forEach(([x,y])=>mach.add(box(x,y,(z0-.1)/2,.06,.06,z0-.1,wood)));
      mach.add(box((RF.plat[0]+RF.plat[1])/2,0,RF.platZ-.02,RF.plat[1]-RF.plat[0],.72,.04,pad));
      const bz=RF.zc+RF.fbH[c.barra||"media"];const fb=cyl(metal,.018);place(fb,[RF.fbx,-.3,bz],[RF.fbx,.3,bz]);mach.add(fb);
      [-.3,.3].forEach(y=>{const p=cyl(metal,.015);place(p,[RF.fbx+.02,y,z0],[RF.fbx,y,bz]);mach.add(p)});
      [-.28,.28].forEach(y=>{const p=cyl(metal,.02);place(p,[.05,y,z0],[.05,y,RF.pulley[2]]);mach.add(p);const pu=new T3.Mesh(new T3.SphereGeometry(.03,12,8),metal);pu.position.set(.05,y,RF.pulley[2]);mach.add(pu)});
      car=new T3.Group();mach.add(car);
      car.add(box(RF.cr0+RF.Lc/2,0,RF.zc-.04,RF.Lc,.6,.08,pad));
      [-.12,.12].forEach(y=>car.add(box(RF.cr0+.13,y,RF.zc+.07,.06,.09,.14,pad)));
      const hang=(E.RF.head[c.apoyacabezas||"plano"]||0)*Math.PI/180;const hr=box(RF.cr0-.05,0,RF.zc+.02,.17,.26,.04,pad);hr.rotation.y=hang;car.add(hr);
      if(f0.r.box){const bh=RF.box[c.cajon||"baja"],bo=typeof f0.r.box=="object"?f0.r.box:{x:f0.r.sk.p.HC[0],len:.42};car.add(box(bo.x+(f0.r.carriage||0),0,RF.zc+bh/2,bo.len,.55,bh,wood))}
      const cols=[];E.SPRING_COLORS.forEach(([k,n,col])=>{for(let i=0;i<(c.count[k]||0);i++)cols.push(col)});
      cols.forEach((col,i)=>{const s=cyl(new T3.MeshStandardMaterial({color:col}),.012);s.userData.y=-.2+i*.1;mach.add(s);springs.push(s)});
      if(f0.r.ropes||f0.r.ropeEnds){[0,1].forEach(()=>{const r=line(0x444444);mach.add(r);ropes.push(r)})}
      if(f0.r.wedge){const w=f0.r.wedge,len=L(S(w.to,w.from))*.9,wm=box(0,0,0,len,.5,.06,wood);wm.rotation.y=w.inc*Math.PI/180;wm.position.set((w.from[0]+w.to[0])/2+f0.r.carriage,0,(w.from[2]+w.to[2])/2-st.an.back-.03);wm.userData.wedge=1;car.add(wm)}}
    else if(ex.m=="T"){const zt=E.TW.zt;mach.add(box(1.0,0,zt-.05,2.0,.7,.1,pad));
      [[0,.33],[0,-.33],[2,.33],[2,-.33]].forEach(([x,y])=>{mach.add(box(x,y,(zt-.1)/2,.06,.06,zt-.1,metal));const p=cyl(metal,.02);place(p,[x,y,zt],[x,y,zt+1.45]);mach.add(p)});
      [.33,-.33].forEach(y=>{const p=cyl(metal,.02);place(p,[0,y,zt+1.45],[2,y,zt+1.45]);mach.add(p)});[0,2].forEach(x=>{const p=cyl(metal,.02);place(p,[x,-.33,zt+1.45],[x,.33,zt+1.45]);mach.add(p)});
      [0,1].forEach(()=>{const s=cyl(mat(0x7a5ea8),.011);mach.add(s);tsprings.push(s)});
      tbar=cyl(metal,.018);tbar.visible=false;mach.add(tbar)}
    else if(ex.m=="C"){const CH=window.SIMC.CH;mach.add(box((CH.x0+CH.x1)/2,0,CH.zs-.04,CH.x1-CH.x0,CH.w,.08,pad));mach.add(box((CH.x0+CH.x1)/2,0,(CH.zs-.08)/2,CH.x1-CH.x0-.02,CH.w-.04,CH.zs-.08,wood));
      if(ex.id=="chstandpump"&&c.variante=="manos"||["chcalf","chlunge"].includes(ex.id)||(ex.id=="chstepup"&&c.variante=="manos"))[-.33,.33].forEach(y=>{const p=cyl(metal,.018);place(p,[CH.hx,y*1.05,CH.zs-.05],[CH.hx,y*1.05,CH.hz]);mach.add(p)});
      ped=cyl(metal,.02);mach.add(ped);[-.2,.2].forEach(y=>{const p=cyl(metal,.015);p.userData.y=y;mach.add(p);cspr.push(p)});
      const nS=(window.SIMC.CHRES[c.chres||"2l"]||[]).length;cspr.forEach((p,i)=>p.visible=i<nS)}
    else{mach.add(box(1.25,0,.01,2.0,.65,.02,mat(0xc96f93)));
      if(f0.r.wedge){const w=f0.r.wedge,len=L(S(w.to,w.from))*.9,wm=box((w.from[0]+w.to[0])/2,0,(w.from[2]+w.to[2])/2-st.an.back-.03,len,.5,.06,mat(0xd8c3a5));wm.rotation.y=w.inc*Math.PI/180;mach.add(wm)}}
    (f0.r.balls||[]).forEach(b=>{const bm=new T3.Mesh(new T3.SphereGeometry(b.r,24,16),new T3.MeshStandardMaterial({color:0x7fb3e0,roughness:.5,transparent:true,opacity:.85}));bm.position.set(...b.c);mach.add(bm)});
    if(body)root.remove(body);body=new T3.Group();root.add(body);body.userData.j={};
    anat=window.SIMANAT.build(f0.r.sk,st.an);body.add(anat.group);anat.setView(st.capa||"skin");
    f0.a.joints.forEach(j=>{const sp=new T3.Mesh(new T3.SphereGeometry(.032,16,12),new T3.MeshStandardMaterial({color:0x2a9d55,transparent:true,opacity:.9}));body.add(sp);body.userData.j[j.k+j.side]=sp});
    jointsVis();
    if(arrows)root.remove(arrows);arrows=new T3.Group();root.add(arrows);
    const pts=[];frames.forEach((f,i)=>{if(i%5==0)Object.values(f.r.sk.p).forEach(p=>pts.push(p))});
    const mn=[0,1,2].map(k=>Math.min(...pts.map(p=>p[k]))),mx=[0,1,2].map(k=>Math.max(...pts.map(p=>p[k])));
    const base=ex.m=="M"?[1.2,0,.25]:ex.m=="T"?[1.0,0,.85]:ex.m=="C"?[.1,0,.7]:[1.25,0,.55];
    tgt=[(base[0]+(mn[0]+mx[0])/2)/2,0,Math.max(base[2],(mn[2]+mx[2])/2)];dist=Math.max(3.2,Math.max(mx[0]-mn[0]+.8,mx[2]-mn[2]+.4,2.4)*1.45);camSet()}
  const heat=p=>{const t=Math.max(0,Math.min(1,p/70));const c=t<.5?[.16+t*1.6,.62+t*.2,.33-t*.4]:[.95,.72-(t-.5)*1.2,.13];return new T3.Color(c[0],Math.max(.15,c[1]),Math.max(.1,c[2]))};
  function arrow(p,F,col){const n=L(F);if(n<5)return;const len=Math.min(.55,n/700),d=N(F),q=S(p,K(d,len));
    const m=new T3.MeshBasicMaterial({color:col});const sh=cyl(m,.008);place(sh,q,S(p,K(d,.04)));arrows.add(sh);
    const cn=new T3.Mesh(new T3.ConeGeometry(.022,.05,10),m);place(cn,S(p,K(d,.05)),p);cn.scale.set(1,1,1);cn.position.set(...S(p,K(d,.025)));arrows.add(cn)}
  function frame(f){if(!body)return;const sk=f.r.sk,us=body.userData;cur=f;
    anat.update(sk,f.a.groups);if(tipM)tipShow(tipM);
    f.a.joints.forEach(j=>{const sp=us.j[j.k+j.side];if(!sp)return;sp.position.set(...j.J);sp.material.color=heat(j.eff||0);const sc=.8+Math.min(1,(j.eff||0)/60)*.8;sp.scale.set(sc,sc,sc)});
    if(car)car.position.x=-f.r.carriage;
    const RF=E.RF;springs.forEach(s=>{const y=s.userData.y,x0=RF.cr0+RF.Lc-f.r.carriage;place(s,[x0,y,RF.zc-.1],[RF.fbx+.15,y,RF.zc-.12])});
    if(ropes.length){const ends=f.r.ropeEnds||["haL","haR"];ends.forEach((k,i)=>{const h=sk.p[k];setLine(ropes[i],[.05,Math.sign(h[1])*RF.pulley[1],RF.pulley[2]],h)})}
    if(ped){const CH=window.SIMC.CH,z=f.r.pedal||CH.up;place(ped,[CH.px,-.3,z],[CH.px,.3,z]);cspr.forEach(p=>{const y=p.userData.y;place(p,[CH.x0+.02,y,.12],[CH.px+.04,y,z-.01])})}
    if(tbar){tbar.visible=!!f.r.bar;if(f.r.bar){const b=f.r.bar;place(tbar,[b[0],-.33,b[2]],[b[0],.33,b[2]])}}
    if(tsprings.length){const ks=f.r.known.filter(k=>k.anchor);ks.forEach((k,i)=>{if(tsprings[i])place(tsprings[i],k.anchor,k.pt)})}
    while(arrows.children.length)arrows.remove(arrows.children[0]);
    f.eq.forces.forEach(x=>arrow(x.pt,x.F,0x2b6fd6));f.r.known.filter(k=>!k.rest&&!k.anchor).forEach(x=>arrow(x.pt,x.F,0xd33))}
  return {machine,frame,view,capa}})();
const view=v=>scene3d.view(v);
window.SIMUI={open(){if(!$("simroot").dataset.ok){$("simroot").dataset.ok=1;shell()}else{/* refresca alumnos */}}};
})();
