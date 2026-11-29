/* MB Pilates Fisio — Simulador: modelo biomecánico (cuasi-estático 3D)
   Ejes de la máquina: x a lo largo de los rieles (+x hacia la barra de pies), y lateral, z vertical. Unidades: m, kg, N.
   Estimación orientativa: no está validada experimentalmente. */
(function(){
const deg=Math.PI/180,G=9.81;
const A=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],S=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],K=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const L=a=>Math.hypot(a[0],a[1],a[2]),N=a=>{const l=L(a)||1;return K(a,1/l)};
const sag=(a,y=0)=>N([Math.cos(a*deg),y,Math.sin(a*deg)]);           // dirección en el plano x-z (grados desde +x hacia +z)
const rot=(v,ax,a)=>{ax=N(ax);const c=Math.cos(a*deg),s=Math.sin(a*deg);return A(A(K(v,c),K(X(ax,v),s)),K(ax,D(ax,v)*(1-c)))};
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- Antropometría: de Leva 1996 (masas y centros de masa) y proporciones de Drillis-Contini/Winter (largos) ---------- */
const MASS={M:{head:6.94,thr:15.96,lum:16.33,pel:11.17,ua:2.71,fa:1.62,hd:0.61,th:14.16,shk:4.33,ft:1.37},
            F:{head:6.68,thr:15.45,lum:14.65,pel:12.47,ua:2.55,fa:1.38,hd:0.56,th:14.78,shk:4.81,ft:1.29}};
const COM={M:{ua:.5772,fa:.4574,hd:.40,th:.4095,shk:.4459,ft:.30,head:.45,thr:.50,lum:.50,pel:.40},
           F:{ua:.5754,fa:.4559,hd:.40,th:.3612,shk:.4416,ft:.30,head:.45,thr:.50,lum:.50,pel:.40}};
function anthro(Hcm,M,sex){const H=Hcm/100,sx=sex=="M"?"M":"F";
  return {H,M,sex:sx,mf:MASS[sx],cf:COM[sx],
    th:.245*H,shk:.246*H,ft:.11*H,ankH:.039*H,ua:.186*H,fa:.146*H,hd:.108*H,
    pel:.10*H,lum:.075*H,thr:.11*H,head:.13*H,wHip:.05*H,wSh:.115*H,shDrop:.025*H,back:.055*H}}

/* ---------- Esqueleto ---------- */
// dirs: pel (cadera→ombligo), lum, thr, head, y por lado L/R: th, shk, ft, ua, fa, hd. lat = eje izquierdo del cuerpo.
function build(an,HC,lat,dirs){const p={HC};lat=N(lat);
  p.OM=A(HC,K(dirs.pel,an.pel));p.XI=A(p.OM,K(dirs.lum,an.lum));p.C7=A(p.XI,K(dirs.thr,an.thr));p.HT=A(p.C7,K(dirs.head,an.head));
  const shC=S(p.C7,K(dirs.thr,an.shDrop)),latS=dirs.latSh?N(dirs.latSh):lat;   // latSh: rotación del tronco (hombros)
  for(const s of["L","R"]){const sg=s=="L"?1:-1;
    p["hip"+s]=A(HC,K(lat,sg*an.wHip));p["kn"+s]=A(p["hip"+s],K(dirs["th"+s],an.th));p["an"+s]=A(p["kn"+s],K(dirs["shk"+s],an.shk));p["to"+s]=A(p["an"+s],K(dirs["ft"+s],an.ft));
    p["sh"+s]=A(shC,K(latS,sg*an.wSh));p["el"+s]=A(p["sh"+s],K(dirs["ua"+s],an.ua));p["wr"+s]=A(p["el"+s],K(dirs["fa"+s],an.fa));p["ha"+s]=A(p["wr"+s],K(dirs["hd"+s],an.hd))}
  const M=an.M,mf=an.mf,cf=an.cf,seg=[];
  const add=(id,par,j,a,b,mk,ck)=>seg.push({id,par,j,p:p[a],q:p[b],m:M*mf[mk]/100,com:A(p[a],K(S(p[b],p[a]),cf[ck]))});
  // pelvis: el centro de masa queda entre caderas y ombligo
  seg.push({id:"pel",par:null,j:null,p:HC,q:p.OM,m:M*mf.pel/100,com:A(HC,K(S(p.OM,HC),cf.pel))});
  add("lum","pel","L","OM","XI","lum","lum");add("thr","lum","T","XI","C7","thr","thr");add("head","thr","C","C7","HT","head","head");
  for(const s of["L","R"]){
    add("th"+s,"pel","hip"+s,"hip"+s,"kn"+s,"th","th");add("shk"+s,"th"+s,"kn"+s,"kn"+s,"an"+s,"shk","shk");add("ft"+s,"shk"+s,"an"+s,"an"+s,"to"+s,"ft","ft");
    add("ua"+s,"thr","sh"+s,"sh"+s,"el"+s,"ua","ua");add("fa"+s,"ua"+s,"el"+s,"el"+s,"wr"+s,"fa","fa");add("hd"+s,"fa"+s,"wr"+s,"wr"+s,"ha"+s,"hd","hd")}
  return {p,seg,lat,dirs}}

