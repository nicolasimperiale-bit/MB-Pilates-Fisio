/* MB Pilates Fisio — Simulador genérico para el resto de los ejercicios.
   Parte del dibujo de cada ejercicio (ángulos de tronco, piernas y brazos), lo convierte en una postura 3D con las
   medidas reales del alumno, detecta los apoyos y los resortes según la máquina, y suma el movimiento principal.
   Es menos preciso que los ejercicios detallados: la postura y los apoyos son aproximados. */
(function(){
const {A,S,K,D,X,L,N,rot,build}=window.SIMM,E=window.SIME,APP=window.MBP,G=9.81,RF=E.RF,TW=E.TW;
const DETAILED=new Set(E.EXS.map(e=>e.id).concat(["shortboxflat"]));
// movimiento principal: cambios de ángulo (grados) del dibujo; sf0/sf = flexión de columna al inicio/final; pf = flexión plantar
const MOV={hundred:"lua:-12 rua:-12 sf0:25 sf:25",rollup:"T:100 sf0:40 sf:8 lua:150 lfa:150 rua:150 rfa:150",rollover:"T:-70 lt:-75 ls:-90 rt:-75 rs:-90 sf0:45 sf:10",
 legcircle:"lt:-30 ls:-30",rolling:"T:40 lt:40 ls:40 rt:40 rs:40 lua:40 lfa:40 rua:40 rfa:40 sf0:50 sf:50",dls:"lt:80 ls:-40 rt:80 rs:-40 lua:-130 lfa:-140 rua:-130 rfa:-140 sf0:30 sf:30",
 scissors:"lt:-85 ls:-85 rt:85 rs:85 sf0:30 sf:30",chestlift:"T:20 sf0:25 sf:0",deadbug:"lt:-50 ls:-30 lua:80 lfa:80",heelslide:"lt:-40 ls:40",breath:"",pelvictilt:"sf:10",
 bridge:"T:-30 lt:35 ls:20 rt:35 rs:20",spinestretch:"T:40 sf0:40 sf:0",openleg:"T:40 lt:40 ls:40 rt:40 rs:40 lua:40 lfa:40 rua:40 rfa:40 sf0:20 sf:20",corkscrew:"lt:-25 ls:-25 rt:-25 rs:-25",
 saw:"T:-15 sf:30",swan:"T:15 sf0:-30 sf:-15",slkick:"ls:35",dlkick:"T:-20 ls:-110 rs:-110 sf:-20",neckpull:"T:100 sf0:40 sf:5",sidekick:"rt:25 rs:25",clam:"rt:25",
 teaser:"T:45 lt:-35 ls:-35 rt:-35 rs:-35 sf0:15 sf:15",swimming:"lt:15 rt:-15 lua:-15 rua:15",legpullfront:"rt:25 rs:25",sidebend:"T:15 lt:15 ls:15 rt:15 rs:15",
 seal:"T:40 lt:40 ls:40 rt:40 rs:40 lua:40 lfa:40 rua:40 rfa:40 sf0:50 sf:50",spinetwist:"",birddog:"rt:-90 rua:90 rfa:90",catcow:"sf0:15 sf:-15",mermaidm:"T:-25",
 chestexp:"lua:-25 lfa:-25 rua:-25 rfa:-25",slfootwork:"lt:-20 ls:10",frogs:"lt:-35 ls:5 rt:-30 rs:10",shortspine:"T:-70 lt:-75 ls:-90 rt:-75 rs:-90 sf0:45 sf:10",
 longspine:"T:-70 lt:-60 ls:-60 rt:-60 rs:-60 sf0:40 sf:10",running:"lt:5 ls:5 rt:-5 rs:-5",stomachmassage:"lt:-20 ls:10 rt:-20 rs:10 sf0:30 sf:30",shortboxtwist:"T:20",
 downstretch:"T:-10 sf0:-15 sf:-25",upstretch:"T:20 lt:-10 rt:-10",armsupine:"lua:-85 lfa:-85 rua:-85 rfa:-85",swanbox:"T:25 sf:-20",pullstraps:"lua:-170 lfa:-170 rua:-170 rfa:-170 T:-10",
 backstroke:"lt:-40 ls:-40 rt:-40 rs:-40 lua:60 lfa:60 rua:60 rfa:60",semicircle:"T:-20 lt:20 ls:20",kneelarms:"lua:-40 lfa:-40 rua:-40 rfa:-40",lunge:"rt:20 rs:10",tendon:"T:20",
 feetstraps:"lt:-35 ls:-35 rt:-35 rs:-35",standingfoot:"rt:10 rs:10",jumpboard:"lt:45 ls:-30 rt:45 rs:-30",armarcs:"lua:60 lfa:60 rua:80 rfa:80",kneefolds:"rt:40 rs:50",
 kneestirs:"lt:-15 rt:-15",obliquecurl:"T:20 sf0:25 sf:0",rolldown:"T:30 sf0:30 sf:40",bookopening:"rua:60 rfa:60",dart:"T:-10 sf:-10",shell:"",
 standroll:"T:150 sf0:50 sf:0",heelraise:"pf:25",squat:"lt:-50 ls:30 rt:-50 rs:30 T:20",quadhover:"lt:5",thread:"rua:40 rfa:40 T:-10",slbridge:"T:-30 lt:35 ls:20",
 sideplankknee:"T:15",crisscross:"lt:-85 ls:-15 rt:85 rs:15 lua:-20 rua:20 sf0:30 sf:30",lowerlift:"lt:-35 ls:-35 rt:-35 rs:-35 sf0:25 sf:25",legpullback:"rt:40 rs:40",
 jackknife:"T:-88",pushup:"lua:-30 lfa:30 rua:-28 rfa:28",rocking:"T:20 lt:20 ls:20 rt:20 rs:20 lua:20 lfa:20 rua:20 rfa:20",aroaddbridge:"T:-30 lt:35 ls:20 rt:35 rs:20",
 arochest:"lfa:-20 rfa:-20",arosideleg:"rt:20 rs:20",arorollback:"T:30 sf0:30 sf:40",arooverhead:"lua:15 rua:-15",pbridge:"T:-25",pextension:"T:-20 sf:-15",
 pwallsquat:"lt:-50 ls:30 rt:-50 rs:30",ptoetaps:"lt:-40 ls:-20",pplank:"rt:10",pseated:"rt:-30 rs:-10",breaststroke:"lua:180 lfa:180 rua:180 rfa:180 T:10",tpull:"lua:20 rua:20",
 hamcurl:"ls:60 rs:60",sideover:"T:30",climbtree:"T:40 sf0:20 sf:40",boxarms:"lfa:-70 rfa:-70",horseback:"T:-20",sidelegpress:"lt:-25 ls:10",scooter:"rt:-40 rs:-20",
 coordination:"lt:-30 ls:-30 lua:-10 rua:-10 sf0:25 sf:25",frontsplits:"rt:-15 lt:15",footworkball:"lt:-25 ls:10 rt:-25 rs:10",rollbackbar:"T:30 sf0:20 sf:40",
 pushthrough:"T:-20 lua:30 rua:30 sf:30",armsprings:"lua:-80 lfa:-80 rua:-80 rfa:-80",towerex:"T:-60 lt:-60 ls:-60 rt:-60 rs:-60 sf0:30 sf:10",catstretcht:"sf:30",
 bridget:"T:-25",mermaidt:"T:-25",standarms:"lua:40 rua:40",swant:"T:20 sf:-20",chfootwork:"lt:-15 ls:-30 rt:-15 rs:-30",chslfoot:"lt:-15 ls:-30",chstepup:"lt:-20 ls:20",
 chstandpump:"rt:-20 rs:-10",chswan:"T:20 sf:-20",chmermaid:"T:20",chtriceps:"lfa:30 rfa:30",chtwist:"",hiphinge:"T:60",windshield:"",slteaser:"T:40 sf0:15 sf:15 rt:-30 rs:-30",
 sidekneel:"rt:20 rs:20",hipcircles:"lt:-30 ls:-30 rt:-30 rs:-30",arohundred:"lua:-12 rua:-12 sf0:25 sf:25",pdeadbug:"lt:-50 ls:-30 lua:80 lfa:80",prollout:"T:-10 lua:-30 lfa:-20",
 thighstretch:"T:-25",arabesque:"rt:20 rs:20",revknee:"T:10 lt:-20",snake:"T:15",star:"rt:25 rs:25",chpike:"T:-20",chteaser:"T:-40 lt:-20 sf0:15 sf:15",chcalf:"pf:25",
 chlunge:"rt:-20 rs:-10",chspinestretch:"T:30 sf0:40 sf:0",tsidelegs:"lt:20 ls:20",tbreathing:"T:-50 lt:-50 ls:-50 rt:-50 rs:-50",tteaser:"T:40 lt:-30 ls:-30 rt:-30 rs:-30 sf0:15 sf:15",
 tsquat:"lt:-50 ls:30 rt:-50 rs:30 T:10"};
// planos: F = el dibujo es el plano frontal (decúbito lateral, planchas laterales, flexión lateral); P = boca abajo o en cuadrupedia
const FRONTAL=new Set("sidekick clam arosideleg sidelegpress tsidelegs bookopening sideplankknee sidebend sidekneel star snake mermaidm mermaidt chmermaid standingfoot sideover".split(" "));
const SEATFWD=new Set("mermaidm mermaidt chmermaid".split(" "));
const PRONE=new Set("dart swimming swan swanbox pullstraps breaststroke tpull legpullfront pplank upstretch swant chswan pextension prollout pushup birddog catcow quadhover thread shell downstretch hamcurl slkick dlkick rocking".split(" "));
const ROTNOTE=new Set("spinetwist windshield shortboxtwist saw crisscross obliquecurl thread bookopening corkscrew snake chtwist".split(" "));
const parse=s=>Object.fromEntries((s||"").split(/\s+/).filter(Boolean).map(x=>{const [k,v]=x.split(":");return [k,+v]}));
const dir=a=>[Math.cos(a*Math.PI/180),0,Math.sin(a*Math.PI/180)];
// puntos del dibujo (mismas cuentas que la figura de la app)
function figPts(p,a){const [pr,hx,hy]=p,T=a.T,pt=(x,y,ang,l)=>[x+l*Math.cos(ang*Math.PI/180),y-l*Math.sin(ang*Math.PI/180)];
  const sh=pt(hx,hy,T,22),hd=pt(...sh,a.H==null?T:a.H,6.5),mid=pt(hx,hy,T,11);
  const lk=pt(hx,hy,a.lt,15),lf=pt(...lk,a.ls,15),rk=pt(hx,hy,a.rt,15),rf=pt(...rk,a.rs,15),le=pt(...sh,a.lua,11),lh=pt(...le,a.lfa,10),re=pt(...sh,a.rua,11),rh=pt(...re,a.rfa,10);
  return {HC:[hx,hy],XI:mid,C7:sh,head:hd,knL:lk,anL:lf,knR:rk,anR:rf,elL:le,haL:lh,elR:re,haR:rh}}
const SEG={HC:"pel",XI:"lum",C7:"thr",head:"head",knL:"thL",anL:"ftL",knR:"thR",anR:"ftR",elL:"uaL",haL:"hdL",elR:"uaR",haR:"hdR"};
const distSeg=(p,a,b)=>{const ab=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*ab[0]+(p[1]-a[1])*ab[1])/(ab[0]**2+ab[1]**2)));return Math.hypot(p[0]-a[0]-t*ab[0],p[1]-a[1]-t*ab[1])};
function classify(pr,fp){const out={};for(const [k,[x,y]] of Object.entries(fp)){let s=null;
  if(pr=="m"||pr=="s"){if(y>=54)s="floor"}
  else if(pr=="t"){if(y>=51&&x>4&&x<112)s="table"}
  else if(pr=="c"){if(distSeg([x,y],[62,55.5],[86,45])<4.5)s="pedal";else if(y>=30.5&&y<=38&&x>27&&x<65)s="seat";else if(y>=54)s="floor"}
  else{ if(Math.hypot(x-89.5,y-37)<7.5)s="bar";else if(pr=="rj"&&x>68&&x<82&&y>26&&y<56)s="board";
    else if(pr.startsWith("rbl")&&y>=34&&y<=43&&x>20&&x<78)s="box";else if(pr=="rb"&&y>=34&&y<=43&&x>30&&x<68)s="box";
    else if(y>=43&&y<=53&&x>18&&x<78)s="carriage";else if(y>=52&&(x>=92||x<=12))s="platform"}
  if(s)out[k]=s}return out}
