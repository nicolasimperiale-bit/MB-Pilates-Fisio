/* MB Pilates Fisio — Simulador: cuerpo anatómico estilizado (piel, músculos y esqueleto).
   Cada segmento del modelo tiene un marco local: Y a lo largo del segmento (hacia distal en extremidades,
   hacia craneal en el tronco), X anterior y Z = X × Y. Las piezas se definen en ese marco y se mueven rígidas. */
(function(){
const T3=window.THREE,{A,S,K,N,L,X,D}=window.SIMM;
const BONE=0xeee5d0,SKIN=0xe6bfa3,MUSC=0xb9706f;
// músculos: nombre visible y grupo de esfuerzo del modelo (claves de CAP)
const MN={quad:"Cuádriceps",ham:"Isquiotibiales",hadd:"Aductores",habd:"Glúteo medio",hext:"Glúteo mayor",hflex:"Psoas ilíaco",
  lext:"Erectores lumbares",abd:"Recto abdominal y oblicuos",abds:"Recto abdominal (porción alta)",latf:"Oblicuos y cuadrado lumbar",text:"Erectores dorsales",
  shflex:"Pectoral mayor",shext:"Dorsal ancho",shabd:"Deltoides",delt:"Deltoides",eflex:"Bíceps braquial",eext:"Tríceps braquial",
  nflex:"Esternocleidomastoideo",next:"Trapecio superior y extensores del cuello",pf:"Gemelos y sóleo",df:"Tibial anterior",fore:"Músculos del antebrazo"};
const GROUPS_OF={delt:["shflex","shabd","shext"],fore:["eflex","eext"],hext:["hext"],abd:["abd","latf"],latf:["latf","abd"]};

function build(sk0,an){const root=new T3.Group(),H=an.H,k=H/1.7;
  const mats={bone:new T3.MeshStandardMaterial({color:BONE,roughness:.55}),skin:new T3.MeshStandardMaterial({color:SKIN,roughness:.8})};
  const segs={},muscles=[],bones=[],skins=[];
  const sph=new T3.SphereGeometry(1,20,14),cylG=new T3.CylinderGeometry(1,1,1,16),tor=new T3.TorusGeometry(1,.07,6,28),boxG=new T3.BoxGeometry(1,1,1);
  sk0.seg.forEach(s=>{const g=new T3.Group();root.add(g);const inner=new T3.Group();g.add(inner);segs[s.id]={g,inner,len:L(S(s.q,s.p)),side:/L$/.test(s.id)?1:/R$/.test(s.id)?-1:0,limb:!["pel","lum","thr","head"].includes(s.id)}});
  // ayudas: e = elipsoide, c = cilindro entre dos puntos locales, b = caja
  const put=(id,list,mesh,pos,scale,rot)=>{const sg=segs[id];if(!sg)return;mesh.position.set(...pos);mesh.scale.set(...scale);if(rot)mesh.rotation.set(...rot);sg.inner.add(mesh);list.push(mesh);return mesh};
  const e=(id,list,mat,pos,r)=>put(id,list,new T3.Mesh(sph,mat),pos,r);
  const c=(id,list,mat,p,q,r)=>{const m=new T3.Mesh(cylG,mat),d=S(q,p),l=L(d)||1e-6;m.position.set((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);m.scale.set(r,l,r);
    m.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),new T3.Vector3(d[0]/l,d[1]/l,d[2]/l));segs[id].inner.add(m);list.push(m);return m};
  const b=(id,list,mat,pos,sc,rot)=>put(id,list,new T3.Mesh(boxG,mat),pos,sc,rot);
  const mus=(id,key,pos,r,sideKey)=>{const m=e(id,muscles,new T3.MeshStandardMaterial({color:MUSC,roughness:.6,transparent:true,opacity:1}),pos,r);m.userData={key,side:sideKey,name:MN[key]};return m};
  const Lsg=id=>segs[id].len;
  // ---------- ESQUELETO ----------
  // pelvis (Y: caderas → ombligo)
  {const l=Lsg("pel");[1,-1].forEach(z=>{e("pel",bones,mats.bone,[-.005*k,l*.45,z*an.wHip*1.35],[.022*k,.075*k,.06*k]);e("pel",bones,mats.bone,[0,0,z*an.wHip],[.028*k,.028*k,.028*k])});
    e("pel",bones,mats.bone,[-.055*k,l*.35,0],[.022*k,.06*k,.035*k]);c("pel",bones,mats.bone,[.04*k,-.01*k,an.wHip*.9],[.04*k,-.01*k,-an.wHip*.9],.011*k)}
  // columna lumbar y dorsal (posterior), costillas, esternón, clavículas, escápulas
  const spine=(id,n,r)=>{const l=Lsg(id);for(let i=0;i<n;i++){const y=(i+.5)/n*l;e(id,bones,mats.bone,[-.05*k,y,0],[r*k,.45*l/n,r*k]);b(id,bones,mats.bone,[-.075*k,y,0],[.025*k,.3*l/n,.008*k])}};
  spine("lum",4,.021);spine("thr",7,.018);
  {const l=Lsg("thr");for(let i=0;i<8;i++){const t=i/7,y=l*(.08+.78*t),ry=.115*k*(1-.25*t*t)+.0,rz=(an.wSh*.82)*(1-.35*t*t);
      const m=put("thr",bones,new T3.Mesh(tor,mats.bone),[.005*k,y-.02*k*t,0],[.095*k*(1-.2*t),rz,1],[Math.PI/2,0,0]);m.scale.set(.095*k*(1-.2*t),rz,.12*k)}
    b("thr",bones,mats.bone,[.1*k,l*.55,0],[.012*k,l*.55,.03*k]);
    [1,-1].forEach(z=>{c("thr",bones,mats.bone,[.085*k,l*.95,z*.02*k],[.02*k,l-an.shDrop+.01*k,-z*an.wSh*.95],.007*k);
      e("thr",bones,mats.bone,[-.09*k,l*.7,-z*an.wSh*.55],[.012*k,.07*k,.05*k])})}
  // cuello y cráneo (Y: C7 → vértex)
  {const l=Lsg("head");for(let i=0;i<4;i++)e("head",bones,mats.bone,[-.01*k,l*(.05+.09*i),0],[.016*k,.014*k,.016*k]);
    e("head",bones,mats.bone,[.005*k,l*.68,0],[.085*k,.095*k,.075*k]);e("head",bones,mats.bone,[.05*k,l*.45,0],[.035*k,.03*k,.045*k])}
  // extremidades (Y hacia distal, X anterior, Z = afuera en el lado izquierdo)
  for(const s of["L","R"]){const zo=s=="L"?1:-1;
    const th="th"+s,sh="shk"+s,ft="ft"+s,ua="ua"+s,fa="fa"+s,hd="hd"+s;
    c(th,bones,mats.bone,[0,.03*k,0],[0,Lsg(th)-.02*k,0],.014*k);e(th,bones,mats.bone,[0,0,0],[.026*k,.026*k,.026*k]);
    e(th,bones,mats.bone,[-.005*k,Lsg(th)-.015*k,.018*k],[.022*k,.02*k,.02*k]);e(th,bones,mats.bone,[-.005*k,Lsg(th)-.015*k,-.018*k],[.022*k,.02*k,.02*k]);
    e(th,bones,mats.bone,[.03*k,Lsg(th),0],[.008*k,.022*k,.018*k]);                          // rótula
    c(sh,bones,mats.bone,[.005*k,.02*k,0],[.005*k,Lsg(sh)-.01*k,0],.012*k);c(sh,bones,mats.bone,[-.01*k,.03*k,zo*.022*k],[-.005*k,Lsg(sh)-.01*k,zo*.022*k],.006*k);
    e(sh,bones,mats.bone,[0,.01*k,0],[.024*k,.02*k,.03*k]);
    // pie: Y hacia los dedos
    e(ft,bones,mats.bone,[0,-.01*k,0],[.022*k,.03*k,.02*k]);for(let i=-2;i<=2;i++)c(ft,bones,mats.bone,[0,.02*k,i*.008*k],[0,Lsg(ft),i*.012*k],.0045*k);
    // brazo
    c(ua,bones,mats.bone,[0,.02*k,0],[0,Lsg(ua)-.015*k,0],.011*k);e(ua,bones,mats.bone,[0,0,0],[.024*k,.024*k,.024*k]);e(ua,bones,mats.bone,[0,Lsg(ua)-.01*k,0],[.016*k,.014*k,.024*k]);
    c(fa,bones,mats.bone,[0,.01*k,.01*k],[0,Lsg(fa),.012*k],.0075*k);c(fa,bones,mats.bone,[0,.0,-.01*k],[0,Lsg(fa),-.008*k],.007*k);
    b(hd,bones,mats.bone,[0,.02*k,0],[.012*k,.035*k,.04*k]);for(let i=-1.5;i<=1.5;i++)c(hd,bones,mats.bone,[0,.04*k,i*.011*k],[.0,Lsg(hd),i*.012*k],.004*k);
    // ---------- MÚSCULOS ----------
    const lt=Lsg(th),ls=Lsg(sh),lu=Lsg(ua),lf=Lsg(fa);
    mus(th,"quad",[.03*k,lt*.48,0],[.042*k,lt*.42,.048*k],s);
    mus(th,"ham",[-.032*k,lt*.52,0],[.036*k,lt*.4,.04*k],s);
    mus(th,"hadd",[.0,lt*.3,-zo*.035*k],[.03*k,lt*.3,.03*k],s);
    mus(sh,"pf",[-.035*k,ls*.3,0],[.03*k,ls*.28,.034*k],s);
    mus(sh,"df",[.022*k,ls*.38,zo*.012*k],[.014*k,ls*.3,.015*k],s);
    mus(ua,"delt",[0,lu*.12,zo*.012*k],[.04*k,.07*k,.04*k],s);
    mus(ua,"eflex",[.022*k,lu*.55,0],[.022*k,lu*.32,.022*k],s);
    mus(ua,"eext",[-.024*k,lu*.5,0],[.024*k,lu*.36,.026*k],s);
    mus(fa,"fore",[0,lf*.3,0],[.024*k,lf*.3,.028*k],s);
    // glúteos e ilíaco en la pelvis; dorsal y pectoral en el tórax
    const lp=Lsg("pel"),lr=Lsg("thr"),zt=-zo;   // en el tronco Z apunta a la derecha del cuerpo
    mus("pel","hext",[-.075*k,lp*.18,zt*an.wHip*1.05],[.045*k,.075*k,.06*k],s);
    mus("pel","habd",[-.01*k,lp*.42,zt*an.wHip*1.55],[.035*k,.05*k,.025*k],s);
    mus("pel","hflex",[.035*k,lp*.4,zt*.045*k],[.022*k,lp*.42,.022*k],s);
    mus("thr","shflex",[.085*k,lr*.72,zt*.075*k],[.025*k,.07*k,.075*k],s);
    mus("thr","shext",[-.06*k,lr*.4,zt*.11*k],[.035*k,lr*.38,.04*k],s);
    mus("lum","lext",[-.085*k,Lsg("lum")*.5,zt*.028*k],[.025*k,Lsg("lum")*.6,.022*k],s);
    mus("thr","text",[-.095*k,lr*.45,zt*.028*k],[.02*k,lr*.45,.02*k],s);
    mus("lum","latf",[.02*k,Lsg("lum")*.5,zt*.12*k],[.035*k,Lsg("lum")*.55,.02*k],s);
    mus("head","nflex",[.03*k,Lsg("head")*.2,zt*.028*k],[.012*k,Lsg("head")*.2,.012*k],s);
    mus("head","next",[-.045*k,Lsg("head")*.12,zt*.04*k],[.02*k,Lsg("head")*.2,.04*k],s)}
  // abdominales (línea media)
  mus("lum","abd",[.1*k,Lsg("lum")*.45,0],[.016*k,Lsg("lum")*.6,.05*k],"C");mus("pel","abd",[.085*k,Lsg("pel")*.65,0],[.014*k,Lsg("pel")*.35,.045*k],"C");
  mus("thr","abds",[.11*k,Lsg("thr")*.18,0],[.014*k,Lsg("thr")*.2,.05*k],"C");
  // ---------- PIEL ----------
  {const sk=mats.skin;
    e("pel",skins,sk,[-.005*k,Lsg("pel")*.45,0],[.095*k,Lsg("pel")*.7,an.wHip*2.1]);
    e("lum",skins,sk,[.0,Lsg("lum")*.5,0],[.09*k,Lsg("lum")*.75,.14*k]);
    e("thr",skins,sk,[0,Lsg("thr")*.5,0],[.11*k,Lsg("thr")*.62,an.wSh*.95]);
    c("head",skins,sk,[-.005*k,0,0],[-.005*k,Lsg("head")*.4,0],.04*k);e("head",skins,sk,[.01*k,Lsg("head")*.66,0],[.095*k,.11*k,.08*k]);
    for(const s of["L","R"]){const zo=s=="L"?1:-1;
      [["th",.075,.05],["shk",.048,.03],["ua",.045,.034],["fa",.034,.024]].forEach(([n,r0,r1])=>{const id=n+s,l=Lsg(id);const m=new T3.Mesh(new T3.CylinderGeometry(r1*k,r0*k,l,16),sk);m.position.set(0,l/2,0);segs[id].inner.add(m);skins.push(m);e(id,skins,sk,[0,0,0],[r0*k,r0*k,r0*k])});
      e("ft"+s,skins,sk,[.005*k,Lsg("ft"+s)*.45,0],[.03*k,Lsg("ft"+s)*.6,.04*k]);e("hd"+s,skins,sk,[0,Lsg("hd"+s)*.45,0],[.016*k,Lsg("hd"+s)*.55,.042*k]);
      e("ua"+s,skins,sk,[0,.0,zo*.01*k],[.05*k,.05*k,.05*k])}}
  let view="skin";
  function setView(v){view=v;skins.forEach(m=>m.visible=v=="skin");bones.forEach(m=>m.visible=v=="bone"||v=="both"||v=="musc");
    muscles.forEach(m=>{m.visible=v=="musc"||v=="both";m.material.opacity=v=="both"?.55:1;m.material.depthWrite=v!="both"})}
  setView("skin");
  // marco local de cada segmento
  function update(sk,groups){const latHip=N(S(sk.p.hipL,sk.p.hipR)),latSh=N(S(sk.p.shL,sk.p.shR));
    const m4=new T3.Matrix4();
    sk.seg.forEach(s=>{const sg=segs[s.id];if(!sg)return;const Y=N(S(s.q,s.p));const lat=/^(th|shk|ft|pel|lum)/.test(s.id)?latHip:latSh;
      let Xa;if(/^ft/.test(s.id))Xa=N(X(Y,lat));else{const sup=sg.limb?K(Y,-1):Y;Xa=X(lat,sup);if(L(Xa)<1e-6)Xa=[0,0,1];Xa=N(Xa);Xa=N(S(Xa,K(Y,D(Xa,Y))))}
      const Z=X(Xa,Y);m4.makeBasis(new T3.Vector3(...Xa),new T3.Vector3(...Y),new T3.Vector3(...Z));
      sg.g.position.set(...s.p);sg.g.quaternion.setFromRotationMatrix(m4)});
    if(groups){const ef={};groups.forEach(g=>ef[g.g]=g);
      muscles.forEach(m=>{const keys=GROUPS_OF[m.userData.key]||[m.userData.key];let v=0;
        keys.forEach(kk=>{const g=ef[kk];if(!g)return;const sd=m.userData.side;v=Math.max(v,sd=="C"?Math.max(g.C,g.L,g.R):(g[sd]||g.C||0))});
        m.userData.eff=v;m.material.color.copy(heat(v))})}}
  function heat(p){if(p<2)return new T3.Color(MUSC);const t=Math.min(1,p/70);
    return t<.5?new T3.Color(.35+t*1.1,.62+t*.15,.32-t*.4):new T3.Color(.92,.72-(t-.5)*1.25,.12)}
  return {group:root,setView,update,muscles,get view(){return view}}}
window.SIMANAT={build};
})();