// IK de dos segmentos: devuelve el punto medio (rodilla/codo) doblando hacia "bend"
function ik2(P0,T,L1,L2,bend){let d=S(T,P0),Dd=L(d);const mx=(L1+L2)*0.9999,mn=Math.abs(L1-L2)+1e-4;
  if(Dd>mx){T=A(P0,K(N(d),mx));d=S(T,P0);Dd=mx}if(Dd<mn){T=A(P0,K(N(d),mn));d=S(T,P0);Dd=mn}
  const u=N(d);let w=S(bend,K(u,D(bend,u)));w=L(w)<1e-6?N(X(u,[0,1,0.01])):N(w);
  const a=(L1*L1-L2*L2+Dd*Dd)/(2*Dd),h=Math.sqrt(Math.max(0,L1*L1-a*a));return {mid:A(A(P0,K(u,a)),K(w,h)),T}}
function limbDirs(P0,T,L1,L2,bend){const r=ik2(P0,T,L1,L2,bend);return [N(S(r.mid,P0)),N(S(r.T,r.mid)),r.T]}

/* ---------- Equilibrio: reacciones de apoyo desconocidas (mínima norma ponderada, sin tracción en apoyos que solo empujan) ---------- */
function solve6(M,b){const n=6,a=M.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let piv=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[piv][c]))piv=r;[a[c],a[piv]]=[a[piv],a[c]];
    const v=a[c][c];if(Math.abs(v)<1e-12)continue;for(let r=0;r<n;r++){if(r==c)continue;const f=a[r][c]/v;for(let k=c;k<=n;k++)a[r][k]-=f*a[c][k]}}
  return a.map((r,i)=>Math.abs(r[i])<1e-12?0:r[n]/r[i])}
function equilibrium(known,unk,O){
  // known: [{seg,pt,F}] ; unk: [{seg,pt,dirs:[{u,push,w}]}]
  let F=[0,0,0],Mo=[0,0,0];for(const k of known){F=A(F,k.F);Mo=A(Mo,X(S(k.pt,O),k.F))}
  const b=[-F[0],-F[1],-F[2],-Mo[0],-Mo[1],-Mo[2]];
  const cols=[];unk.forEach((c,ci)=>c.dirs.forEach(d=>cols.push({ci,u:N(d.u),push:!!d.push,w:d.w||1,pt:c.pt,on:true})));
  let x=[];
  for(let it=0;it<=cols.length;it++){const act=cols.filter(c=>c.on);
    const Acol=act.map(c=>{const m=X(S(c.pt,O),c.u);return [c.u[0],c.u[1],c.u[2],m[0],m[1],m[2]]});
    const AWA=[...Array(6)].map((_,i)=>[...Array(6)].map((_,j)=>act.reduce((s,c,k)=>s+Acol[k][i]*Acol[k][j]/c.w,0)+(i==j?1e-6:0)));
    const lam=solve6(AWA,b);x=act.map((c,k)=>Acol[k].reduce((s,v,i)=>s+v*lam[i],0)/c.w);
    let worst=-1,wv=-1e-9;act.forEach((c,k)=>{if(c.push&&x[k]<wv){wv=x[k];worst=k}});
    if(worst<0){act.forEach((c,k)=>c.val=x[k]);cols.filter(c=>!c.on).forEach(c=>c.val=0);break}
    act[worst].on=false}
  const forces=unk.map((c,ci)=>{let f=[0,0,0];cols.forEach(k=>{if(k.ci==ci&&k.on&&k.val)f=A(f,K(k.u,k.val))});return {seg:c.seg,pt:c.pt,F:f,name:c.name}});
  let rF=[...b.slice(0,3)].map(v=>-v);forces.forEach(f=>rF=A(rF,f.F));
  return {forces,residual:L(rF)}}

