"use strict";
{
/* ================= constantes ================= */
const UNITS={kg:{u:"g",f:1000},L:{u:"ml",f:1000},"pièce":{u:"pc",f:1}};
const A14=[["gluten","Gluten"],["crustaces","Crustacés"],["oeufs","Œufs"],["poisson","Poisson"],["arachides","Arachides"],["soja","Soja"],["lait","Lait"],["fruits","Fruits à coque"],["celeri","Céleri"],["moutarde","Moutarde"],["sesame","Sésame"],["sulfites","Sulfites"],["lupin","Lupin"],["mollusques","Mollusques"]];
const MOIS=["Janv.","Févr.","Mars","Avr.","Mai","Juin","Juil.","Août","Sept.","Oct.","Nov.","Déc."];
const QN={star:["Vedette","q-star","var(--green)"],horse:["Cheval de labour","q-horse","var(--saf)"],puzzle:["Énigme","q-puzzle","var(--red)"],dog:["Poids mort","q-dog","var(--grey)"]};
const TABS=[["plats","Plats"],["formules","Formules"],["preps","Préparations"],["ingredients","Ingrédients"],["rentab","Rentabilité"],["simu","Simulation"],["prix","Prix"],["commande","Commande"],["reel","Ventes réelles"],["carte","Carte"],["reglages","Réglages"]];
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const eur=(n,d=2)=>isFinite(n)?n.toLocaleString("fr-FR",{minimumFractionDigits:d,maximumFractionDigits:d})+" €":"–";
const eur0=n=>eur(n,0);
const pct=n=>isFinite(n)?(n*100).toLocaleString("fr-FR",{maximumFractionDigits:1})+" %":"–";
const nf=(n,d=0)=>isFinite(n)?n.toLocaleString("fr-FR",{maximumFractionDigits:d}):"–";
const today=()=>new Date().toISOString().slice(0,10);
const fdate=d=>{try{return new Date(d).toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"})}catch(e){return String(d)}};
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]/g,"");
const safeColor=c=>/^#[0-9a-f]{6}$/i.test(c||"")?c:"#c8341b";
const safeImg=u=>typeof u==="string"&&(/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u)||/^photo\.php\?id=[a-f0-9]{32}$/.test(u))?u:"";

/* ================= exemple ================= */
function example(){
  const I=[["Paleron de bœuf","kg",16.5,10,"Boucherie Martin",[],[["2026-06-02",15.2],["2026-09-01",15.8]],[["Metro",15.9]]],["Entrecôte","kg",32,8,"Boucherie Martin",[],[["2026-05-04",29.5]],[]],["Dos de cabillaud","kg",24,5,"Marée du Nord",["poisson"],[],[["Metro",26.5]]],["Suprême de volaille","kg",14,0,"Metro",[],[],[]],["Pommes de terre","kg",1.2,20,"Primeur Léon",[],[],[]],["Beurre doux","kg",11,0,"Metro",["lait"],[["2026-07-01",9.6]],[["Laiterie Duval",11.8]]],["Crème 35 %","L",5.2,0,"Metro",["lait"],[],[]],["Œufs","pièce",0.32,0,"Metro",["oeufs"],[],[]],["Farine","kg",0.9,0,"Metro",["gluten"],[],[]],["Sucre","kg",1.3,0,"Metro",[],[],[]],["Chocolat noir 70 %","kg",13,0,"Metro",["soja","lait"],[],[]],["Oignons","kg",1.4,15,"Primeur Léon",[],[],[]],["Carottes","kg",1.3,15,"Primeur Léon",[],[],[["Metro",1.1]]],["Vin rouge cuisine","L",4.5,0,"Cave Bertin",["sulfites"],[],[]],["Vin blanc cuisine","L",4.5,0,"Cave Bertin",["sulfites"],[],[]],["Mesclun","kg",9,10,"Primeur Léon",[],[],[]],["Chèvre frais","kg",15,0,"Metro",["lait"],[],[]],["Pain de campagne","kg",4.2,5,"Boulangerie Rivière",["gluten"],[],[]],["Gousse de vanille","pièce",2.4,0,"Metro",[],[],[]],["Champignons de Paris","kg",4.5,10,"Primeur Léon",[],[],[]],["Huile d'olive","L",9,0,"Metro",[],[],[]],["Échalotes","kg",4,15,"Primeur Léon",[],[],[]],["Citron","pièce",0.35,0,"Primeur Léon",[],[],[]],["Haricots verts","kg",5.5,10,"Primeur Léon",[],[],[]],["Moutarde de Dijon","kg",4.8,0,"Metro",["moutarde"],[],[]],["Vinaigre de vin","L",3,0,"Metro",["sulfites"],[],[]],["Vin rouge service","L",9.3,0,"Cave Bertin",["sulfites"],[],[]],["Café en grains","kg",22,0,"Torréfacteur Alma",[],[],[]],["Eau minérale 1 L","pièce",0.65,0,"Metro",[],[],[]]];
  const ing=I.map(([nom,unite,prix,perte,fournisseur,allergenes,h,alt])=>({id:uid(),nom,unite,prix,perte,fournisseur,allergenes,hist:h.map(([d,p])=>({d,p})),autres:alt.map(([nom,prix])=>({id:uid(),nom,prix}))}));
  const preps=[{id:uid(),nom:"Beurre blanc",unite:"kg",rendement:320,etapes:"Réduire échalotes et vin blanc à sec.\nAjouter la crème, porter à ébullition.\nMonter au beurre froid en parcelles hors du feu.",lignes:[]},{id:uid(),nom:"Vinaigrette maison",unite:"L",rendement:400,etapes:"Mélanger moutarde et vinaigre, monter à l'huile.",lignes:[]}];
  const f=n=>(ing.find(i=>i.nom===n)||preps.find(p=>p.nom===n)).id;
  const LN=L=>L.map(([n,q])=>({id:uid(),ing:f(n),qte:q}));
  preps[0].lignes=LN([["Beurre doux",250],["Échalotes",60],["Vin blanc cuisine",100],["Crème 35 %",50]]);
  preps[1].lignes=LN([["Huile d'olive",300],["Vinaigre de vin",100],["Moutarde de Dijon",30]]);
  const cats=[["c-ent","Entrées",0],["c-pla","Plats",0],["c-des","Desserts",0],["c-vin","Vins",1],["c-boi","Boissons",0]].map(([id,nom,a])=>({id,nom,alcool:!!a}));
  const D=[["Salade de chèvre chaud","c-ent",12,180,4,"Mesclun, toasts de chèvre, vinaigrette maison",[["Mesclun",60],["Chèvre frais",60],["Pain de campagne",40],["Vinaigrette maison",20]]],
  ["Œuf cocotte aux champignons","c-ent",9.5,110,5,"Crème, champignons de Paris, mouillettes",[["Œufs",2],["Crème 35 %",50],["Champignons de Paris",60],["Pain de campagne",30],["Beurre doux",10]]],
  ["Velouté de carottes","c-ent",8,60,3,"Carottes fondantes, crème légère",[["Carottes",200],["Oignons",40],["Crème 35 %",30],["Beurre doux",10]]],
  ["Bœuf bourguignon","c-pla",21,300,8,"Mijoté au vin rouge, pommes vapeur",[["Paleron de bœuf",250],["Vin rouge cuisine",150],["Carottes",80],["Oignons",50],["Champignons de Paris",50],["Pommes de terre",200],["Beurre doux",15]]],
  ["Entrecôte frites","c-pla",29,380,6,"300 g, frites maison, beurre d'échalote",[["Entrecôte",300],["Pommes de terre",300],["Huile d'olive",40],["Beurre doux",15],["Échalotes",20]]],
  ["Cabillaud beurre blanc","c-pla",24,110,9,"Haricots verts, citron",[["Dos de cabillaud",180],["Beurre blanc",50],["Haricots verts",150],["Citron",0.5]]],
  ["Volaille à la crème","c-pla",19,200,7,"Suprême, champignons, écrasé de pommes de terre",[["Suprême de volaille",220],["Crème 35 %",80],["Champignons de Paris",60],["Pommes de terre",200],["Beurre doux",15]]],
  ["Mousse au chocolat","c-des",8.5,220,3,"Chocolat noir 70 %",[["Chocolat noir 70 %",60],["Œufs",2],["Sucre",15]]],
  ["Crème brûlée","c-des",8,150,4,"À la vanille",[["Crème 35 %",120],["Œufs",2],["Sucre",25],["Gousse de vanille",0.25]]],
  ["Fondant au chocolat","c-des",9,80,5,"Cœur coulant",[["Chocolat noir 70 %",50],["Beurre doux",40],["Œufs",1],["Sucre",30],["Farine",15]]],
  ["Côtes-du-rhône, verre 12 cl","c-vin",6.5,900,0.5,"",[["Vin rouge service",120]]],
  ["Café","c-boi",2.5,800,1,"",[["Café en grains",8]]],
  ["Eau minérale 1 L","c-boi",5,400,0.3,"",[["Eau minérale 1 L",1]]]];
  const plats=D.map(([nom,cat,prix,ventes,temps,desc,L])=>({id:uid(),nom,cat,prix,ventes,temps,desc,carte:true,etapes:"",photo:"",lignes:LN(L)}));
  plats[3].etapes="Couper le paleron en cubes de 50 g, mariner une nuit dans le vin.\nSaisir la viande, ajouter la garniture aromatique.\nMouiller avec la marinade, cuire 3 h à frémissement.\nAjouter les champignons sautés 15 min avant la fin.";
  const P=n=>plats.find(p=>p.nom===n).id,ENT=["Salade de chèvre chaud","Œuf cocotte aux champignons","Velouté de carottes"].map(P);
  const formules=[{id:uid(),nom:"Formule midi",prix:19.5,ventes:300,desc:"Du lundi au vendredi",slots:[{id:uid(),cat:"c-ent",choix:[...ENT]},{id:uid(),cat:"c-pla",choix:[P("Bœuf bourguignon"),P("Volaille à la crème")]}]},
    {id:uid(),nom:"Menu du Comptoir",prix:33,ventes:120,desc:"",slots:[{id:uid(),cat:"c-ent",choix:[...ENT]},{id:uid(),cat:"c-pla",choix:[P("Bœuf bourguignon"),P("Cabillaud beurre blanc"),P("Volaille à la crème")]},{id:uid(),cat:"c-des",choix:[P("Mousse au chocolat"),P("Crème brûlée"),P("Fondant au chocolat")]}]}];
  return {v:2,exemple:true,
    settings:{id:"settings",nom:"Le Comptoir",tva:10,tvaAlcool:20,cible:30,couverts:1600,jours:26,taux:24,primeCible:62,cb:1.2,conso:0.4,arrondi:"0.5",saison:[80,85,95,100,105,110,115,70,105,105,100,130]},
    canaux:{id:"canaux",sp:85,em:10,li:5,maj:15,com:30},
    style:{id:"style",modele:"bistrot",couleur:"#c8341b",titre:"",sousTitre:"Cuisine de bistrot, produits de saison",pied:"Tous nos plats sont faits maison.",allerg:true,highlight:true,formules:true,logo:"",qr:""},
    categories:cats,
    charges:[["Loyer et charges locatives",4200,0],["Salaires cuisine (chargés)",11000,1],["Salaires salle (chargés)",10000,1],["Énergie (gaz, électricité, eau)",1600,0],["Assurances et banque",450,0],["Expert-comptable",350,0],["Entretien et petit matériel",600,0],["Communication",300,0],["Remboursement d'emprunt",1200,0]].map(([label,montant,p])=>({id:uid(),label,montant,personnel:!!p})),
    ingredients:ing,preparations:preps,plats,formules,
    reel:{id:"reel",jours:7,achats:0,stockDebut:0,stockFin:0,caReel:0,lignes:[]}};
}
function migrate(s){
  if(!s||typeof s!=="object")return example();
  if(s.v===2)return s;
  const map={"Entrées":"c-ent","Plats":"c-pla","Desserts":"c-des","Boissons":"c-boi"},ex=example();
  return {v:2,exemple:!!s.exemple,settings:Object.assign({},ex.settings,s.settings||{},{id:"settings"}),canaux:ex.canaux,style:ex.style,
    categories:[["c-ent","Entrées"],["c-pla","Plats"],["c-des","Desserts"],["c-boi","Boissons"]].map(([id,nom])=>({id,nom,alcool:false})),
    charges:(s.charges||[]).map(c=>({id:c.id||uid(),label:c.label,montant:c.montant,personnel:/salaire/i.test(c.label||"")})),
    ingredients:(s.ingredients||[]).map(i=>Object.assign({fournisseur:"",allergenes:[],hist:[],autres:[]},i)),preparations:[],
    plats:(s.plats||[]).map(p=>Object.assign({temps:0,carte:true,etapes:"",photo:""},p,{cat:map[p.cat]||"c-pla",lignes:(p.lignes||[]).map(l=>({id:uid(),ing:l.ing,qte:l.qte}))})),
    formules:[],reel:ex.reel};
}

/* ================= état ================= */
let S=example(),hist=[],softSnap=null,lastSaved="",saveT=null,saving=false,again=false,RO=false,remote=null;
const UI={id:"ui",tab:"plats",catF:"c-pla",sel:null,selPrep:null,openIng:null,n:10,cmdJours:7,secu:10,vname:"",cmp:null,reelText:""};
const SIM={id:"sim",prix:0,prixAbs:0,couv:0,mat:0,sal:0,fixes:0};
const ID0={prix:1,prixAbs:0,couv:1,mat:1,sal:1,fixes:0};
let G=ID0,VERSIONS=[];
try{const t=localStorage.getItem("cm-tab");if(t&&TABS.some(x=>x[0]===t))UI.tab=t}catch(e){}
const simMod=()=>({prix:1+SIM.prix/100,prixAbs:SIM.prixAbs,couv:1+SIM.couv/100,mat:1+SIM.mat/100,sal:1+SIM.sal/100,fixes:SIM.fixes});
function withSim(m,fn){const o=G;G=m;try{return fn()}finally{G=o}}
function withState(st,fn){const o=S;S=st;try{return fn()}finally{S=o}}