const CH={x:f=>.75+(f-30)*.016,z:f=>(58-f)*.016};          // Chair: coordenadas del dibujo → metros
const TWX=f=>(f-6)*.0192;
function chairPedal(){return {a:[CH.x(62),0,CH.z(55.5)],b:[CH.x(86),0,CH.z(45)]}}

function makeGeneric(e){const id=e[0],P0=APP.POSE[id];if(!P0)return null;
  const pr=P0[0],mv=parse(MOV[id]),S0=P0[13],m=pr[0]=="r"?"R":pr=="t"?"T":pr=="c"?"C":"M";
  const base={T:P0[3],lt:P0[4],ls:P0[5],rt:P0[6],rs:P0[7],lua:P0[8],lfa:P0[9],rua:P0[10],rfa:P0[11],H:P0[12]};
  const at=t=>{const o={};for(const k in base)o[k]=base[k]==null?null:base[k]+(mv[k]||0)*t;o.sf=(mv.sf0||0)+((mv.sf!=null?mv.sf:(mv.sf0||0))-(mv.sf0||0))*t;o.pf=(mv.pf||0)*t;return o};
  const contacts0=classify(pr,figPts(P0,base));
  const set=m=="R"?["resortes","barra","tope"].concat(S0?["correas"]:[]).concat(pr.startsWith("rb")?["cajon"]:[]):m=="T"?["torre"]:m=="C"?["chair"]:[];
  const ex={id,n:e[1],m,gen:true,set,def:m=="R"?{rojo:1,azul:1}:{},gid:()=>id,rot:ROTNOTE.has(id),
    fases:["Posición inicial","Movimiento principal: "+e[4].toLowerCase(),"Posición final"],
    pose(an,c,t){const a=at(t),Td=dir(a.T);
      // eje izquierdo del cuerpo
      let lat;
      if(FRONTAL.has(id)){lat=N(X([0,1,0],Td))}
      else{const cand=[[0,1,0],[0,-1,0]];
        if(PRONE.has(id))lat=cand.find(l=>D(X(l,Td),[0,0,1])<0);
        else{const score=l=>{const th=dir(a.lt),sh=dir(a.ls),ua=dir(a.lua),fa=dir(a.lfa);const kn=D(X(th,sh),l),hp=-D(X(K(Td,-1),th),l),el=-D(X(ua,fa),l);
            return Math.abs(kn)>.2?kn:Math.abs(hp)>.2?hp:Math.abs(el)>.2?el:D(X(l,Td),[0,0,1])+.01*D(X(l,Td),[1,0,0])};
          lat=score(cand[0])>=score(cand[1])?cand[0]:cand[1]}}
      const ant=N(X(lat,Td));
      const d={pel:N(rot(Td,lat,-a.sf/2)),lum:Td,thr:N(rot(Td,lat,a.sf/2))};d.head=a.H==null?N(rot(d.thr,lat,a.sf/4)):dir(a.H);
      for(const s of["L","R"]){const lo=s.toLowerCase();let th=dir(a[lo+"t"]),sh=dir(a[lo+"s"]);
        if(SEATFWD.has(id)){th=ant;sh=pr=="c"?[0,0,-1]:N(A(ant,K(lat,s=="L"?.5:-.5)))}
        d["th"+s]=th;d["shk"+s]=sh;d["ft"+s]=N(rot(sh,lat,-90+15+a.pf));
        const ua=dir(a[lo+"ua"]),fa=dir(a[lo+"fa"]);d["ua"+s]=ua;d["fa"+s]=fa;d["hd"+s]=fa}
      let sk=build(an,[0,0,0],lat,d);
      // apoyos detectados en el dibujo → superficies reales
      const cls=classify(pr,figPts(P0,a)),off=k=>({HC:an.back,XI:an.back,C7:an.back,head:.08*an.H/1.7,anL:an.ankH,anR:an.ankH,knL:.05,knR:.05,elL:.03,elR:.03,haL:.02,haR:.02})[k];
      const P=k=>k=="head"?A(sk.p.C7,K(d.head,an.head*.55)):k=="haL"||k=="haR"?sk.p[k]:sk.p[k];
      const barZ=RF.zc+RF.fbH[c.barra||"media"],boxZ=RF.zc+RF.box[c.cajon||"baja"];
      const ped=chairPedal();
      const tgt=[];for(const [k,s] of Object.entries(cls)){const p=P(k);let z=null,x=null;
        if(s=="floor")z=0;else if(s=="carriage")z=RF.zc;else if(s=="box")z=boxZ;else if(s=="platform"){z=RF.platZ;x=Math.max(p[0],RF.plat[0]+.1)}
        else if(s=="table")z=TW.zt;else if(s=="seat")z=CH.z(34);else if(s=="bar"){z=barZ;x=RF.fbx}else if(s=="board"){x=RF.fbx-.05}
        else if(s=="pedal"){const q=A(ped.a,K(S(ped.b,ped.a),.7));z=q[2];x=q[0]}
        tgt.push({k,s,p,z:z==null?null:z+(s=="bar"||s=="board"||s=="pedal"?0:off(k)),x})}
      const zs=tgt.filter(q=>q.z!=null),xs=tgt.filter(q=>q.x!=null&&q.s!="platform");
      let tz=zs.length?zs.reduce((s,q)=>s+q.z-q.p[2],0)/zs.length:(m=="M"?.1:RF.zc)-Math.min(...Object.values(sk.p).map(p=>p[2]));
      let tx;
      if(xs.length)tx=xs.reduce((s,q)=>s+q.x-q.p[0],0)/xs.length;
      else if(m=="R"){const cc=tgt.filter(q=>q.s=="carriage"||q.s=="box");const plat=tgt.filter(q=>q.s=="platform");
        tx=plat.length?plat[0].x-plat[0].p[0]:cc.length?RF.cr0+.12-Math.min(...cc.map(q=>q.p[0])):1.2-sk.p.HC[0]}
      else if(m=="T")tx=1.0-(tgt.length?tgt.reduce((s,q)=>s+q.p[0],0)/tgt.length:sk.p.HC[0]);
      else if(m=="C"){const se=tgt.filter(q=>q.s=="seat");tx=se.length?1.0-se.reduce((s,q)=>s+q.p[0],0)/se.length:1.0-sk.p.HC[0]}
      else tx=1.2-sk.p.HC[0];
      let shift=[tx,0,tz];sk=build(an,shift,lat,d);
      const known=[],unk=[];let dd=0,F=0;
      const cpt=k=>{const p=P(k);return k=="HC"||k=="XI"||k=="C7"?A(p,K([0,0,1],-an.back)):p};
      const P2=k=>k=="head"?A(sk.p.C7,K(d.head,an.head*.55)):sk.p[k];
      const carr=Object.entries(cls).filter(([k,s])=>s=="carriage"||s=="box").map(([k])=>k);
      const fixed=Object.entries(cls).filter(([k,s])=>["bar","board","platform"].includes(s)).map(([k])=>k);
      if(m=="R"){
        if(S0&&!(this&&this.noStrap)){const ends=S0=="h"?["haL","haR"]:["anL","anR"],pl=s=>[RF.pulley[0],(s=="L"?1:-1)*RF.pulley[1],RF.pulley[2]];
          const key=an.H+"|"+an.M+"|"+(c.barra||"")+"|"+(c.cajon||"");if(!ex._ref||ex._ref.key!=key){const r0=ex.pose.call({noStrap:1},an,c,0);ex._ref={key,D:L(S(pl("L"),r0.sk.p[ends[0]]))}}
          const Ls=ex._ref.D-.04+({corta:-.08,media:0,larga:.08})[c.correas||"media"],H0=sk.p[ends[0]],P1=pl("L");
          const r=x=>L(S(P1,A(H0,[-x,0,0])))-Ls-x;if(r(0)>0){let lo=0,hi=RF.travel;for(let i=0;i<40;i++){const mm=(lo+hi)/2;if(r(mm)>0)lo=mm;else hi=mm}dd=lo}
          shift=A(shift,[-dd,0,0]);sk=build(an,shift,lat,d);F=E.springN(c,dd+E.preload(c.tope||2));
          if(dd>0)ends.forEach((k,i)=>{const s=i?"R":"L",p=sk.p[k];known.push({seg:(S0=="h"?"hd":"ft")+s,pt:p,F:K(N(S(pl(s),p)),F/2),name:"Correa "+s})})}
        else if(carr.length&&fixed.length){const minX=Math.min(...carr.map(k=>P2(k)[0]));dd=Math.max(0,Math.min(RF.travel,RF.cr0-minX+.10));F=E.springN(c,dd+E.preload(c.tope||2));
          carr.forEach(k=>known.push({seg:SEG[k],pt:cpt2(k),F:[F/carr.length,0,0],name:"Carro (resortes)"}))}}
      function cpt2(k){const p=P2(k);return k=="HC"||k=="XI"||k=="C7"?A(p,[0,0,-an.back]):p}
      if(m=="T"&&S0){const ends=S0=="h"?["haL","haR"]:["anL","anR"];ends.forEach((k,i)=>{const s=i?"R":"L",p=sk.p[k];const ax=p[0]<1?TWX(8.25):TWX(106.75);const anc=[ax,(s=="L"?1:-1)*.2,TW.zt+.845];
        const ext=L(S(anc,p))-TW.rest,v=(c.tkg&&c.tkg[c.tres||"liviano"])||E.DEF_TOWER[c.tres||"liviano"],kg=ext>0?v[0]+(v[1]-v[0])*Math.min(1.2,ext/TW.travel):0;F+=kg*G;
        known.push({seg:(S0=="h"?"hd":"ft")+s,pt:p,F:K(N(S(anc,p)),kg*G),name:"Resorte "+s,anchor:anc})})}
      // apoyos (reacciones a resolver)
      for(const [k,s] of Object.entries(cls)){const seg=SEG[k],p=cpt2(k);
        if(s=="bar")unk.push({seg,pt:p,dirs:k.startsWith("ha")?[{u:[1,0,0],w:1},{u:[0,1,0],w:2},{u:[0,0,1],w:1}]:[{u:[-1,0,0],push:true},{u:[0,0,1],w:20}],name:"Barra"});
        else if(s=="board")unk.push({seg,pt:p,dirs:[{u:[-1,0,0],push:true},{u:[0,0,1],w:20}],name:"Tabla de salto"});
        else if(s=="pedal"){const ch=E.DEF_CHAIR[c.chres||"liviano"],v=(c.ckg&&c.ckg[c.chres||"liviano"])||ch,kg=v[0]+(v[1]-v[0])*t,n=N([-(ped.b[2]-ped.a[2]),0,ped.b[0]-ped.a[0]]);
          const np=Object.values(cls).filter(x=>x=="pedal").length;F+=kg*G/np;known.push({seg,pt:p,F:K(n,kg*G/np),name:"Pedal (resortes)"});unk.push({seg,pt:p,dirs:[{u:n,push:true,w:200}],name:"Pedal a tope"})}
        else{const nm={floor:"Suelo",carriage:"Carro",box:"Cajón",platform:"Plataforma",table:"Camilla",seat:"Asiento"}[s];
          unk.push({seg,pt:p,dirs:[{u:[0,0,1],push:true},{u:[1,0,0],w:50},{u:[0,1,0],w:50}],name:nm})}}
      if(!unk.length)unk.push({seg:"pel",pt:A(sk.p.HC,[0,0,-an.back]),dirs:[{u:[0,0,1],push:true},{u:[1,0,0],w:50},{u:[0,1,0],w:50}],name:"Apoyo"});
      return {sk,known,unk,carriage:dd,springF:F,ropes:m=="R"&&!!S0&&S0=="h",tower:m=="T",box:pr.startsWith("rb")?(pr.startsWith("rbl")?"long":"short"):null,gen:true}}};
  return ex}
E.DEF_CHAIR={liviano:[4,9],pesado:[8,16]};
APP.EX.forEach(e=>{if(DETAILED.has(e[0]))return;const g=makeGeneric(e);if(g)E.EXS.push(g)});
})();