/* ---------- Reparto de apoyos por mínimo esfuerzo muscular ----------
   Minimiza Σ (momento articular / capacidad)² sujeto al equilibrio del cuerpo entero.
   Los apoyos que solo empujan (carro, colchoneta) no pueden traccionar. */
function gauss(M,b){const n=b.length,a=M.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];
    const v=a[c][c];if(Math.abs(v)<1e-14)continue;for(let r=c+1;r<n;r++){const f=a[r][c]/v;if(f)for(let k=c;k<=n;k++)a[r][k]-=f*a[c][k]}}
  const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=a[i][n];for(let k=i+1;k<n;k++)s-=a[i][k]*x[k];x[i]=Math.abs(a[i][i])<1e-14?0:s/a[i][i]}return x}
function minEffort(sk,known,unk,an){
  const segs=sk.seg,by=Object.fromEntries(segs.map(s=>[s.id,s]));
  const kids={};segs.forEach(s=>{if(s.par)(kids[s.par]=kids[s.par]||[]).push(s.id)});
  const sub=id=>{const r=[id];(kids[id]||[]).forEach(c=>r.push(...sub(c)));return r};
  const sx=an.sex=="M"?0:1,O=sk.p.HC;
  const cols=[];unk.forEach((c,ci)=>c.dirs.forEach(d=>cols.push({ci,u:N(d.u),push:!!d.push,w:d.w||1,pt:c.pt,seg:c.seg,on:true})));
  const all=[...known,...segs.map(s=>({seg:s.id,pt:s.com,F:[0,0,-s.m*G]}))];
  const J=[];for(const j of JT)for(const side of j.side?["L","R"]:[""]){const s=by[j.seg+side];if(!s)continue;
    const set=new Set(sub(j.seg+side)),cap=(CAP[j.g[0]][sx]+CAP[j.g[1]][sx])/2*an.M;
    let M0=[0,0,0];all.forEach(f=>{if(set.has(f.seg))M0=A(M0,X(S(f.pt,s.p),f.F))});J.push({set,P:s.p,M0,w:1e4/(cap*cap)})}
  let F0=[0,0,0],Mo=[0,0,0];all.forEach(f=>{F0=A(F0,f.F);Mo=A(Mo,X(S(f.pt,O),f.F))});
  const b=[-F0[0],-F0[1],-F0[2],-Mo[0],-Mo[1],-Mo[2]];
  let r=[];
  const run=()=>{cols.forEach(c=>{if(!c.fx)c.on=true});
  for(let it=0;it<=cols.length;it++){const act=cols.filter(c=>c.on),m=act.length;
    const Ar=[...Array(6)].map(()=>Array(m).fill(0));act.forEach((c,k)=>{const mm=X(S(c.pt,O),c.u);[c.u[0],c.u[1],c.u[2],mm[0],mm[1],mm[2]].forEach((v,i)=>Ar[i][k]=v)});
    const rows=[...Array(6).keys()].filter(i=>Ar[i].some(v=>Math.abs(v)>1e-9)||Math.abs(b[i])>1e-9);
    const H=[...Array(m)].map((_,i)=>[...Array(m)].map((_,k)=>i==k?2e-3*act[i].w:0)),g=Array(m).fill(0);
    J.forEach(j=>{const B=act.map(c=>j.set.has(c.seg)?X(S(c.pt,j.P),c.u):[0,0,0]);
      for(let i=0;i<m;i++){g[i]+=2*j.w*D(B[i],j.M0);for(let k=0;k<m;k++)H[i][k]+=2*j.w*D(B[i],B[k])}});
    const n=m+rows.length,KM=[...Array(n)].map(()=>Array(n).fill(0)),rhs=Array(n).fill(0);
    for(let i=0;i<m;i++){for(let k=0;k<m;k++)KM[i][k]=H[i][k];rhs[i]=-g[i]}
    rows.forEach((ri,q)=>{for(let k=0;k<m;k++){KM[m+q][k]=Ar[ri][k];KM[k][m+q]=Ar[ri][k]}KM[m+q][m+q]=-1e-9;rhs[m+q]=b[ri]});
    const x=gauss(KM,rhs);r=x.slice(0,m);
    let worst=-1,wv=-1e-6;act.forEach((c,k)=>{if(c.push&&r[k]<wv){wv=r[k];worst=k}});
    if(worst<0){act.forEach((c,k)=>c.val=r[k]);break}act[worst].on=false;act[worst].val=0}
  cols.forEach(c=>{if(!c.on)c.val=0})};
  run();
  // rozamiento: un apoyo que solo empuja no puede dar más fuerza tangencial que 0,8 × la normal.
  // Se quita de a un apoyo (el peor) y solo si el cuerpo sigue en equilibrio.
  const resid=()=>{let rF=F0;cols.forEach(k=>{if(k.on&&k.val)rF=A(rF,K(k.u,k.val))});return L(rF)};
  const keep=new Set();
  for(let rep=0;rep<2*unk.length;rep++){let worst=-1,wr=0;
    unk.forEach((u,ci)=>{if(keep.has(ci))return;const cc=cols.filter(c=>c.ci==ci),nrm=cc.find(c=>c.push);if(!nrm||nrm.u[2]<0.9)return;
      const tg=cc.filter(c=>!c.push&&c.on&&!c.fx);if(!tg.length)return;const ft=Math.hypot(...tg.map(c=>c.val||0)),ex=ft-(0.8*Math.max(0,nrm.val||0)+1);if(ex>wr){wr=ex;worst=ci}});
    if(worst<0)break;const tg=cols.filter(c=>c.ci==worst&&!c.push);tg.forEach(c=>{c.fx=true;c.on=false;c.val=0});run();
    if(resid()>.02*an.M*G){tg.forEach(c=>{c.fx=false;c.on=true});keep.add(worst);run()}}
  // control numérico: si aparecen pares de fuerzas internas enormes (sin efecto en las articulaciones), se encarece el rozamiento y se vuelve a resolver
  if(!minEffort._retry&&cols.some(k=>k.on&&Math.abs(k.val||0)>6*an.M*G)){minEffort._retry=true;try{return minEffort(sk,known,unk.map(u=>Object.assign({},u,{dirs:u.dirs.map(d=>d.push?d:Object.assign({},d,{w:(d.w||1)*200}))})),an)}finally{minEffort._retry=false}}
  const forces=unk.map((c,ci)=>{let f=[0,0,0];cols.forEach(k=>{if(k.ci==ci&&k.on&&k.val)f=A(f,K(k.u,k.val))});return {seg:c.seg,pt:c.pt,F:f,name:c.name}});
  let rF=F0;forces.forEach(f=>rF=A(rF,f.F));
  return {forces,residual:L(rF)}}