/* ================= calculs ================= */
const ING=id=>S.ingredients.find(i=>i.id===id),PREP=id=>S.preparations.find(p=>p.id===id),CAT=id=>S.categories.find(c=>c.id===id),PLAT=id=>S.plats.find(p=>p.id===id);
const refOf=id=>ING(id)||PREP(id);
const unitOf=r=>UNITS[r?.unite]||UNITS.kg;
const ingUnitCost=i=>num(i.prix)/Math.max(.05,1-num(i.perte)/100)*G.mat;
function prepUnitCost(p,d=0){if(d>6)return 0;const tot=p.lignes.reduce((a,l)=>a+lineCost(l,d+1),0),r=num(p.rendement)/unitOf(p).f;return r?tot/r:0}
function lineCost(l,d=0){const r=refOf(l.ing);if(!r)return 0;const base=num(l.qte)/unitOf(r).f;return base*(ING(l.ing)?ingUnitCost(r):prepUnitCost(r,d))}
function allergOf(lines,d=0){const s=new Set();if(d>6)return s;for(const l of lines){const i=ING(l.ing);if(i)(i.allergenes||[]).forEach(a=>s.add(a));const p=PREP(l.ing);if(p)allergOf(p.lignes,d+1).forEach(a=>s.add(a))}return s}
const allergList=lines=>{const s=allergOf(lines);return A14.filter(a=>s.has(a[0]))};
const tvaOf=catId=>(CAT(catId)?.alcool?num(S.settings.tvaAlcool):num(S.settings.tva))/100;
function roundPsy(x,mode=S.settings.arrondi){if(!isFinite(x)||x<=0)return 0;x-=1e-9;if(mode==="0.9")return Math.ceil(x-.9)+.9;if(mode==="1")return Math.ceil(x);if(mode==="0.1")return Math.ceil(x*10)/10;return Math.ceil(x*2)/2}
function conform(x,mode=S.settings.arrondi){const c=Math.round(x*100);return mode==="0.9"?c%100===90:mode==="1"?c%100===0:mode==="0.1"?c%10===0:c%50===0}
function formAlloc(){const m={};for(const f of S.formules)for(const sl of f.slots){const ch=sl.choix.map(PLAT).filter(Boolean),w=ch.reduce((a,p)=>a+num(p.ventes)+1,0);for(const p of ch)m[p.id]=(m[p.id]||0)+num(f.ventes)*(num(p.ventes)+1)/w}return m}
function calc(p,FA){FA=FA||formAlloc();const s=S.settings,c=S.canaux,t=tvaOf(p.cat);
  const cout=p.lignes.reduce((a,l)=>a+lineCost(l),0),prix=Math.max(0,num(p.prix)*G.prix+G.prixAbs),ht=prix/(1+t);
  const sp=num(c.sp)/100,em=num(c.em)/100,li=num(c.li)/100,maj=num(c.maj)/100,tot=(sp+em+li)||1;
  const htEff=ht*(sp+em+li*(1+maj))/tot,commission=ht*(1+maj)*li*num(c.com)/100/tot,cb=htEff*(1+t)*num(s.cb)/100;
  const mo=num(p.temps)/60*num(s.taux)*G.sal,vC=num(p.ventes)*G.couv,vF=(FA[p.id]||0)*G.couv,cible=num(s.cible)/100||.3;
  return {cout,prix,ht,htEff,commission,cb,variable:commission+cb,mo,marge:ht-cout,complet:cout+mo+commission+cb,nette:htEff-cout-mo-commission-cb,fc:ht?cout/ht:NaN,coef:cout?prix/cout:NaN,conseil:roundPsy(cout/cible*(1+t)),vC,vF,v:vC+vF}}
function calcF(f){const t=num(S.settings.tva)/100;let cout=0,valeur=0,mo=0;
  for(const sl of f.slots){const ch=sl.choix.map(PLAT).filter(Boolean);if(!ch.length)continue;const w=ch.reduce((a,p)=>a+num(p.ventes)+1,0);for(const p of ch){const k=calc(p,{}),ww=(num(p.ventes)+1)/w;cout+=k.cout*ww;valeur+=k.prix*ww;mo+=k.mo*ww}}
  const prix=Math.max(0,num(f.prix)*G.prix+G.prixAbs),ht=prix/(1+t),cb=prix*num(S.settings.cb)/100,v=num(f.ventes)*G.couv;
  return {cout,prix,ht,cb,mo,marge:ht-cout,fc:ht?cout/ht:NaN,valeur,remise:valeur?1-prix/valeur:0,margeCarte:valeur/(1+t)-cout,v}}
function totals(){const FA=formAlloc(),s=S.settings;let ca=0,mat=0,cbT=0,comT=0;
  for(const p of S.plats){const k=calc(p,FA);ca+=k.htEff*k.vC;mat+=k.cout*k.vC;cbT+=k.cb*k.vC;comT+=k.commission*k.vC}
  for(const f of S.formules){const k=calcF(f);ca+=k.ht*k.v;mat+=k.cout*k.v;cbT+=k.cb*k.v}
  const couv=num(s.couverts)*G.couv,conso=num(s.conso)*couv,vari=cbT+comT+conso;
  const sal=S.charges.filter(c=>c.personnel).reduce((a,c)=>a+num(c.montant),0)*G.sal,autres=S.charges.filter(c=>!c.personnel).reduce((a,c)=>a+num(c.montant),0)+G.fixes,fixes=sal+autres;
  const mcv=ca-mat-vari,taux=ca?mcv/ca:0,seuil=taux>0?fixes/taux:NaN,ticket=couv?ca/couv:NaN,jours=num(s.jours)||26;
  return {ca,mat,marge:ca-mat,cbT,comT,conso,vari,mcv,taux,sal,autres,fixes,res:mcv-fixes,fc:ca?mat/ca:NaN,prime:ca?(mat+sal)/ca:NaN,seuil,ticket,couv,jours,seuilCouv:ticket?seuil/ticket:NaN,fixeCouv:couv?fixes/couv:NaN}}
function classify(list){const FA=formAlloc(),cs=list.map(p=>[p,calc(p,FA)]),n=cs.length,tot=cs.reduce((a,[,c])=>a+c.v,0);if(!n||!tot)return{map:{},popT:0,mT:0,cs};
  const popT=tot/n*.7,mT=cs.reduce((a,[,c])=>a+c.marge*c.v,0)/tot,map={};
  for(const [p,c] of cs){const hp=c.v>=popT,hm=c.marge>=mT;map[p.id]=hp&&hm?"star":hp?"horse":hm?"puzzle":"dog"}return{map,popT,mT,cs}}
function classAll(){const m={};for(const c of S.categories)Object.assign(m,classify(S.plats.filter(p=>p.cat===c.id)).map);return m}
function expand(lines,mult,acc,d=0){if(d>6)return acc;for(const l of lines){const r=refOf(l.ing);if(!r)continue;const base=num(l.qte)/unitOf(r).f*mult;
  if(ING(l.ing))acc[r.id]=(acc[r.id]||0)+base/Math.max(.05,1-num(r.perte)/100);else{const rb=num(r.rendement)/unitOf(r).f;if(rb)expand(r.lignes,base/rb,acc,d+1)}}return acc}
function consumption(days){const FA=formAlloc(),j=num(S.settings.jours)||26,acc={};for(const p of S.plats)expand(p.lignes,(num(p.ventes)+(FA[p.id]||0))*days/j,acc);return acc}
const fmtQ=(q,u)=>u==="kg"?(q>=1?nf(q,2)+" kg":nf(q*1000)+" g"):u==="L"?(q>=1?nf(q,2)+" L":nf(q*1000)+" ml"):nf(q,q<10?2:0)+" pc";

/* ================= helpers d'UI ================= */
let CALC={};
const C=(id,fn)=>{CALC[id]=fn;return `<span id="${id}" class="calc"></span>`};
const I=(o,k,ty="text",a="")=>`<input data-o="${o.id}" data-k="${k}" type="${ty}"${ty==="number"?' step="any"':""} value="${esc(o[k]??"")}" ${a}>`;
const CK=(o,k,a="")=>`<input type="checkbox" data-o="${o.id}" data-k="${k}"${o[k]?" checked":""} ${a}>`;
const SEL=(o,k,opts,a="")=>`<select data-o="${o.id}" data-k="${k}" ${a}>${opts.map(([v,l])=>`<option value="${esc(v)}"${String(o[k])===String(v)?" selected":""}>${esc(l)}</option>`).join("")}</select>`;
const TA=(o,k,rows=5)=>`<textarea data-o="${o.id}" data-k="${k}" rows="${rows}">${esc(o[k]||"")}</textarea>`;
const L=(label,ctrl,a="")=>`<label ${a}>${label}${ctrl}</label>`;
const B=(a,txt,id="",cls="btn",x="")=>`<button class="${cls}" data-a="${a}" data-id="${esc(id)}" ${x}>${txt}</button>`;
const BOX=(v,l,c="")=>`<div><b class="${c}">${v}</b><span>${l}</span></div>`;
const catOpts=()=>S.categories.map(c=>[c.id,c.nom]);
const QP=q=>{const x=QN[q]||QN.dog;return `<span class="pill ${x[1]}">${x[0]}</span>`};
const allergTxt=lines=>{const a=allergList(lines);return a.length?a.map(x=>x[1]).join(", "):"aucun déclaré"};
const EMPTY=t=>`<div class="empty">${t}</div>`;
const usedIn=id=>[...S.plats,...S.preparations].filter(x=>x.lignes.some(l=>l.ing===id));

/* ================= vues ================= */
const V={};
V.plats=()=>{const cats=S.categories.filter(c=>S.plats.some(p=>p.cat===c.id));if(!cats.some(c=>c.id===UI.catF))UI.catF=(cats.find(c=>/plat/i.test(c.nom))||cats[0])?.id;
  return `<div class="grid2"><div class="panel"><div class="row between"><h2>Ingénierie · ${esc(CAT(UI.catF)?.nom||"")}</h2>${cats.length?SEL(UI,"catF",cats.map(c=>[c.id,c.nom]),'data-r style="width:auto"'):""}</div>
  <div class="note" style="margin-top:4px">Popularité (ventes à la carte + en formule) × marge brute, catégorie par catégorie. Cliquez une pastille pour ouvrir sa fiche.</div>
  <div class="fig" id="mx"></div>
  <div class="legend"><div><span class="sw" style="background:var(--green)"></span><span><b>Vedettes</b> · populaires et rentables : à garder et mettre en avant</span></div><div><span class="sw" style="background:var(--saf)"></span><span><b>Chevaux de labour</b> · populaires, marge faible : revoir portion, recette ou prix</span></div><div><span class="sw" style="background:var(--red)"></span><span><b>Énigmes</b> · rentables, peu vendues : mieux placer, renommer, faire suggérer</span></div><div><span class="sw" style="background:var(--grey)"></span><span><b>Poids morts</b> · ni vendus ni rentables : retirer ou retravailler</span></div></div></div>
  <div class="panel"><div class="row between"><h2>Plats</h2>${B("addDish","+ Nouveau plat","","btn pri")}</div>${C("dishList",dishList)}</div></div>
  <div class="panel" style="margin-top:24px" id="editor">${dishEditor()}</div>`};
function dishList(){const qm=classAll(),FA=formAlloc(),cible=num(S.settings.cible)/100;let h=`<div class="scroll" style="margin-top:8px"><table><thead><tr><th>Plat</th><th>Prix</th><th>Coût</th><th>Food c.</th><th>Marge</th><th class="hide-s">Ventes</th><th>Classe</th></tr></thead><tbody>`;
  for(const cat of S.categories){const l=S.plats.filter(p=>p.cat===cat.id);if(!l.length)continue;h+=`<tr class="cat"><td colspan="7">${esc(cat.nom)}</td></tr>`;
    for(const p of l){const c=calc(p,FA);h+=`<tr class="click${p.id===UI.sel?" sel":""}" data-a="selDish" data-id="${p.id}"><td>${esc(p.nom)||"<i>Sans nom</i>"}${p.carte===false?'<span class="tag">masqué</span>':""}</td><td>${eur(c.prix)}</td><td>${eur(c.cout)}</td><td class="${c.fc>cible+.05?"neg":c.fc<=cible?"pos":""}">${pct(c.fc)}</td><td>${eur(c.marge)}</td><td class="hide-s">${nf(c.v)}</td><td>${QP(qm[p.id])}</td></tr>`}}
  if(!S.plats.length)h+=`<tr><td colspan="7">${EMPTY("Pas encore de plat. Ajoutez vos ingrédients, puis créez un plat.")}</td></tr>`;return h+"</tbody></table></div>"}
function linesEditor(o){const ings=[...S.ingredients].sort((a,b)=>a.nom.localeCompare(b.nom)),preps=S.preparations.filter(x=>x.id!==o.id);
  const op=(i,v)=>`<option value="${i.id}"${i.id===v?" selected":""}>${esc(i.nom)}</option>`;
  const opts=v=>`<option value="">Choisir…</option><optgroup label="Ingrédients">${ings.map(i=>op(i,v)).join("")}</optgroup>${preps.length?`<optgroup label="Préparations maison">${preps.map(i=>op(i,v)).join("")}</optgroup>`:""}`;
  return `<div class="scroll"><table class="recipe" style="margin-top:8px"><thead><tr><th>Ingrédient ou préparation</th><th>Quantité</th><th>Coût</th><th></th></tr></thead><tbody>
  ${o.lignes.map(l=>{const r=refOf(l.ing);return `<tr><td><select data-o="${l.id}" data-k="ing" data-r>${opts(l.ing)}</select></td><td><div class="qty">${I(l,"qte","number",'class="q" min="0"')}<span class="note">${r?unitOf(r).u:""}</span></div></td><td>${C("lc"+l.id,()=>eur(lineCost(l)))}</td><td>${B("delLine","×",o.id+"|"+l.id,"btn x",'aria-label="Retirer"')}</td></tr>`}).join("")||`<tr><td colspan="4">${EMPTY("Aucune ligne.")}</td></tr>`}
  </tbody></table></div><div class="row" style="margin-top:10px">${B("addLine","+ Ligne",o.id,"btn",S.ingredients.length?"":"disabled")}<span class="note">En grammes (produits au kg), millilitres (au litre) ou pièces.</span></div>`}