/* ---------- Grupos musculares: capacidad de referencia aproximada (Nm por kg de peso; adultos sanos, isométrico) ---------- */
const CAP={pf:[1.9,1.6],df:[.5,.4],quad:[2.9,2.3],ham:[1.5,1.2],hext:[2.8,2.2],hflex:[1.7,1.4],habd:[1.7,1.4],hadd:[1.7,1.4],
  lext:[3.2,2.5],abd:[2.2,1.6],text:[2.6,2.0],abds:[2.0,1.5],latf:[2.2,1.7],next:[.40,.28],nflex:[.25,.17],
  shext:[1.1,.75],shflex:[.95,.6],shadd:[1.1,.75],shabd:[.9,.6],eext:[.75,.5],eflex:[.85,.55],rot:[1.0,.75]};
const GN={pf:"Gemelos y sóleo",df:"Tibial anterior",quad:"Cuádriceps",ham:"Isquiotibiales (flexión de rodilla)",hext:"Glúteo mayor e isquios (extensión de cadera)",
  hflex:"Psoas e ilíaco (flexión de cadera)",habd:"Glúteo medio y menor (abductores)",hadd:"Aductores",lext:"Extensores lumbares (erectores, multífidos)",
  abd:"Abdominales (recto y oblicuos)",text:"Extensores dorsales",abds:"Abdominales superiores",latf:"Oblicuos y cuadrado lumbar",next:"Extensores de cuello",
  nflex:"Flexores de cuello",shext:"Dorsal ancho y deltoides posterior",shflex:"Deltoides anterior y pectoral",shadd:"Dorsal ancho y pectoral (aducción)",
  shabd:"Deltoides medio y supraespinoso",eext:"Tríceps",eflex:"Bíceps y braquial",rot:"Oblicuos (rotación del tronco)"};
// articulaciones informadas: tipo, segmento hijo, segmento proximal, signo de flexión respecto del eje izquierdo
const JT=[
 {k:"C",n:"Cuello (cervical)",seg:"head",prox:"thr",fs:1,lat:"sh",g:["nflex","next"]},
 {k:"T",n:"Columna dorsal",seg:"thr",prox:"lum",fs:1,lat:"sh",g:["abds","text"],fr:1},
 {k:"L",n:"Columna lumbar",seg:"lum",prox:"pel",fs:1,lat:"hip",g:["abd","lext"],fr:1},
 {k:"sh",n:"Hombro",seg:"ua",prox:"thr",fs:-1,lat:"sh",g:["shflex","shext"],fr:2,side:1},
 {k:"el",n:"Codo",seg:"fa",prox:"ua",fs:-1,lat:"sh",g:["eflex","eext"],side:1,dist:1},
 {k:"hip",n:"Cadera",seg:"th",prox:"pel",fs:-1,lat:"hip",g:["hflex","hext"],fr:3,side:1},
 {k:"kn",n:"Rodilla",seg:"shk",prox:"th",fs:1,lat:"hip",g:["ham","quad"],side:1,dist:1},
 {k:"an",n:"Tobillo",seg:"ft",prox:"shk",fs:-1,lat:"hip",g:["df","pf"],side:1,dist:1}];