function dishEditor(){const p=PLAT(UI.sel);if(!p)return EMPTY("Sélectionnez un plat dans la liste ou la matrice pour ouvrir sa fiche technique.");
  return `<div class="row between"><h2>Fiche technique</h2><div class="row">${B("dupDish","Dupliquer",p.id,"btn ghost")}${B("delDish","Supprimer",p.id,"btn ghost")}</div></div>
  <div class="grid2" style="margin-top:14px"><div>
    <div class="fields">${L("Nom du plat",I(p,"nom"),'class="full"')}${L("Catégorie",SEL(p,"cat",catOpts(),"data-r"))}${L("Prix de vente TTC (€)",I(p,"prix","number",'min="0"'))}${L("Ventes à la carte / mois",I(p,"ventes","number",'min="0"'))}${L("Main-d'œuvre (min / portion)",I(p,"temps","number",'min="0"'))}${L("Description sur la carte",I(p,"desc"),'class="full"')}<label class="ck full">${CK(p,"carte")} Afficher sur la carte</label></div>
    ${C("figs",()=>dishFigures(p))}</div>
  <div><h3>Composition d'une portion</h3>${linesEditor(p)}</div></div>
  <h3 style="margin-top:26px">Fiche cuisine</h3>
  <div class="grid2" style="margin-top:10px"><div>${L("Nombre de portions à produire",I(UI,"n","number",'min="1" style="max-width:10em" data-free'))}${C("scaled",()=>scaledTable(p,num(UI.n)||1))}</div>
  <div>${L("Étapes de préparation (une par ligne)",TA(p,"etapes",7))}${photoBox(p)}<div class="row" style="margin-top:12px">${B("dlFiche","Télécharger la fiche cuisine",p.id,"btn","data-free")}<span class="note">Fichier HTML à ouvrir, puis imprimer ou enregistrer en PDF.</span></div></div></div>`}
function dishFigures(p){const c=calc(p),cible=num(S.settings.cible)/100,q=classAll()[p.id],t=totals();
  const tips={star:"Plat moteur : ne touchez pas à la recette, placez-le en haut à droite de la carte ou en encadré.",horse:"Il se vend bien mais rapporte peu : réduisez légèrement la portion, remplacez un ingrédient cher ou montez le prix de 0,50 à 1 €.",puzzle:"Il rapporte bien mais se vend peu : soignez son nom et sa description, mettez-le en avant, faites-le proposer par la salle.",dog:"Il pèse sur la carte : retravaillez-le complètement ou retirez-le pour simplifier la production."};
  let adv=`<b>${(QN[q]||QN.dog)[0]}.</b> ${tips[q]||tips.dog}`;
  if(c.cout&&Math.abs(c.conseil-num(p.prix))>=.1)adv+=` Pour viser ${pct(cible)} de food cost, le prix arrondi serait de <b>${eur(c.conseil)}</b>. ${B("applyPrice","Appliquer ce prix",p.id,"btn sm")}`;
  return `<div class="sum">${BOX(eur(c.cout),"Coût matière / portion")}${BOX(pct(c.fc),"Food cost (sur HT)",c.fc<=cible?"pos":"neg")}${BOX(eur(c.marge),"Marge brute / portion")}${BOX(isFinite(c.coef)?nf(c.coef,2):"–","Coefficient (TTC / coût)")}${BOX(eur(c.mo),"Main-d'œuvre / portion")}${BOX(eur(c.complet),"Coût complet (matière, main-d'œuvre, frais variables)")}${BOX(eur(c.nette),"Marge après ces coûts",c.nette>=0?"pos":"neg")}${BOX(eur0(c.marge*c.v),`Marge brute / mois · ${nf(c.v)} ventes dont ${nf(c.vF)} en formule`)}</div>
  <p class="note" style="margin-top:10px"><b>Allergènes :</b> ${esc(allergTxt(p.lignes))}. Charges fixes : ${eur(t.fixeCouv)} par couvert, à couvrir par l'ensemble du repas.</p><div class="advice">${adv}</div>`}
function scaledTable(p,n){let rows="";const add=(lines,mult,ind,d=0)=>{if(d>6)return;for(const l of lines){const r=refOf(l.ing);if(!r)continue;const base=num(l.qte)/unitOf(r).f*mult,pad=`style="padding-left:${6+ind*18}px"`;
    if(ING(l.ing))rows+=`<tr><td ${pad}>${esc(r.nom)}</td><td>${fmtQ(base,r.unite)}</td><td class="hide-s">${num(r.perte)?fmtQ(base/(1-num(r.perte)/100),r.unite):"–"}</td></tr>`;
    else{rows+=`<tr><td ${pad}><b>${esc(r.nom)}</b> <span class="tag">préparation</span></td><td><b>${fmtQ(base,r.unite)}</b></td><td class="hide-s"></td></tr>`;const rb=num(r.rendement)/unitOf(r).f;if(rb)add(r.lignes,base/rb,ind+1,d+1)}}};
  add(p.lignes,n,0);return `<div class="scroll" style="margin-top:8px"><table><thead><tr><th>Pour ${nf(n)} portion${n>1?"s":""}</th><th>Net</th><th class="hide-s">Brut à sortir</th></tr></thead><tbody>${rows||`<tr><td colspan="3">${EMPTY("Aucun ingrédient.")}</td></tr>`}</tbody></table></div><p class="note">Coût matière du lot : ${eur(calc(p).cout*n)}.</p>`}
function photoBox(p){const src=safeImg(p.photo);if(RO)return src?`<img class="photo" src="${esc(src)}" alt="Dressage : ${esc(p.nom)}">`:"";
  return `<div style="margin-top:12px"><label>Photo du dressage</label>${src?`<img class="photo" src="${esc(src)}" alt="Dressage : ${esc(p.nom)}"><div class="row" style="margin-top:6px">${B("delPhoto","Retirer la photo",p.id,"btn sm ghost")}</div>`:`<input type="file" accept="image/*" data-up="photo" data-id="${p.id}" style="margin-top:4px">`}</div>`}

V.formules=()=>`<div class="row between"><div><h2>Formules et menus</h2><p class="note">Le coût d'une formule est la moyenne des plats proposés, pondérée par leurs ventes. Les ventes en formule comptent dans la popularité de chaque plat.</p></div>${B("addForm","+ Nouvelle formule","","btn pri")}</div>`+
  (S.formules.length?S.formules.map(f=>`<div class="panel" style="margin-top:16px"><div class="fields">${L("Nom",I(f,"nom"))}${L("Prix TTC (€)",I(f,"prix","number",'min="0"'))}${L("Ventes / mois",I(f,"ventes","number",'min="0"'))}${L("Précision sur la carte",I(f,"desc"))}</div>
  <div class="grid2" style="margin-top:14px"><div>${f.slots.map((sl,i)=>`<div class="slot"><div class="row between"><b>Choix ${i+1}</b><div class="row">${SEL(sl,"cat",catOpts(),'data-r style="width:auto"')}${B("delSlot","×",f.id+"|"+sl.id,"btn x",'aria-label="Retirer ce choix"')}</div></div><div class="chips">${S.plats.filter(p=>p.cat===sl.cat).map(p=>`<label class="chip"><input type="checkbox" data-o="${sl.id}" data-k="choix" data-v="${p.id}"${sl.choix.includes(p.id)?" checked":""}> ${esc(p.nom)}</label>`).join("")||'<span class="note">Aucun plat dans cette catégorie.</span>'}</div></div>`).join("")}${B("addSlot","+ Ajouter un choix",f.id)}</div>
  <div>${C("fm"+f.id,()=>formFigures(f))}</div></div><div class="row" style="margin-top:12px">${B("delForm","Supprimer la formule",f.id,"btn ghost")}</div></div>`).join(""):`<div class="panel" style="margin-top:16px">${EMPTY("Aucune formule. Créez par exemple une formule midi entrée + plat.")}</div>`);
function formFigures(f){const k=calcF(f),cible=num(S.settings.cible)/100,d=k.margeCarte-k.marge;
  let a=k.valeur?`Le client économise ${pct(k.remise)} par rapport à la carte (${eur(k.valeur)}).`:"Cochez des plats pour calculer la formule.";
  if(k.valeur)a+=d>0?` Avec les mêmes plats à la carte, il vous laisserait ${eur(k.margeCarte)} de marge brute au lieu de ${eur(k.marge)} : la formule vous coûte ${eur(d)} par client, à compenser par le volume ou un meilleur remplissage.`:" La formule rapporte autant ou plus que la carte.";
  return `<div class="sum" style="margin-top:0">${BOX(eur(k.cout),"Coût matière moyen")}${BOX(pct(k.fc),"Food cost",k.fc<=cible?"pos":"neg")}${BOX(eur(k.marge),"Marge brute / formule")}${BOX(eur0(k.marge*k.v),"Marge brute / mois")}${BOX(eur(k.mo),"Main-d'œuvre / formule")}${BOX(eur(k.valeur),"Valeur à la carte")}</div><div class="advice${d>2?" bad":""}">${a}</div>`}

V.preps=()=>{const p=PREP(UI.selPrep)||S.preparations[0];if(p)UI.selPrep=p.id;
  return `<div class="grid2 side"><div class="panel"><div class="row between"><h2>Préparations</h2>${B("addPrep","+ Préparation","","btn pri")}</div><p class="note">Fonds, sauces, pâtes, vinaigrettes : décrivez-les une fois avec leur rendement, puis utilisez-les dans les plats comme un ingrédient.</p>
  ${C("prepList",prepList)}</div><div class="panel">${p?prepEditor(p):EMPTY("Aucune préparation.")}</div></div>`};
function prepList(){return S.preparations.length?`<div class="scroll"><table><thead><tr><th>Préparation</th><th>Coût</th><th>Utilisée</th></tr></thead><tbody>${S.preparations.map(p=>`<tr class="click${p.id===UI.selPrep?" sel":""}" data-a="selPrep" data-id="${p.id}"><td>${esc(p.nom)||"<i>Sans nom</i>"}</td><td>${eur(prepUnitCost(p))}/${esc(p.unite)}</td><td>${usedIn(p.id).length}×</td></tr>`).join("")}</tbody></table></div>`:EMPTY("Aucune préparation.")}
function prepEditor(p){return `<div class="row between"><h2>Fiche de la préparation</h2>${B("delPrep","Supprimer",p.id,"btn ghost")}</div>
  <div class="fields" style="margin-top:12px">${L("Nom",I(p,"nom"),'class="full"')}${L("Unité de la préparation",SEL(p,"unite",Object.keys(UNITS).map(u=>[u,u]),"data-r"))}${L(`Quantité obtenue (${unitOf(p).u})`,I(p,"rendement","number",'min="0"'))}</div>
  <h3 style="margin-top:18px">Ingrédients du lot</h3>${linesEditor(p)}${C("prepFig",()=>{const tot=p.lignes.reduce((a,l)=>a+lineCost(l),0),u=usedIn(p.id);return `<div class="sum">${BOX(eur(tot),"Coût du lot")}${BOX(eur(prepUnitCost(p)),"Coût par "+esc(p.unite))}${BOX(nf(u.length),"Recettes qui l'utilisent")}</div><p class="note">Allergènes : ${esc(allergTxt(p.lignes))}.${u.length?" Utilisée dans : "+u.map(x=>esc(x.nom)).join(", ")+".":""}</p>`})}
  ${L("Étapes",TA(p,"etapes",5),'style="margin-top:14px"')}`}

V.ingredients=()=>`<div class="panel">${C("alerts",alerts)}</div><div class="panel"><div class="row between"><h2>Ingrédients et prix d'achat</h2>${B("addIng","+ Ingrédient","","btn pri")}</div>
  <p class="note">Prix HT à l'unité d'achat. La perte (épluchage, parage, cuisson) augmente le coût réel : 10 €/kg avec 20 % de perte reviennent à 12,50 €/kg utile. Chaque changement de prix est daté dans l'historique.</p>
  <div class="scroll"><table><thead><tr><th>Ingrédient</th><th>Unité</th><th>Fournisseur</th><th>Prix HT</th><th>Perte %</th><th>Coût réel</th><th></th><th></th></tr></thead><tbody>${S.ingredients.map(ingRow).join("")||`<tr><td colspan="8">${EMPTY("Aucun ingrédient. Ajoutez vos produits avec leur prix fournisseur.")}</td></tr>`}</tbody></table></div></div>`;
function ingRow(i){const open=UI.openIng===i.id,al=(i.allergenes||[]).length;
  let h=`<tr${open?' class="sel"':""}><td>${I(i,"nom","text",'style="min-width:11em"')}</td><td>${SEL(i,"unite",Object.keys(UNITS).map(u=>[u,u]),'data-r style="width:6em"')}</td><td>${I(i,"fournisseur","text",'style="min-width:8em"')}</td><td>${I(i,"prix","number",'min="0" data-hist style="width:6.5em"')}</td><td>${I(i,"perte","number",'min="0" max="95" style="width:4.5em"')}</td><td>${C("ic"+i.id,()=>eur(ingUnitCost(i))+"/"+esc(i.unite))}</td><td>${B("toggleIng",(open?"Fermer":"Détails")+(al?` · ${al} all.`:""),i.id,"btn sm ghost")}</td><td>${B("delIng","×",i.id,"btn x",'aria-label="Supprimer"')}</td></tr>`;
  if(open){const u=usedIn(i.id),hs=[...(i.hist||[]),{d:today(),p:num(i.prix)}],mx=Math.max(...hs.map(x=>num(x.p)))||1;
    h+=`<tr class="sel"><td colspan="8" class="tl" style="padding:14px 10px"><div class="grid2"><div><b>Allergènes</b><div class="chips">${A14.map(([k,l])=>`<label class="chip"><input type="checkbox" data-o="${i.id}" data-k="allergenes" data-v="${k}"${(i.allergenes||[]).includes(k)?" checked":""}> ${l}</label>`).join("")}</div>
    <p style="margin-top:14px"><b>Utilisé dans :</b> ${u.length?u.map(x=>esc(x.nom)).join(", "):"aucune recette"}.</p></div>
    <div><b>Autres fournisseurs</b><table style="margin-top:6px"><tbody>${(i.autres||[]).map(a=>`<tr><td>${I(a,"nom","text",'placeholder="Fournisseur"')}</td><td>${I(a,"prix","number",'style="width:6.5em"')}</td><td class="${num(a.prix)<num(i.prix)?"pos":"neg"}">${num(i.prix)&&num(a.prix)?pct(num(a.prix)/num(i.prix)-1):""}</td><td>${B("pickAlt","Choisir",i.id+"|"+a.id,"btn sm")}</td><td>${B("delAlt","×",i.id+"|"+a.id,"btn x")}</td></tr>`).join("")}</tbody></table>${B("addAlt","+ Comparer un fournisseur",i.id,"btn sm")}
    <p style="margin-top:14px"><b>Historique des prix</b></p><div class="hist">${hs.map(x=>`<i style="height:${Math.max(6,num(x.p)/mx*100)}%" title="${esc(fdate(x.d))} : ${esc(eur(num(x.p)))}"></i>`).join("")}</div>
    <p class="note">${hs.map(x=>`${esc(fdate(x.d))} : ${esc(eur(num(x.p)))}`).join(" → ")}</p></div></div></td></tr>`}
  return h}