function analyze(sk,known,an){
  const segs=sk.seg,by=Object.fromEntries(segs.map(s=>[s.id,s]));
  const kids={};segs.forEach(s=>{if(s.par)(kids[s.par]=kids[s.par]||[]).push(s.id)});
  const sub=id=>{const r=[id];(kids[id]||[]).forEach(c=>r.push(...sub(c)));return r};
  const latHip=N(S(sk.p.hipL,sk.p.hipR)),latSh=N(S(sk.p.shL,sk.p.shR));
  const gF=s=>[0,0,-s.m*G];
  const out=[],grp={},sx=an.sex=="M"?0:1;
  const addG=(g,val,side)=>{const cap=CAP[g][sx]*an.M;const pct=Math.abs(val)/cap*100;const key=g;(grp[key]=grp[key]||{g,n:GN[g],L:0,R:0,C:0});
    if(side)grp[key][side]=Math.max(grp[key][side],pct);else grp[key].C=Math.max(grp[key].C,pct)};
  for(const j of JT){for(const side of j.side?["L","R"]:[""]){
    const sid=j.seg+side,s=by[sid];if(!s)continue;const J=s.p,set=new Set(sub(sid));
    let M=[0,0,0],F=[0,0,0];
    set.forEach(id=>{const q=by[id];M=A(M,X(S(q.com,J),gF(q)));F=A(F,gF(q))});
    known.forEach(f=>{if(set.has(f.seg)){M=A(M,X(S(f.pt,J),f.F));F=A(F,f.F)}});
    const pr=by[j.prox+(["ua","th","shk","fa"].includes(j.prox)?side:"")];
    let sup=N(S(pr.q,pr.p));if(j.dist)sup=K(sup,-1);            // eje "superior" del segmento proximal
    if(["sh","hip"].includes(j.k))sup=N(S(by[j.prox].q,by[j.prox].p));
    const latv=j.lat=="sh"?latSh:latHip;const ant=N(X(latv,sup)),lt=N(X(sup,ant));
    const ms=D(M,lt),mf=D(M,ant),mt=D(M,sup),e=j.fs*ms;
    const r={k:j.k,n:j.n,side,Nm:L(M),sag:ms,fro:mf,tra:mt,F,J};
    const g0=e>0?j.g[1]:j.g[0];r.grp=g0;r.eff=Math.abs(e)/(CAP[g0][sx]*an.M)*100;
    addG(g0,e,side||null);
    const fe=(g)=>Math.abs(mf)/(CAP[g][sx]*an.M)*100;
    if(j.fr==3){const a=(side=="L"?1:-1)*mf;if(Math.abs(mf)>0.5){const g=a>0?"hadd":"habd";addG(g,mf,side);r.eff=Math.max(r.eff,fe(g))}}
    if(j.fr==2){const a=(side=="L"?1:-1)*mf;if(Math.abs(mf)>0.5){const g=a>0?"shadd":"shabd";addG(g,mf,side);r.eff=Math.max(r.eff,fe(g))}}
    if(j.fr==1&&Math.abs(mf)>1){addG("latf",mf,mf>0?"L":"R");r.eff=Math.max(r.eff,fe("latf"))}
    if(j.fr==1&&Math.abs(mt)>1){addG("rot",mt,mt>0?"L":"R");r.eff=Math.max(r.eff,fe("rot"))}
    out.push(r)}}
  // columna: postura y compresión estimada (modelo de un músculo equivalente)
  const P=sk.p,dir=id=>N(S(by[id].q,by[id].p));
  const ang=(u,ref,latv)=>{const ant=N(X(latv,ref));return [Math.atan2(D(u,ant),D(u,ref))/deg,Math.atan2(D(u,N(latv)),D(u,ref))/deg]};
  const [lf,ll]=ang(dir("lum"),dir("pel"),latHip),[tf,tl]=ang(dir("thr"),dir("lum"),latSh),[cf]=ang(dir("head"),dir("thr"),latSh);
  const Lr=out.find(o=>o.k=="L"),u=dir("lum");const ax=-D(Lr.F,u),eL=Lr.sag;
  const comp=Math.max(0,ax)+Math.abs(eL)/(eL>0?0.06:0.10),shear=L(S(Lr.F,K(u,D(Lr.F,u))));
  const thigh=id=>Math.acos(Math.max(-1,Math.min(1,D(N(S(by["th"+id].q,by["th"+id].p)),K(N(S(by.pel.q,by.pel.p)),-1)))))/deg;
  const knee=id=>180-Math.acos(Math.max(-1,Math.min(1,D(N(S(by["th"+id].p,by["th"+id].q)),N(S(by["shk"+id].q,by["shk"+id].p))))))/deg;
  const shoulderEl=id=>Math.acos(Math.max(-1,Math.min(1,D(N(S(by["ua"+id].q,by["ua"+id].p)),K(dir("thr"),-1)))))/deg;
  const ax2=N(S(P.C7,P.HC)),pj=v=>N(S(v,K(ax2,D(v,ax2)))),rt=Math.atan2(D(X(pj(latHip),pj(latSh)),ax2),D(pj(latHip),pj(latSh)))/deg;
  return {joints:out,groups:Object.values(grp),spine:{lf,ll,tf,tl,cf,rot:rt,comp,shear,bw:comp/(an.M*G)},
    angles:{hipL:thigh("L"),hipR:thigh("R"),kneeL:knee("L"),kneeR:knee("R"),shL:shoulderEl("L"),shR:shoulderEl("R")}}}

window.SIMM={deg,G,A,S,K,D,X,L,N,sag,rot,lerp,anthro,build,ik2,limbDirs,equilibrium,minEffort,analyze,GN,CAP};
})();