function alerts(){const cible=num(S.settings.cible)/100,FA=formAlloc(),over=S.plats.map(p=>[p,calc(p,FA)]).filter(([,c])=>c.fc>cible+.02).sort((a,b)=>b[1].fc-a[1].fc);
  const ups=S.ingredients.filter(i=>(i.hist||[]).length).map(i=>{const first=num(i.hist[0].p);return [i,first?num(i.prix)/first-1:0]}).filter(x=>x[1]>.03).sort((a,b)=>b[1]-a[1]);
  const cons=consumption(num(S.settings.jours)||26),sav=S.ingredients.map(i=>{const alt=(i.autres||[]).filter(a=>num(a.prix)>0).sort((a,b)=>num(a.prix)-num(b.prix))[0];return alt&&num(alt.prix)<num(i.prix)?[i,alt,(num(i.prix)-num(alt.prix))*(cons[i.id]||0)]:null}).filter(Boolean).sort((a,b)=>b[2]-a[2]);
  return `<h2>Alertes</h2><div class="grid3">
  <div><h3>Plats au-dessus de ${pct(cible)} de food cost</h3>${over.length?`<table style="margin-top:6px"><tbody>${over.slice(0,8).map(([p,c])=>`<tr class="click" data-a="goDish" data-id="${p.id}"><td>${esc(p.nom)}</td><td class="neg">${pct(c.fc)}</td><td class="note">prix conseillé ${eur(c.conseil)}</td></tr>`).join("")}</tbody></table>`:'<p class="pos">Aucun plat au-dessus de la cible.</p>'}</div>
  <div><h3>Hausses de prix</h3>${ups.length?`<table style="margin-top:6px"><tbody>${ups.slice(0,8).map(([i,d])=>{const n=usedIn(i.id).length;return `<tr><td>${esc(i.nom)}<div class="note">depuis le ${esc(fdate(i.hist[0].d))} · ${n} recette${n>1?"s":""}</div></td><td class="neg">+${pct(d)}</td></tr>`}).join("")}</tbody></table>`:'<p class="note">Aucune hausse enregistrée.</p>'}</div>
  <div><h3>Économies possibles</h3>${sav.length?`<table style="margin-top:6px"><tbody>${sav.slice(0,8).map(([i,a,e])=>`<tr><td>${esc(i.nom)}<div class="note">${esc(a.nom)} à ${esc(eur(num(a.prix)))}</div></td><td class="pos">${eur0(e)} / mois</td></tr>`).join("")}</tbody></table>`:`<p class="note">Ajoutez d'autres fournisseurs dans le détail d'un ingrédient pour comparer.</p>`}</div></div>`}

V.rentab=()=>{const s=S.settings,c=S.canaux;return `<div class="grid2"><div>
  <div class="panel"><div class="row between"><h2>Charges fixes mensuelles</h2>${B("addCharge","+ Charge","","btn pri")}</div><p class="note">Ce que vous payez même sans client. Cochez « Personnel » pour les salaires : ils entrent dans le prime cost.</p>
  <div class="scroll"><table><thead><tr><th>Poste</th><th>€ / mois</th><th>Personnel</th><th></th></tr></thead><tbody>${S.charges.map(ch=>`<tr><td>${I(ch,"label")}</td><td>${I(ch,"montant","number",'min="0" style="width:7.5em"')}</td><td style="text-align:center">${CK(ch,"personnel")}</td><td>${B("delCharge","×",ch.id,"btn x")}</td></tr>`).join("")}<tr class="tot"><td>Total</td><td>${C("cTot",()=>eur0(S.charges.reduce((a,x)=>a+num(x.montant),0)))}</td><td></td><td></td></tr></tbody></table></div></div>
  <div class="panel"><h2>Frais variables</h2><div class="fields" style="margin-top:12px">${L("Commission carte bancaire (% du TTC)",I(s,"cb","number"))}${L("Consommables par couvert (€)",I(s,"conso","number"))}${L("Coût horaire chargé en cuisine (€)",I(s,"taux","number"))}</div>
  <h3 style="margin-top:18px">Modes de vente</h3><div class="fields" style="margin-top:10px">${L("Sur place (% des ventes)",I(c,"sp","number"))}${L("À emporter (%)",I(c,"em","number"))}${L("Livraison (%)",I(c,"li","number"))}${L("Majoration des prix en livraison (%)",I(c,"maj","number"))}${L("Commission plateforme (%)",I(c,"com","number"))}</div>
  ${C("canalNote",()=>{const t=num(c.sp)+num(c.em)+num(c.li);return t!==100?`<p class="warn" style="font-size:13px">Les trois parts font ${nf(t)} % au lieu de 100 % : elles sont ramenées à 100 % dans les calculs.</p>`:""})}
  <p class="note">TVA appliquée : ${nf(num(s.tva),1)} % pour la nourriture et les boissons sans alcool, ${nf(num(s.tvaAlcool),1)} % pour les catégories marquées « alcool » (Réglages). Les boissons sans alcool vendues à emporter relèvent en principe de 5,5 % : écart négligé ici.</p></div></div>
  <div><div class="panel"><h2>Compte de résultat mensuel</h2>${C("pl",plTable)}</div>
  <div class="panel"><h2>Saisonnalité</h2><p class="note">Activité de chaque mois en indice (100 = mois moyen). Les charges fixes restent les mêmes toute l'année.</p>
  <div class="months" style="margin-top:10px">${MOIS.map((m,i)=>L(m,`<input data-o="settings" data-k="saison" data-i="${i}" type="number" step="any" value="${esc(s.saison[i])}">`)).join("")}</div>${C("saison",saisonChart)}</div></div></div>`};
function plTable(){const t=totals(),pc=num(S.settings.primeCible)/100,r=(l,v,c="",b="")=>`<tr class="${b}"><td>${l}</td><td class="${c}">${v}</td></tr>`;
  return `<div class="scroll"><table style="margin-top:8px"><tbody>${r("Chiffre d'affaires HT",eur0(t.ca))}${r("Coût matière (food cost "+pct(t.fc)+")","− "+eur0(t.mat))}${r("Marge brute",eur0(t.marge),"","tot")}${r("Commissions carte bancaire","− "+eur0(t.cbT))}${r("Commissions livraison","− "+eur0(t.comT))}${r("Consommables","− "+eur0(t.conso))}${r("Marge sur coûts variables ("+pct(t.taux)+")",eur0(t.mcv),"","tot")}${r("Charges de personnel","− "+eur0(t.sal))}${r("Autres charges fixes","− "+eur0(t.autres))}${r("Résultat avant impôt",eur0(t.res),t.res>=0?"pos":"neg","tot")}</tbody></table></div>
  <div class="sum">${BOX(pct(t.prime),`Prime cost (matière + personnel) · cible ${pct(pc)}`,t.prime<=pc?"pos":"neg")}${BOX(eur(t.ticket),"Ticket moyen HT")}${BOX(eur0(t.seuil),"CA HT au point mort")}${BOX(isFinite(t.seuilCouv)?nf(Math.ceil(t.seuilCouv/t.jours))+" / jour":"–",`Couverts au point mort · vous en faites ${nf(t.couv/t.jours)}`,t.couv>=t.seuilCouv?"pos":"neg")}</div>
  <p class="note">Point mort = charges fixes ÷ taux de marge sur coûts variables. Ticket moyen = CA prévu ÷ couverts.</p>`}
function saisonChart(){const t=totals(),k=S.settings.saison.map(num),m=k.reduce((a,b)=>a+b,0)/12||1,res=k.map(x=>t.mcv*x/m-t.fixes),mx=Math.max(...res.map(Math.abs))||1,an=res.reduce((a,b)=>a+b,0);
  return `<div class="mbars" style="margin-top:14px">${res.map((r,i)=>`<span>${MOIS[i]}</span><div class="t"><span class="z" style="left:50%"></span><i style="${r>=0?`left:50%;width:${r/mx*50}%;background:var(--green)`:`right:50%;width:${-r/mx*50}%;background:var(--red)`}"></i></div><span class="v ${r>=0?"pos":"neg"}">${eur0(r)}</span>`).join("")}</div>
  <p style="margin-top:12px"><b>Résultat annuel estimé : <span class="${an>=0?"pos":"neg"}">${eur0(an)}</span></b>. ${res.some(r=>r<0)?`Mois déficitaires : ${res.map((r,i)=>r<0?MOIS[i]:null).filter(Boolean).join(", ")}. Prévoyez la trésorerie ou réduisez l'ouverture ces mois-là.`:"Tous les mois sont bénéficiaires."}</p>`}

V.simu=()=>{const R=(k,l,min,max,st,u)=>`<div class="rng"><label for="r-${k}">${l}</label><input id="r-${k}" type="range" data-o="sim" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${SIM[k]}" data-free><b>${C("sv"+k,()=>(SIM[k]>0?"+":"")+nf(SIM[k],2)+" "+u)}</b></div>`;
  return `<div class="grid2"><div class="panel"><h2>Et si…</h2><p class="note">Testez un scénario sans toucher à vos données.</p>
  ${R("prix","Prix de vente de tous les plats",-10,20,1,"%")}${R("prixAbs","Montant ajouté à chaque prix",-1,3,.5,"€")}${R("couv","Fréquentation (couverts)",-40,40,5,"%")}${R("mat","Prix des matières premières",-10,30,1,"%")}${R("sal","Masse salariale",-15,25,1,"%")}${R("fixes","Autres charges fixes",-3000,6000,100,"€/mois")}
  <div class="row" style="margin-top:14px">${[["Matières +8 %","mat8"],["Mois creux −25 % de couverts","creux"],["+1 € sur chaque prix","plus1"],["Embauche d'un commis","commis"]].map(([l,k])=>B("preset",l,k,"btn sm ghost","data-free")).join("")}${B("simReset","Remettre à zéro","","btn sm","data-free")}</div></div>
  <div class="panel"><h2>Résultat du scénario</h2>${C("simres",simRes)}</div></div>`};
function simRes(){const a=totals(),b=withSim(simMod(),totals),day=x=>isFinite(x)?nf(Math.ceil(x))+" / j":"–";
  const r=(l,x,y,f,inv)=>{const d=y-x,z=Math.abs(d)<1e-9||!isFinite(d),good=inv?d<=0:d>=0;return `<tr><td>${l}</td><td>${f(x)}</td><td><b>${f(y)}</b></td><td class="${z?"":good?"pos":"neg"}">${z?"=":(d>0?"+":"")+(f===pct?nf(d*100,1)+" pt":f===day?nf(Math.ceil(y)-Math.ceil(x)):f(d))}</td></tr>`};
  return `<div class="scroll"><table style="margin-top:8px"><thead><tr><th>Indicateur</th><th>Actuel</th><th>Scénario</th><th>Écart</th></tr></thead><tbody>${r("CA HT / mois",a.ca,b.ca,eur0)}${r("Food cost",a.fc,b.fc,pct,1)}${r("Marge brute",a.marge,b.marge,eur0)}${r("Charges fixes",a.fixes,b.fixes,eur0,1)}${r("Prime cost",a.prime,b.prime,pct,1)}${r("Résultat mensuel",a.res,b.res,eur0)}${r("Couverts au point mort",a.seuilCouv/a.jours,b.seuilCouv/b.jours,day,1)}</tbody></table></div>
  <div class="advice ${b.res>=0?"good":"bad"}">${b.res>=0?`Dans ce scénario, le restaurant reste bénéficiaire : ${eur0(b.res)} par mois.`:`Dans ce scénario, le restaurant perd ${eur0(-b.res)} par mois : il faudrait ${isFinite(b.seuilCouv)?nf(Math.ceil(b.seuilCouv/b.jours)):"–"} couverts par jour pour équilibrer.`}</div>`}

V.prix=()=>`<div class="panel"><h2>Cohérence des prix par catégorie</h2><p class="note">Méthode d'Omnès, utilisée en restauration pour vérifier qu'une carte est lisible et bien perçue.</p>${C("omnes",omnes)}</div>
  <div class="panel"><div class="row between"><h2>Prix psychologiques</h2><div style="width:15em">${SEL(S.settings,"arrondi",[["0.5","Finir en ,00 ou ,50"],["0.9","Finir en ,90"],["1","Prix ronds (,00)"],["0.1","Au dixième (,10 ,20…)"]],"data-r")}</div></div>${C("psy",psy)}</div>`;
function omnes(){let h="";const FA=formAlloc();for(const cat of S.categories){const l=S.plats.filter(p=>p.cat===cat.id&&p.carte!==false);if(l.length<2)continue;const pr=l.map(p=>num(p.prix)),mn=Math.min(...pr),mx=Math.max(...pr),amp=mn?mx/mn:0,lim=l.length>9?3:2.5;
    const w=(mx-mn)/3,z=[0,0,0];pr.forEach(x=>z[w?Math.min(2,Math.floor((x-mn)/w)):1]++);const zOk=z[1]>=z[0]+z[2]-1;
    const off=pr.reduce((a,b)=>a+b,0)/pr.length,vs=l.map(p=>calc(p,FA).v),tv=vs.reduce((a,b)=>a+b,0),dem=tv?l.reduce((a,p,i)=>a+num(p.prix)*vs[i],0)/tv:0,rq=off?dem/off:0;
    const msg=[];if(amp>lim)msg.push(`écart de prix trop large (plus de ${nf(lim,1)} fois) : resserrez la gamme`);if(!zOk)msg.push("la zone de prix moyenne devrait regrouper autant de plats que les deux autres réunies");if(rq&&rq<.85)msg.push("les clients choisissent les prix bas : la catégorie est perçue comme chère");if(rq>1.05)msg.push("les clients choisissent les prix hauts : il y a de la place pour un plat plus cher");
    h+=`<tr><td><b>${esc(cat.nom)}</b><div class="note">${l.length} plats</div></td><td>${eur(mn)} – ${eur(mx)}</td><td class="${amp<=lim?"pos":"neg"}">${nf(amp,2)}</td><td class="${zOk?"pos":"neg"}">${z.join(" / ")}</td><td>${eur(off)}</td><td>${eur(dem)}</td><td class="${rq>=.85&&rq<=1.05?"pos":"neg"}">${nf(rq,2)}</td></tr><tr><td colspan="7" class="tl note">${msg.length?"À revoir : "+msg.join(" ; ")+".":"Catégorie équilibrée."}</td></tr>`}
  return h?`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Catégorie</th><th>Fourchette</th><th>Amplitude</th><th>Bas / moyen / haut</th><th>Prix proposé</th><th>Prix payé</th><th>Rapport</th></tr></thead><tbody>${h}</tbody></table></div>
  <p class="note"><b>Amplitude</b> = prix le plus haut ÷ prix le plus bas, au plus 2,5 (3 au-delà de 9 plats). <b>Zones</b> : la fourchette coupée en trois, la zone du milieu compte autant de plats que les deux autres. <b>Rapport</b> = prix moyen payé (pondéré par les ventes) ÷ prix moyen proposé, idéalement entre 0,85 et 1,05.</p>`:EMPTY("Il faut au moins deux plats par catégorie.")}
function psy(){const bad=S.plats.filter(p=>num(p.prix)&&!conform(num(p.prix)));
  return (bad.length?`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Plat</th><th>Prix actuel</th><th>Proposé</th></tr></thead><tbody>${bad.map(p=>`<tr><td>${esc(p.nom)}</td><td>${eur(num(p.prix))}</td><td>${eur(roundPsy(num(p.prix)))}</td></tr>`).join("")}</tbody></table></div><div class="row" style="margin-top:10px">${B("roundAll",`Arrondir ${bad.length>1?"ces "+bad.length+" prix":"ce prix"}`,"","btn pri")}</div>`:`<p class="pos" style="margin-top:10px">Tous les prix respectent la règle choisie.</p>`)
  +`<p class="note">Évitez les écarts de quelques centimes entre plats d'une même catégorie, et le symbole € sur la carte : ils poussent à comparer les prix plutôt que les plats.</p>`}

V.commande=()=>`<div class="panel"><div class="row between"><h2>Liste de commande</h2>${B("exportCmd","Exporter CSV","","btn","data-free")}</div><p class="note">Quantités brutes (pertes incluses) calculées à partir des ventes prévues, préparations maison décomposées, regroupées par fournisseur. Déduisez votre stock avant de commander.</p>
  <div class="fields" style="max-width:30em;margin-top:10px">${L("Période (jours d'ouverture)",I(UI,"cmdJours","number",'min="1" data-free'))}${L("Marge de sécurité (%)",I(UI,"secu","number",'min="0" data-free'))}</div>${C("cmd",cmdTable)}</div>`;
function cmdRows(){const acc=consumption(num(UI.cmdJours)||1),k=1+num(UI.secu)/100,g={};for(const [id,q] of Object.entries(acc)){const i=ING(id);if(!i||q<=0)continue;const f=i.fournisseur||"Sans fournisseur";(g[f]=g[f]||[]).push([i,q*k])}return g}
function cmdTable(){const g=cmdRows();let tot=0,h="";for(const f of Object.keys(g).sort()){let st=0;h+=`<tr class="cat"><td colspan="3">${esc(f)}</td></tr>`;for(const [i,q] of g[f].sort((a,b)=>a[0].nom.localeCompare(b[0].nom))){const c=q*num(i.prix);st+=c;h+=`<tr><td>${esc(i.nom)}</td><td>${fmtQ(q,i.unite)}</td><td>${eur(c)}</td></tr>`}tot+=st;h+=`<tr class="tot"><td>Total ${esc(f)}</td><td></td><td>${eur0(st)}</td></tr>`}
  return h?`<div class="scroll"><table style="margin-top:12px"><thead><tr><th>Produit</th><th>Quantité</th><th>Coût HT</th></tr></thead><tbody>${h}<tr class="tot"><td>Total commande</td><td></td><td>${eur0(tot)}</td></tr></tbody></table></div>`:EMPTY("Aucune vente prévue.")}

V.reel=()=>{const r=S.reel;return `<div class="grid2"><div class="panel"><h2>Ventes réelles</h2><p class="note">Importez l'export de votre caisse (CSV ou copier-coller : une ligne par produit, le nom puis la quantité vendue) et vos achats de la période pour mesurer l'écart avec la théorie.</p>
  <div class="fields" style="margin-top:12px">${L("Période (jours d'ouverture)",I(r,"jours","number",'min="1"'))}${L("Achats matière HT (€)",I(r,"achats","number"))}${L("Stock début (€)",I(r,"stockDebut","number"))}${L("Stock fin (€)",I(r,"stockFin","number"))}${L("CA HT réel (€, facultatif)",I(r,"caReel","number"))}</div>
  ${L("Export de caisse",`<textarea data-o="ui" data-k="reelText" rows="7" placeholder="Bœuf bourguignon;82&#10;Entrecôte frites;95">${esc(UI.reelText)}</textarea>`,'style="margin-top:12px"')}
  <div class="row" style="margin-top:8px">${B("parseReel","Analyser","","btn pri")}${B("reelExample","Charger un exemple","","btn ghost sm")}${r.lignes.length?B("reelClear","Effacer","","btn ghost sm"):""}</div>
  <label style="margin-top:10px">Ou choisir un fichier CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" data-up="reel"></label>
  ${r.lignes.some(x=>!x.ref)?`<h3 style="margin-top:16px">Lignes à associer</h3><div class="scroll"><table>${r.lignes.filter(x=>!x.ref).map(x=>`<tr><td>${esc(x.nom)}</td><td>${nf(x.qte)}</td><td>${SEL(x,"ref",[["","Ignorer"],...S.plats.map(p=>[p.id,p.nom]),...S.formules.map(f=>[f.id,"Formule : "+f.nom])],"data-r")}</td></tr>`).join("")}</table></div>`:""}</div>
  <div class="panel"><h2>Écarts</h2>${C("reelres",reelRes)}</div></div>`};
function reelRes(){const r=S.reel;if(!r.lignes.length)return EMPTY("Importez vos ventes pour comparer prévisions et réalité.");
  const FA=formAlloc(),j=num(S.settings.jours)||26,per=num(r.jours)||7,q={};for(const x of r.lignes)if(x.ref)q[x.ref]=(q[x.ref]||0)+num(x.qte);
  let ca=0,th=0,rows="";const line=(nom,prev,real,tag)=>{const d=prev?real/prev-1:NaN;return `<tr><td>${nom}${tag||""}</td><td>${nf(prev)}</td><td>${nf(real)}</td><td class="${Math.abs(d)>.25?(d>0?"pos":"neg"):""}">${prev?(d>0?"+":"")+pct(d):"nouveau"}</td></tr>`};
  for(const p of S.plats){const c=calc(p,FA),prev=num(p.ventes)*per/j,real=q[p.id]||0;ca+=c.ht*real;th+=c.cout*real;if(prev||real)rows+=line(esc(p.nom),prev,real)}
  for(const f of S.formules){const k=calcF(f),real=q[f.id]||0,prev=num(f.ventes)*per/j;ca+=k.ht*real;th+=k.cout*real;if(prev||real)rows+=line(esc(f.nom),prev,real,'<span class="tag">formule</span>')}
  const caR=num(r.caReel)||ca,cons=num(r.stockDebut)+num(r.achats)-num(r.stockFin),fcT=caR?th/caR:NaN,fcR=caR&&cons?cons/caR:NaN,gap=cons-th;
  return `<div class="scroll"><table style="margin-top:8px"><thead><tr><th>Produit</th><th>Prévu</th><th>Réel</th><th>Écart</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="sum">${BOX(eur0(caR),"CA HT de la période"+(num(r.caReel)?"":" (calculé)"))}${BOX(pct(fcT),"Food cost théorique")}${BOX(pct(fcR),"Food cost réel",fcR>fcT+.02?"neg":"pos")}${BOX(cons?eur0(gap):"–","Écart matière",gap>0?"neg":"pos")}</div>
  ${cons?`<div class="advice ${fcR-fcT>.02?"bad":"good"}">${fcR-fcT>.02?`Vous consommez ${eur0(gap)} de matière de plus que vos recettes ne le prévoient (${nf((fcR-fcT)*100,1)} points de food cost). Causes habituelles : portions plus généreuses que la fiche, pertes et gaspillage, casse, repas du personnel, vols, erreurs de livraison, ou fiches techniques à mettre à jour.`:"Votre consommation réelle colle à vos fiches techniques : portions et pertes sont maîtrisées."}</div>`:`<p class="note">Renseignez achats et stocks pour calculer le food cost réel (stock début + achats − stock fin).</p>`}
  <div class="row" style="margin-top:12px">${B("reelApply","Remplacer mes ventes prévues par ces ventes (ramenées au mois)","","btn")}</div>`}

V.carte=()=>{const st=S.style;return `<div class="grid2 side"><div><div class="panel"><h2>Mise en page</h2><div class="fields" style="margin-top:12px">
  ${L("Modèle",SEL(st,"modele",[["bistrot","Bistrot"],["moderne","Moderne"],["elegant","Élégant"]]))}${L("Couleur",I(st,"couleur","color"))}${L("Titre",I(st,"titre","text",`placeholder="${esc(S.settings.nom||"Notre carte")}"`),'class="full"')}${L("Sous-titre",I(st,"sousTitre"),'class="full"')}${L("Pied de page",I(st,"pied"),'class="full"')}
  <label class="ck full">${CK(st,"allerg")} Indiquer les allergènes</label><label class="ck full">${CK(st,"highlight")} Signaler vedettes et énigmes (« suggestion du chef »)</label><label class="ck full">${CK(st,"formules")} Afficher les formules</label></div>
  <h3 style="margin-top:18px">Logo</h3>${safeImg(st.logo)?`<div class="row" style="margin-top:8px"><img src="${esc(st.logo)}" alt="Logo" style="max-height:60px;max-width:160px">${B("delLogo","Retirer","","btn sm ghost")}</div>`:`<input type="file" accept="image/*" data-up="logo" style="margin-top:8px">`}
  <h3 style="margin-top:18px">Carte en ligne et QR code</h3><p class="note">Publiez la carte sur une page publique de votre serveur : c'est la seule page visible sans mot de passe. Le QR code imprimé sur la carte y renvoie. Republiez après chaque changement.</p>
  <div class="row" style="margin-top:8px">${B("publishMenu",PUBLIC?"Mettre à jour la carte en ligne":"Publier la carte en ligne","","btn pri")}${PUBLIC?B("unpublishMenu","Retirer","","btn ghost sm"):""}</div>
  ${PUBLIC?`<p class="note">Adresse publique : <b style="overflow-wrap:anywhere">${esc(publicUrl())}</b></p>`:""}
  ${L("Ou adresse d'une carte publiée ailleurs (https://…)",I(st,"qr","url",'placeholder="https://monrestaurant.fr/carte"'),'style="margin-top:10px"')}
  <div class="row" style="margin-top:12px">${B("dlMenu","Télécharger la carte (HTML)","","btn","data-free")}</div><p class="note">Le fichier s'ouvre dans un navigateur et s'imprime ou s'enregistre en PDF.</p></div>
  <div class="panel"><h2>Versions de la carte</h2><p class="note">Gardez une copie de la carte actuelle (été, hiver, avant une hausse…) pour la comparer ou y revenir.</p>
  <div class="row" style="margin-top:8px;flex-wrap:nowrap"><input style="flex:1" data-o="ui" data-k="vname" placeholder="Nom, par ex. Carte d'hiver" value="${esc(UI.vname)}">${B("saveVersion","Enregistrer")}</div>${C("versions",versionsList)}</div></div>
  <div class="preview">${C("menuPreview",()=>menuInner())}</div></div>`};
function versionsList(){if(!VERSIONS.length)return EMPTY("Aucune version enregistrée.");const cur=totals(),parse=v=>{try{return migrate(JSON.parse(v.etat))}catch(e){return null}};
  let h=`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Version</th><th>Résultat</th><th>Food c.</th><th></th></tr></thead><tbody>`;
  for(const v of VERSIONS){const st=parse(v);if(!st)continue;const t=withState(st,totals);h+=`<tr${UI.cmp===v.id?' class="sel"':""}><td>${esc(v.nom)}<div class="note">${esc(fdate(v.date))}</div></td><td class="${t.res>=0?"pos":"neg"}">${eur0(t.res)}</td><td>${pct(t.fc)}</td><td><div class="row" style="justify-content:flex-end;flex-wrap:nowrap">${B("cmpVersion","Comparer",v.id,"btn sm ghost","data-free")}${B("restoreVersion","Restaurer",v.id,"btn sm ghost")}${B("delVersion","×",v.id,"btn x")}</div></td></tr>`}
  h+="</tbody></table></div>";const v=VERSIONS.find(x=>x.id===UI.cmp),st=v&&parse(v);
  if(st){const t=withState(st,totals),rows=[];for(const p of S.plats){const o=st.plats.find(x=>x.id===p.id);if(!o)rows.push(`<tr><td>${esc(p.nom)}</td><td>—</td><td>${eur(num(p.prix))}</td><td class="note">nouveau</td></tr>`);else if(num(o.prix)!==num(p.prix))rows.push(`<tr><td>${esc(p.nom)}</td><td>${eur(num(o.prix))}</td><td>${eur(num(p.prix))}</td><td class="${num(p.prix)>num(o.prix)?"pos":"neg"}">${num(o.prix)?pct(num(p.prix)/num(o.prix)-1):""}</td></tr>`)}
    for(const o of st.plats)if(!PLAT(o.id))rows.push(`<tr><td>${esc(o.nom)}</td><td>${eur(num(o.prix))}</td><td>—</td><td class="note">retiré</td></tr>`);
    h+=`<h3 style="margin-top:16px">« ${esc(v.nom)} » comparée à la carte actuelle</h3><div class="sum">${BOX(eur0(cur.ca-t.ca),"Écart de CA HT / mois",cur.ca>=t.ca?"pos":"neg")}${BOX(eur0(cur.res-t.res),"Écart de résultat",cur.res>=t.res?"pos":"neg")}${BOX(nf((cur.fc-t.fc)*100,1)+" pt","Écart de food cost",cur.fc<=t.fc?"pos":"neg")}</div>${rows.length?`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Plat</th><th>Avant</th><th>Maintenant</th><th>Écart</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`:'<p class="note">Aucun changement de plat ni de prix.</p>'}`}
  return h}
function qrSvg(url){try{if(!/^https:\/\/[^\s"'<>]+$/.test(url||"")||typeof qrcode!=="function")return "";const q=qrcode(0,"M");q.addData(url);q.make();return q.createSvgTag(4,0)}catch(e){return ""}}
function menuInner(){const st=S.style,qm=st.highlight?classAll():{},used=new Set(),px=x=>num(x).toLocaleString("fr-FR",{minimumFractionDigits:num(x)%1?2:0,maximumFractionDigits:2});
  const sup=lines=>{if(!st.allerg)return "";const a=allergList(lines);a.forEach(x=>used.add(x[0]));return a.length?`<sup>${a.map(x=>A14.findIndex(y=>y[0]===x[0])+1).join(",")}</sup>`:""};
  const mod=["bistrot","moderne","elegant"].includes(st.modele)?st.modele:"bistrot";
  let h=`<div class="mn mn-${mod}" style="--acc:${safeColor(st.couleur)}">${safeImg(st.logo)?`<img class="mn-logo" src="${esc(st.logo)}" alt="">`:""}<h1>${esc(st.titre||S.settings.nom||"Notre carte")}</h1>${st.sousTitre?`<p class="mn-sub">${esc(st.sousTitre)}</p>`:""}`;
  if(st.formules&&S.formules.length)h+=`<div class="mn-cat">Nos formules</div>`+S.formules.map(f=>{const comp=f.slots.map(s=>(CAT(s.cat)?.nom||"").replace(/s$/,"")).filter(Boolean).join(" + ");return `<div class="mn-it"><span class="mn-n">${esc(f.nom)}</span><span class="mn-dots"></span><span class="mn-p">${px(f.prix)}</span><span class="mn-d">${esc(comp)}${f.desc?" · "+esc(f.desc):""}</span></div>`}).join("");
  for(const c of S.categories){const l=S.plats.filter(p=>p.cat===c.id&&p.carte!==false);if(!l.length)continue;
    h+=`<div class="mn-cat">${esc(c.nom)}</div>`+l.map(p=>`<div class="mn-it${(qm[p.id]==="star"||qm[p.id]==="puzzle")&&!c.alcool?" mn-hi":""}"><span class="mn-n">${esc(p.nom)}${sup(p.lignes)}</span><span class="mn-dots"></span><span class="mn-p">${px(p.prix)}</span>${p.desc?`<span class="mn-d">${esc(p.desc)}</span>`:""}</div>`).join("")}
  const al=A14.map((a,i)=>used.has(a[0])?`${i+1}&nbsp;${a[1]}`:null).filter(Boolean),qr=qrSvg(st.qr||(PUBLIC?publicUrl():""));
  return h+`<div class="mn-foot">${al.length?`<p>Allergènes : ${al.join(" · ")}</p>`:""}${st.pied?`<p>${esc(st.pied)}</p>`:""}<p>Prix nets en euros, service compris. Liste des allergènes disponible sur demande.</p>${qr?`<div class="mn-qr">${qr}<span>Retrouvez la carte<br>sur votre téléphone</span></div>`:""}</div></div>`}

V.reglages=()=>{const s=S.settings;return `<div class="grid2"><div><div class="panel"><h2>Restaurant</h2><div class="fields" style="margin-top:12px">${L("Nom du restaurant",I(s,"nom"),'class="full"')}${L("Couverts / mois",I(s,"couverts","number"))}${L("Jours d'ouverture / mois",I(s,"jours","number"))}${L("Food cost visé (%)",I(s,"cible","number"))}${L("Prime cost visé (%)",I(s,"primeCible","number"))}${L("TVA restauration (%)",I(s,"tva","number"))}${L("TVA alcool (%)",I(s,"tvaAlcool","number"))}</div>
  <p class="note">Repères : food cost de 25 à 32 % en restauration traditionnelle, prime cost sous 60 à 65 % du CA ; TVA 10 % sur place et à emporter, 20 % pour l'alcool.</p></div>
  <div class="panel"><div class="row between"><h2>Catégories</h2>${B("addCat","+ Catégorie","","btn pri")}</div><div class="scroll"><table style="margin-top:8px"><thead><tr><th>Nom</th><th>Alcool</th><th>Plats</th><th></th></tr></thead><tbody>${S.categories.map((c,i)=>`<tr><td>${I(c,"nom")}</td><td style="text-align:center">${CK(c,"alcool")}</td><td>${S.plats.filter(p=>p.cat===c.id).length}</td><td><div class="row" style="flex-wrap:nowrap;justify-content:flex-end">${B("upCat","↑",c.id,"btn x",i?'aria-label="Monter"':'disabled aria-label="Monter"')}${B("downCat","↓",c.id,"btn x",i<S.categories.length-1?'aria-label="Descendre"':'disabled aria-label="Descendre"')}${B("delCat","×",c.id,"btn x",'aria-label="Supprimer"')}</div></td></tr>`).join("")}</tbody></table></div><p class="note">L'ordre des catégories est celui de la carte. « Alcool » applique la TVA alcool.</p></div></div>
  <div><div class="panel"><h2>Équipe</h2>${team()}</div>
  <div class="panel"><h2>Données</h2><p class="note">Sauvegardez toutes vos données dans un fichier, ou rechargez une sauvegarde.</p><div class="row" style="margin-top:10px">${B("exportJSON","Exporter une sauvegarde","","btn","data-free")}${B("exportCSV","Exporter les plats (CSV)","","btn","data-free")}</div>
  <label style="margin-top:12px">Importer une sauvegarde<input type="file" accept=".json,application/json" data-up="json"></label>
  <div class="row" style="margin-top:14px">${B("loadExample","Recharger l'exemple","","btn ghost")}${B("wipe","Tout effacer","","btn ghost")}</div></div></div></div>`};
const ROLE={admin:"administrateur",editeur:"éditeur",lecteur:"lecteur (consultation seule)"};
function team(){const pw=(k,l,ac)=>L(l,`<input type="password" data-o="ui" data-k="${k}" data-free autocomplete="${ac}" value="${esc(UI[k]||"")}">`);
  let h=`<p>Connecté en tant que <b>${esc(ME.login)}</b>, ${esc(ROLE[ME.role]||ME.role)}.</p>
  <h3 style="margin-top:14px">Changer mon mot de passe</h3><div class="fields" style="margin-top:8px">${pw("pwOld","Mot de passe actuel","current-password")}${pw("pwNew","Nouveau (10 caractères min.)","new-password")}</div><div class="row" style="margin-top:8px">${B("changePw","Changer le mot de passe","","btn","data-free")}</div>`;
  if(ME.role!=="admin")return h+`<p class="note" style="margin-top:12px">Seul l'administrateur peut créer ou supprimer des comptes.</p>`;
  if(USERS===null){api("users").then(r=>{USERS=r.users;if(UI.tab==="reglages")render()}).catch(()=>{});return h+EMPTY("Chargement des comptes…")}
  h+=`<h3 style="margin-top:20px">Comptes de l'équipe</h3><div class="scroll"><table style="margin-top:6px"><tbody>${USERS.map(u=>`<tr><td>${esc(u.login)}${u.login===ME.login?'<span class="tag">vous</span>':""}</td><td class="tl">${esc(ROLE[u.role]||u.role)}</td><td>${u.login===ME.login?"":B("delUser","×",u.login,"btn x",'aria-label="Supprimer le compte"')}</td></tr>`).join("")}</tbody></table></div>
  <h3 style="margin-top:16px">Ajouter un compte</h3><div class="fields" style="margin-top:8px">${L("Identifiant",`<input data-o="ui" data-k="nLogin" data-free autocomplete="off" value="${esc(UI.nLogin||"")}">`)}${pw("nPass","Mot de passe (10 caractères min.)","new-password")}${L("Rôle",SEL(UI,"nRole",[["editeur","Éditeur : modifie tout"],["lecteur","Lecteur : consulte seulement"],["admin","Administrateur : gère aussi les comptes"]],"data-free"))}</div>
  <div class="row" style="margin-top:8px">${B("addUser","Créer le compte","","btn pri","data-free")}</div><p class="note">Transmettez le mot de passe de vive voix ou par un canal sûr ; la personne pourra le changer ici.</p>`;
  return h}

/* ================= matrice ================= */
function drawMatrix(){const box=document.getElementById("mx");if(!box)return;const W=box.clientWidth,H=box.clientHeight;if(!W)return;
  const list=S.plats.filter(p=>p.cat===UI.catF);if(!list.length){box.innerHTML=EMPTY("Aucun plat dans cette catégorie.");return}
  const {map,popT,mT,cs}=classify(list),mx=Math.max(popT*2,...cs.map(([,c])=>c.v))*1.08||1,my=Math.max(mT*2,...cs.map(([,c])=>c.marge))*1.1||1,mn=Math.min(0,...cs.map(([,c])=>c.marge));
  const L0=50,R=16,T=14,Bm=38,x=v=>L0+v/mx*(W-L0-R),y=v=>T+(my-v)/(my-mn)*(H-T-Bm);
  const tk=(m,n)=>{const st=Math.pow(10,Math.floor(Math.log10(m/n)));const s=[1,2,5,10].map(k=>k*st).find(k=>m/k<=n)||st*10;const a=[];for(let v=0;v<=m+1e-9;v+=s)a.push(+v.toFixed(6));return a};
  let s=`<rect x="${x(popT)}" y="${T}" width="${W-R-x(popT)}" height="${y(mT)-T}" fill="var(--greensoft)"/><rect x="${L0}" y="${T}" width="${x(popT)-L0}" height="${y(mT)-T}" fill="var(--redsoft)" opacity=".6"/><rect x="${x(popT)}" y="${y(mT)}" width="${W-R-x(popT)}" height="${H-Bm-y(mT)}" fill="var(--safsoft)" opacity=".7"/>`;
  s+=tk(mx,W<520?4:7).map(v=>`<text x="${x(v)}" y="${H-Bm+18}" text-anchor="middle" font-size="13" fill="var(--mute)">${nf(v)}</text>`).join("");
  s+=tk(my,5).map(v=>`<line x1="${L0}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L0-8}" y="${y(v)+4}" text-anchor="end" font-size="13" fill="var(--mute)">${nf(v)} €</text>`).join("");
  s+=`<line x1="${x(popT)}" x2="${x(popT)}" y1="${T}" y2="${H-Bm}" stroke="var(--ink)" stroke-dasharray="4 4"/><line x1="${L0}" x2="${W-R}" y1="${y(mT)}" y2="${y(mT)}" stroke="var(--ink)" stroke-dasharray="4 4"/><line x1="${L0}" x2="${W-R}" y1="${H-Bm}" y2="${H-Bm}" stroke="var(--ink)"/><text x="${W-R}" y="${H-4}" text-anchor="end" font-size="13" fill="var(--mute)">ventes / mois →</text><text x="${L0+6}" y="${H-Bm-8}" font-size="12" fill="var(--mute)">marge moyenne ${esc(eur(mT))} (pointillés)</text>`;
  const pts=cs.map(([p,c])=>({p,X:x(c.v),Y:y(c.marge),q:map[p.id]})).sort((a,b)=>a.Y-b.Y),used=[];
  for(const d of pts){const on=d.p.id===UI.sel;s+=`<circle class="dot" data-a="selDish" data-id="${d.p.id}" cx="${d.X}" cy="${d.Y}" r="${on?10:7}" fill="${QN[d.q][2]}" stroke="${on?"var(--ink)":"var(--bg)"}" stroke-width="2.5" style="cursor:pointer"><title>${esc(d.p.nom)}</title></circle>`;
    const lab=d.p.nom.length>24?d.p.nom.slice(0,23)+"…":d.p.nom,lw=lab.length*7.2+4,right=d.X<W-lw-20,x1=right?d.X+10:d.X-10-lw,x2=x1+lw+10;let ly=d.Y+4;const hit=()=>used.some(u=>Math.abs(u.y-ly)<15&&u.x1<x2&&x1<u.x2)||pts.some(o=>o!==d&&Math.abs(o.Y-(ly-4))<9&&o.X>x1-6&&o.X<x2+6);for(let k=0;k<8&&hit();k++)ly+=k%2?-15*(k+1):15*(k+1);used.push({x1,x2,y:ly});
    s+=`<text x="${right?d.X+12:d.X-12}" y="${ly}" text-anchor="${right?"start":"end"}" font-size="13" font-weight="${on?700:500}" fill="var(--ink)" style="pointer-events:none">${esc(lab)}</text>`}
  box.innerHTML=`<svg role="img" aria-label="Matrice popularité et marge">${s}</svg>`}
const mxRo=new ResizeObserver(()=>drawMatrix());

/* ================= rendu ================= */
function renderKpis(){const t=totals(),cible=num(S.settings.cible)/100,pc=num(S.settings.primeCible)/100;
  document.getElementById("title").textContent=S.settings.nom?"Carte et marges · "+S.settings.nom:"Carte et marges";
  const k=[[eur0(t.res),"Résultat mensuel estimé",t.res>=0?"pos":"neg"],[pct(t.fc),"Food cost · cible "+pct(cible),t.fc<=cible?"pos":"neg"],[pct(t.prime),"Prime cost · cible "+pct(pc),t.prime<=pc?"pos":"neg"],[isFinite(t.seuilCouv)?nf(Math.ceil(t.seuilCouv/t.jours))+" / jour":"–","Couverts au point mort · vous en faites "+nf(t.couv/t.jours),t.couv>=t.seuilCouv?"pos":"neg"]];
  document.getElementById("kpis").innerHTML=k.map(([v,l,c])=>`<div class="kpi"><b class="${c}">${esc(v)}</b><span>${esc(l)}</span></div>`).join("");
  const bn=document.getElementById("banner"),want=S.exemple&&!RO;if(want!==!!bn.firstChild)bn.innerHTML=want?`<div class="banner"><span>Ce sont des <b>données d'exemple</b> (bistrot fictif). Modifiez-les ou repartez de zéro.</span>${B("wipe","Vider et commencer")}</div>`:"";
  document.getElementById("undo").disabled=!hist.length||RO}
function runCalc(){for(const id in CALC){const el=document.getElementById(id);if(el)el.innerHTML=CALC[id]();else delete CALC[id]}}
function render(){CALC={};document.getElementById("tabs").innerHTML=TABS.map(([k,l])=>`<button class="tab" role="tab" aria-selected="${k===UI.tab}" data-a="tab" data-id="${k}">${l}</button>`).join("");
  document.getElementById("view").innerHTML=V[UI.tab]();renderKpis();runCalc();const mx=document.getElementById("mx");mxRo.disconnect();if(mx)mxRo.observe(mx);applyRO()}
function soft(){renderKpis();runCalc();drawMatrix();applyRO()}
function applyRO(){if(!RO)return;document.querySelectorAll("#view input,#view select,#view textarea,#view button").forEach(e=>{if(!("free" in e.dataset)&&!["selDish","selPrep","toggleIng","goDish"].includes(e.dataset.a)&&e.dataset.o!=="ui")e.disabled=true})}

/* ================= édition ================= */
function find(id){if(id==="ui")return UI;if(id==="sim")return SIM;const st=[S];while(st.length){const o=st.pop();if(o&&typeof o==="object"){if(o.id===id&&o!==S)return o;for(const k in o){const v=o[k];if(v&&typeof v==="object")st.push(v)}}}return null}
function setVal(t){const o=find(t.dataset.o);if(!o)return;const k=t.dataset.k,v=t.type==="number"||t.type==="range"?num(t.value):t.type==="checkbox"?t.checked:t.value;
  if(t.dataset.v!==undefined){const a=o[k]||(o[k]=[]),i=a.indexOf(t.dataset.v);if(t.checked&&i<0)a.push(t.dataset.v);if(!t.checked&&i>=0)a.splice(i,1);return}
  if(t.dataset.i!==undefined){o[k][+t.dataset.i]=v;return}
  if(k==="cat"&&Array.isArray(o.choix))o.choix=[];o[k]=v}
function onEdit(t,hard){const id=t.dataset.o;if(id==="ui"||id==="sim")setVal(t);else{if(RO)return;(hard?commit:softCommit)(()=>setVal(t))}
  if("r" in t.dataset)render();else soft()}
document.addEventListener("input",e=>{const t=e.target;if(!t.dataset?.o||t.type==="checkbox"||t.tagName==="SELECT")return;onEdit(t,false)});
document.addEventListener("focusin",e=>{const t=e.target;if(t.dataset&&"hist" in t.dataset)t.dataset.old=t.value});
document.addEventListener("change",e=>{const t=e.target;
  if(t.dataset?.up){upload(t);return}
  if(!t.dataset?.o)return;if(t.type==="checkbox"||t.tagName==="SELECT"){onEdit(t,true);return}
  if("hist" in t.dataset&&t.dataset.old!==undefined&&num(t.dataset.old)!==num(t.value)&&!RO){const i=find(t.dataset.o);if(i){(i.hist=i.hist||[]).push({d:today(),p:num(t.dataset.old)});t.dataset.old=t.value;changed()}}
  softSnap=null});
function commit(f){hist.push(JSON.stringify(S));if(hist.length>60)hist.shift();softSnap=null;S.exemple=false;f();changed()}
function softCommit(f){if(!softSnap){softSnap=JSON.stringify(S);hist.push(softSnap);if(hist.length>60)hist.shift()}S.exemple=false;f();changed()}
function changed(){document.getElementById("undo").disabled=!hist.length;clearTimeout(saveT);status("Modifications en cours…");saveT=setTimeout(save,900)}
function status(t){document.getElementById("status").textContent=t}
async function save(){saveT=null;if(RO)return;const js=JSON.stringify(S);if(js===lastSaved){status("Enregistré");return}
  if(saving){again=true;return}saving=true;
  try{const r=await api("save",{etat:js,version:VER});VER=r.version;lastSaved=js;status("Enregistré")}
  catch(e){if(e.status===409&&e.data?.etat){loadState(e.data.etat);VER=e.data.version;hist=[];render();status("Un membre de l'équipe a modifié la carte entre-temps : sa version est affichée, refaites votre dernière modification.")}
    else if(e.status===401||e.status===403)status(e.message);else{status("Échec de l'enregistrement, nouvel essai…");setTimeout(save,5000)}}
  saving=false;if(again){again=false;save()}}
document.getElementById("undo").onclick=()=>{if(!hist.length||RO)return;S=JSON.parse(hist.pop());softSnap=null;render();changed()};

/* ================= actions ================= */
const two=id=>String(id).split("|");
function confirm2(b,txt="Confirmer"){if(b.dataset.c)return true;b.dataset.c=1;b.textContent=txt;b.classList.add("pri");return false}
const newLine=()=>({id:uid(),ing:"",qte:0});
const ACT={
  tab:id=>{UI.tab=id;try{localStorage.setItem("cm-tab",id)}catch(e){}render()},
  selDish:id=>{UI.sel=id;const p=PLAT(id);if(p)UI.catF=p.cat;render();document.getElementById("editor")?.scrollIntoView({behavior:"smooth",block:"nearest"})},
  goDish:id=>{UI.tab="plats";ACT.selDish(id)},
  addDish:()=>{const p={id:uid(),nom:"Nouveau plat",cat:UI.catF||S.categories[0]?.id,prix:15,ventes:100,temps:5,desc:"",carte:true,etapes:"",photo:"",lignes:[newLine()]};commit(()=>S.plats.push(p));UI.sel=p.id;render();const n=document.querySelector('#editor input[data-k="nom"]');n?.focus();n?.select()},
  dupDish:id=>{const c=JSON.parse(JSON.stringify(PLAT(id)));c.id=uid();c.nom+=" (copie)";c.lignes.forEach(l=>l.id=uid());c.photo="";commit(()=>S.plats.push(c));UI.sel=c.id;render()},
  delDish:(id,b)=>{if(!confirm2(b,"Confirmer la suppression"))return;commit(()=>{S.plats=S.plats.filter(x=>x.id!==id);S.formules.forEach(f=>f.slots.forEach(s=>s.choix=s.choix.filter(c=>c!==id)))});UI.sel=null;render()},
  addLine:id=>{commit(()=>find(id).lignes.push(newLine()));render()},
  delLine:id=>{const [o,l]=two(id);commit(()=>{const x=find(o);x.lignes=x.lignes.filter(y=>y.id!==l)});render()},
  applyPrice:id=>{const p=PLAT(id);commit(()=>p.prix=calc(p).conseil);render()},
  addForm:()=>{const c0=S.categories[0]?.id,c1=S.categories[1]?.id||c0;commit(()=>S.formules.push({id:uid(),nom:"Nouvelle formule",prix:22,ventes:100,desc:"",slots:[{id:uid(),cat:c0,choix:[]},{id:uid(),cat:c1,choix:[]}]}));render()},
  delForm:(id,b)=>{if(!confirm2(b))return;commit(()=>S.formules=S.formules.filter(f=>f.id!==id));render()},
  addSlot:id=>{commit(()=>find(id).slots.push({id:uid(),cat:S.categories[0]?.id,choix:[]}));render()},
  delSlot:id=>{const [f,s]=two(id);commit(()=>{const x=find(f);x.slots=x.slots.filter(y=>y.id!==s)});render()},
  addPrep:()=>{const p={id:uid(),nom:"Nouvelle préparation",unite:"kg",rendement:1000,etapes:"",lignes:[newLine()]};commit(()=>S.preparations.push(p));UI.selPrep=p.id;render()},
  selPrep:id=>{UI.selPrep=id;render()},
  delPrep:(id,b)=>{const n=usedIn(id).length;if(!confirm2(b,n?`Retirer de ${n} recette${n>1?"s":""} ?`:"Confirmer"))return;commit(()=>{S.preparations=S.preparations.filter(x=>x.id!==id);[...S.plats,...S.preparations].forEach(p=>p.lignes=p.lignes.filter(l=>l.ing!==id))});UI.selPrep=null;render()},
  addIng:()=>{const i={id:uid(),nom:"",unite:"kg",prix:0,perte:0,fournisseur:"",allergenes:[],hist:[],autres:[]};commit(()=>S.ingredients.push(i));render();const r=document.querySelectorAll('#view input[data-k="nom"]');r[r.length-1]?.focus()},
  delIng:(id,b)=>{const n=usedIn(id).length;if(!confirm2(b,n?`Retirer de ${n} recette${n>1?"s":""} ?`:"Confirmer"))return;commit(()=>{S.ingredients=S.ingredients.filter(x=>x.id!==id);[...S.plats,...S.preparations].forEach(p=>p.lignes=p.lignes.filter(l=>l.ing!==id))});render()},
  toggleIng:id=>{UI.openIng=UI.openIng===id?null:id;render()},
  addAlt:id=>{commit(()=>{const i=find(id);(i.autres=i.autres||[]).push({id:uid(),nom:"",prix:0})});render()},
  delAlt:id=>{const [i,a]=two(id);commit(()=>{const x=find(i);x.autres=x.autres.filter(y=>y.id!==a)});render()},
  pickAlt:id=>{const [ii,aa]=two(id);commit(()=>{const i=find(ii),a=i.autres.find(x=>x.id===aa);if(num(a.prix)!==num(i.prix))(i.hist=i.hist||[]).push({d:today(),p:num(i.prix)});const old={id:uid(),nom:i.fournisseur||"Ancien fournisseur",prix:num(i.prix)};i.fournisseur=a.nom;i.prix=num(a.prix);i.autres=i.autres.filter(x=>x!==a);i.autres.push(old)});render()},
  addCharge:()=>{commit(()=>S.charges.push({id:uid(),label:"",montant:0,personnel:false}));render()},
  delCharge:id=>{commit(()=>S.charges=S.charges.filter(x=>x.id!==id));render()},
  addCat:()=>{commit(()=>S.categories.push({id:uid(),nom:"Nouvelle catégorie",alcool:false}));render()},
  delCat:(id,b)=>{const n=S.plats.filter(p=>p.cat===id).length,other=S.categories.find(c=>c.id!==id);if(n&&!other)return;if(!confirm2(b,n?`Déplacer ${n} plat${n>1?"s":""} vers ${other.nom} ?`:"Confirmer"))return;commit(()=>{S.plats.forEach(p=>{if(p.cat===id)p.cat=other.id});S.formules.forEach(f=>f.slots.forEach(s=>{if(s.cat===id)s.cat=other.id}));S.categories=S.categories.filter(c=>c.id!==id)});render()},
  upCat:id=>{commit(()=>{const c=S.categories,i=c.findIndex(x=>x.id===id);if(i>0)[c[i-1],c[i]]=[c[i],c[i-1]]});render()},
  downCat:id=>{commit(()=>{const c=S.categories,i=c.findIndex(x=>x.id===id);if(i<c.length-1)[c[i+1],c[i]]=[c[i],c[i+1]]});render()},
  preset:k=>{Object.assign(SIM,{prix:0,prixAbs:0,couv:0,mat:0,sal:0,fixes:0},{mat8:{mat:8},creux:{couv:-25},plus1:{prixAbs:1},commis:{fixes:2600}}[k]);render()},
  simReset:()=>{Object.assign(SIM,{prix:0,prixAbs:0,couv:0,mat:0,sal:0,fixes:0});render()},
  roundAll:()=>{commit(()=>S.plats.forEach(p=>{if(num(p.prix)&&!conform(num(p.prix)))p.prix=roundPsy(num(p.prix))}));render()},
  exportCmd:async()=>{const g=cmdRows(),rows=[["Fournisseur","Produit","Quantité","Unité","Coût HT"]];for(const f in g)for(const [i,q] of g[f])rows.push([f,i.nom,+q.toFixed(3),i.unite,+(q*num(i.prix)).toFixed(2)]);await dl("commande.csv",csv(rows),"text/csv")},
  exportCSV:async()=>{const qm=classAll(),FA=formAlloc(),rows=[["Catégorie","Plat","Prix TTC","Prix HT","Coût matière","Food cost %","Marge brute","Coefficient","Main-d'œuvre","Coût complet","Ventes/mois","Marge/mois","Classe","Allergènes"]];
    for(const p of S.plats){const c=calc(p,FA);rows.push([CAT(p.cat)?.nom||"",p.nom,num(p.prix),+c.ht.toFixed(2),+c.cout.toFixed(2),+(c.fc*100).toFixed(1),+c.marge.toFixed(2),+(c.coef||0).toFixed(2),+c.mo.toFixed(2),+c.complet.toFixed(2),Math.round(c.v),Math.round(c.marge*c.v),(QN[qm[p.id]]||QN.dog)[0],allergList(p.lignes).map(x=>x[1]).join(", ")])}
    await dl("carte-marges.csv",csv(rows),"text/csv")},
  exportJSON:async()=>{await dl("carte-marges-sauvegarde.json",JSON.stringify(S,null,1),"application/json")},
  parseReel:()=>parseReel(UI.reelText),
  reelExample:()=>{UI.reelText=S.plats.map((p,i)=>`${p.nom};${Math.round(num(p.ventes)*7/26*[1.2,.7,1,1.1,.9,1.3,.8][i%7])}`).concat(S.formules.map(f=>`${f.nom};${Math.round(num(f.ventes)*7/26)}`)).concat(["Pain supplémentaire;14"]).join("\n");
    const t=totals();commit(()=>{Object.assign(S.reel,{jours:7,achats:Math.round(t.mat*7/26*1.1/10)*10,stockDebut:2400,stockFin:2300,caReel:0})});parseReel(UI.reelText)},
  reelClear:()=>{UI.reelText="";commit(()=>S.reel.lignes=[]);render()},
  reelApply:(id,b)=>{if(!confirm2(b,"Confirmer le remplacement"))return;const j=num(S.settings.jours)||26,per=num(S.reel.jours)||7,q={};for(const x of S.reel.lignes)if(x.ref)q[x.ref]=(q[x.ref]||0)+num(x.qte);
    commit(()=>{for(const p of S.plats)if(q[p.id]!==undefined)p.ventes=Math.round(q[p.id]*j/per);for(const f of S.formules)if(q[f.id]!==undefined)f.ventes=Math.round(q[f.id]*j/per)});render()},
  dlMenu:async()=>{await dl(`carte-${norm(S.settings.nom)||"restaurant"}.html`,menuDoc(),"text/html")},
  dlFiche:async id=>{const p=PLAT(id);if(p)await dl(`fiche-${norm(p.nom)||"plat"}.html`,await ficheDoc(p),"text/html")},
  delLogo:()=>{commit(()=>S.style.logo="");render()},
  delPhoto:id=>{commit(()=>PLAT(id).photo="");render()},
  saveVersion:async()=>{try{await api("saveVersion",{nom:UI.vname,etat:JSON.stringify(S)});await loadVersions();UI.vname="";status("Version enregistrée")}catch(e){status(e.message)}render()},
  cmpVersion:id=>{UI.cmp=UI.cmp===id?null:id;render()},
  restoreVersion:(id,b)=>{if(!confirm2(b,"Remplacer la carte actuelle ?"))return;const v=VERSIONS.find(x=>x.id===id);if(!v)return;commit(()=>{S=migrate(JSON.parse(v.etat));S.exemple=false});UI.sel=null;render()},
  delVersion:async(id,b)=>{if(!confirm2(b,"Supprimer ?"))return;try{await api("delVersion",{id});VERSIONS=VERSIONS.filter(x=>x.id!==id)}catch(e){status(e.message)}if(UI.cmp===id)UI.cmp=null;render()},
  publishMenu:async()=>{try{await api("publish",{html:menuDoc("assets/fonts.css")});PUBLIC=true;status("Carte publiée en ligne");render()}catch(e){status(e.message)}},
  unpublishMenu:async(id,b)=>{if(!confirm2(b,"Retirer la carte en ligne ?"))return;try{await api("unpublish",{});PUBLIC=false;status("Carte retirée");render()}catch(e){status(e.message)}},
  addUser:async()=>{try{const r=await api("addUser",{login:UI.nLogin,password:UI.nPass,role:UI.nRole});USERS=r.users;UI.nLogin="";UI.nPass="";status("Compte créé")}catch(e){status(e.message)}render()},
  delUser:async(id,b)=>{if(!confirm2(b,"Supprimer ce compte ?"))return;try{const r=await api("delUser",{login:id});USERS=r.users;status("Compte supprimé")}catch(e){status(e.message)}render()},
  changePw:async()=>{try{const r=await api("password",{old:UI.pwOld,new:UI.pwNew});CSRF=r.csrf||CSRF;UI.pwOld="";UI.pwNew="";status("Mot de passe modifié")}catch(e){status(e.message)}render()},
  loadExample:(id,b)=>{if(!confirm2(b,"Remplacer par l'exemple ?"))return;commit(()=>{S=example()});S.exemple=false;UI.sel=null;render()},
  wipe:(id,b)=>{if(!confirm2(b,"Tout effacer ?"))return;commit(()=>{const e=example();S=Object.assign(e,{plats:[],ingredients:[],preparations:[],formules:[],charges:[]});S.settings.nom="";S.style.sousTitre="";S.style.pied=""});S.exemple=false;UI.sel=null;render()}
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f){e.preventDefault();f(b.dataset.id,b,e)}});

/* ================= import / export ================= */
const csv=rows=>"﻿"+rows.map(r=>r.map(v=>{let s=String(v);if(typeof v==="number")s=s.replace(".",",");return `"${s.replace(/"/g,'""')}"`}).join(";")).join("\n");
async function dl(name,text,type){try{const u=URL.createObjectURL(new Blob([text],{type:type+";charset=utf-8"})),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);status("Fichier téléchargé")}catch(e){status("Téléchargement impossible")}}
function parseReel(text){const out=[];
  for(const raw of String(text||"").split(/\r?\n/)){const l=raw.trim();if(!l)continue;const m=l.match(/^"?(.*?)"?\s*[;,\t]\s*"?(-?\d+(?:[.,]\d+)?)"?\s*$/);if(!m)continue;const nom=m[1].trim(),qte=num(m[2]);if(!nom||/^(produit|article|nom|libell)/i.test(nom))continue;
    const n=norm(nom),all=[...S.plats,...S.formules],hit=all.find(p=>norm(p.nom)===n)||all.find(p=>n.length>3&&(norm(p.nom).includes(n)||n.includes(norm(p.nom))));out.push({id:uid(),nom,qte,ref:hit?.id||""})}
  if(!out.length){status("Aucune ligne reconnue : une ligne par produit, le nom puis la quantité");return}
  commit(()=>S.reel.lignes=out);render();status(`${out.length} lignes importées`)}
async function upload(t){const f=t.files?.[0];if(!f)return;const kind=t.dataset.up;if(RO&&kind!=="reel")return;
  try{if(kind==="logo"){let u=await resizeImg(f,320,"image/png");if(u.length>90000)u=await resizeImg(f,320,"image/jpeg");if(u.length>90000){status("Logo trop lourd, essayez une image plus simple");return}commit(()=>S.style.logo=u);render()}
  else if(kind==="photo"){status("Envoi de la photo…");const fd=new FormData();fd.append("f",await resizeBlob(f,1600),"photo.jpg");const r=await api("photo",fd);const p=PLAT(t.dataset.id);if(p){commit(()=>p.photo=r.url);render()}status("Photo ajoutée")}
  else if(kind==="reel"){UI.reelText=await f.text();parseReel(UI.reelText)}
  else if(kind==="json"){const s=migrate(JSON.parse(await f.text()));if(!Array.isArray(s.plats))throw 0;commit(()=>{S=s});UI.sel=null;render();status("Sauvegarde importée")}}
  catch(e){status(kind==="photo"?"La photo n'a pas pu être envoyée":"Fichier illisible")}}
function loadImg(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=rej;img.src=URL.createObjectURL(file)})}
async function drawScaled(file,max){const img=await loadImg(file),k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k)||1;c.height=Math.round(img.height*k)||1;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);return c}
async function resizeImg(file,max,type){const c=await drawScaled(file,max);if(type==="image/png"){const c2=document.createElement("canvas");c2.width=c.width;c2.height=c.height;const img=await loadImg(file);c2.getContext("2d").drawImage(img,0,0,c.width,c.height);return c2.toDataURL(type)}return c.toDataURL(type,.85)}
async function resizeBlob(file,max){const c=await drawScaled(file,max);return new Promise((r,j)=>c.toBlob(b=>b?r(b):j(new Error("blob")),"image/jpeg",.82))}
async function toDataURL(u){const r=await fetch(u);const b=await r.blob();return new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)})}
const FONTS=`<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Inter:wght@400;500;600&family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap" rel="stylesheet">`;
const MENU_CSS=`.mn{--acc:#c8341b;max-width:680px;margin:0 auto;padding:40px clamp(18px,5vw,56px);background:#fff;color:#1b1714;border:1px solid #e6e0db;box-sizing:border-box}
.mn h1{margin:0;text-align:center;line-height:1.1;color:#1b1714}
.mn p{margin:.35em 0}
.mn-logo{display:block;max-height:90px;max-width:200px;margin:0 auto 14px}
.mn-sub{text-align:center;color:#6b625b}
.mn-cat{margin:30px 0 8px;color:var(--acc)}
.mn-it{display:grid;grid-template-columns:minmax(0,1fr) 0 auto;column-gap:14px;margin:12px 0;break-inside:avoid}
.mn-n{font-weight:600}
.mn-n sup{font-size:.62em;color:#8a817a;font-weight:400;margin-left:3px;font-family:Inter,sans-serif}
.mn-d{grid-column:1/-1;color:#6b625b;font-size:.92em}
.mn-p{white-space:nowrap;font-weight:600}
.mn-dots{display:none}
.mn-hi .mn-n::after{content:" · suggestion du chef";font-weight:400;font-style:italic;color:var(--acc);font-size:.82em}
.mn-foot{margin-top:34px;padding-top:14px;border-top:1px solid #e6e0db;font:12.5px/1.5 Inter,sans-serif;color:#6b625b;text-align:center}
.mn-qr{display:flex;gap:12px;align-items:center;justify-content:center;margin-top:14px;text-align:left}
.mn-qr svg{width:84px;height:84px}
.mn-bistrot{font-family:"Playfair Display",Georgia,serif}
.mn-bistrot h1{font-size:clamp(32px,6vw,44px);font-weight:600}
.mn-bistrot .mn-cat{font:italic 400 26px "Playfair Display",Georgia,serif;text-align:center}
.mn-bistrot .mn-it{grid-template-columns:minmax(0,max-content) minmax(16px,1fr) auto;align-items:baseline}
.mn-bistrot .mn-n{font-size:18px}
.mn-bistrot .mn-dots{display:block;border-bottom:1px dotted #8a817a;transform:translateY(-4px)}
.mn-bistrot .mn-p{font-size:17px}
.mn-moderne{font-family:Inter,sans-serif}
.mn-moderne h1{font:800 clamp(30px,6vw,42px)/1.05 Archivo,Inter,sans-serif;text-align:left;letter-spacing:-.02em}
.mn-moderne .mn-sub{text-align:left}
.mn-moderne .mn-logo{margin:0 0 14px}
.mn-moderne .mn-cat{font:800 15px Archivo,sans-serif;border-bottom:2px solid var(--acc);padding-bottom:6px;text-transform:uppercase;letter-spacing:.06em}
.mn-moderne .mn-n{font-size:16px}
.mn-elegant{font-family:"Cormorant Garamond",Georgia,serif;text-align:center}
.mn-elegant h1{font-size:clamp(34px,6vw,48px);font-weight:500;font-style:italic}
.mn-elegant .mn-cat{font-size:20px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;margin-top:34px}
.mn-elegant .mn-it{display:block;margin:18px 0}
.mn-elegant .mn-n{font-size:21px;display:block;font-weight:600}
.mn-elegant .mn-d{display:block;font-style:italic;font-size:17px}
.mn-elegant .mn-p{display:block;color:var(--acc);margin-top:2px;font-size:17px}
.mn-elegant .mn-hi .mn-n::after{content:""}
.mn-elegant .mn-hi .mn-n::before{content:"✦ ";color:var(--acc)}`;
document.head.insertAdjacentHTML("beforeend",`<style>${MENU_CSS}</style>`);
const docWrap=(title,css,body,fonts)=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${fonts?`<link rel="stylesheet" href="${fonts}">`:FONTS}<style>${css}</style></head><body>${body}</body></html>`;
const menuDoc=fonts=>docWrap(S.style.titre||S.settings.nom||"Carte",`body{margin:0;background:#f1ece7;padding:24px 10px}${MENU_CSS}@media print{body{background:#fff;padding:0}.mn{border:none;max-width:none}}`,menuInner(),fonts);
async function ficheDoc(p){let img="";const src=safeImg(p.photo);if(src)try{img=await toDataURL(src)}catch(e){}const n=num(UI.n)||1,c=calc(p);
  return docWrap("Fiche – "+p.nom,`body{font:15px/1.5 Inter,system-ui,sans-serif;color:#1b1714;max-width:820px;margin:0 auto;padding:28px 18px}h1{font:800 32px Archivo,sans-serif;margin:0}h2{font:700 18px Archivo,sans-serif;margin:24px 0 8px}table{border-collapse:collapse;width:100%}th,td{padding:6px;border-bottom:1px solid #ddd;text-align:right}th:first-child,td:first-child{text-align:left}th{border-bottom:1px solid #000;font-size:13px;color:#555}.note{color:#666;font-size:13px}.tag{font-size:11px;background:#eee;padding:1px 6px;border-radius:9px}img{max-width:100%;max-height:340px;border-radius:8px}ol li{margin:6px 0}.meta{display:flex;gap:28px;flex-wrap:wrap;margin-top:12px}.meta b{display:block;font-size:20px}`,
  `<h1>${esc(p.nom)}</h1><p class="note">${esc(CAT(p.cat)?.nom||"")} · fiche technique ${esc(S.settings.nom||"")} · ${esc(fdate(today()))}</p>
  <div class="meta"><div><b>${nf(n)}</b>portion${n>1?"s":""}</div><div><b>${esc(eur(c.cout))}</b>coût / portion</div><div><b>${nf(num(p.temps))} min</b>main-d'œuvre / portion</div><div><b>${esc(eur(num(p.prix)))}</b>prix de vente</div></div>
  ${img?`<h2>Dressage</h2><img src="${img}" alt="">`:""}<h2>Ingrédients</h2>${scaledTable(p,n).replace(/ class="hide-s"/g,"")}
  <h2>Allergènes</h2><p>${esc(allergTxt(p.lignes))}</p>${p.etapes?`<h2>Préparation</h2><ol>${p.etapes.split(/\n+/).filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>`:""}`)}

/* ================= serveur ================= */
let CSRF=document.querySelector('meta[name="csrf"]')?.content||"",VER=0,ME={login:"",role:"lecteur"},PUBLIC=false,USERS=null;
const publicUrl=()=>new URL("carte.php",location.href).href;
async function api(action,body){const o={method:body?"POST":"GET",headers:{"X-CSRF":CSRF},credentials:"same-origin"};
  if(body instanceof FormData)o.body=body;else if(body){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
  const r=await fetch("api.php?action="+encodeURIComponent(action),o);const j=await r.json().catch(()=>({}));
  if(r.status===401){status("Session expirée : rechargement…");setTimeout(()=>location.reload(),1500)}
  if(!r.ok){const e=new Error(j.error||"Erreur du serveur ("+r.status+")");e.status=r.status;e.data=j;throw e}return j}
async function loadVersions(){try{VERSIONS=(await api("versions")).versions||[]}catch(e){VERSIONS=[]}}
function loadState(js){S=migrate(JSON.parse(js));lastSaved=JSON.stringify(S)===js?js:"";if(UI.sel&&!PLAT(UI.sel))UI.sel=null}
const firstDish=()=>(S.plats.find(p=>p.cat==="c-pla")||S.plats[0])?.id||null;
Object.assign(UI,{nLogin:"",nPass:"",nRole:"editeur",pwOld:"",pwNew:""});
(async()=>{try{const j=await api("load");ME=j.user;PUBLIC=!!j.public;RO=ME.role==="lecteur";VER=j.version||0;
  if(j.etat)loadState(j.etat);else{S=example();lastSaved=""}
  UI.sel=firstDish();await loadVersions();render();status(RO?"Lecture seule":S.exemple?"Exemple : vos modifications seront enregistrées":"Enregistré")}
  catch(e){status(e.message||"Serveur injoignable")}})();
setInterval(async()=>{if(saveT||saving||document.hidden||!VER&&!lastSaved)return;try{const r=await api("version");if(r.version===VER)return;const j=await api("load");
  if(saveT||saving||document.activeElement?.matches?.("#view input,#view textarea"))return;VER=j.version;if(j.etat){loadState(j.etat);hist=[];render();status("Mis à jour par un membre de l'équipe")}}catch(e){}},20000);
}
