const $=s=>document.querySelector(s), C=window.KMS_CONFIG||{}, DEF=window.KMS.settings;
const sb=C.url&&C.key&&window.supabase?supabase.createClient(C.url,C.key):null;
let D=window.KMS, user=null, isAdmin=false, recovery=false, tab="dash", edit, q="", f={platform:"",category:"",level:"",sort:"date"}, limit=9;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okUrl=u=>/^https?:\/\/\S+$/i.test(u||""), link=u=>okUrl(u)?esc(u):"";
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}, put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const today=()=>new Date().toLocaleDateString("sv");
const pub=()=>D.prompt.filter(p=>p.status==="publié"&&(!p.date||p.date<=today()));
const on=k=>D[k].filter(x=>x.active!==false).sort((a,b)=>(a.order||0)-(b.order||0));
const names=(k,field)=>[...new Set([...D[k].map(x=>x.name),...D.prompt.map(p=>p[field])])].filter(Boolean);
const LV=["débutant","intermédiaire","avancé"];
const btn=(u,l,c="btn-kms")=>link(u)?`<a class="btn ${c}" href="${link(u)}" target="_blank" rel="noopener">${esc(l)}</a>`:"";
function toast(m){const t=$("#toast");t.textContent=m;t.style.display="block";clearTimeout(t.h);t.h=setTimeout(()=>t.style.display="none",3000)}

function apply(rows){
 const n={settings:{...DEF},prompt:[],category:[],platform:[],resource:[],product:[],video:[],social:[]};
 rows.forEach(x=>{if(x.kind==="settings")n.settings={...DEF,...x.data};else n[x.kind]?.push(x.data)});D=n;
}
async function load(){
 if(!sb)return;
 user=(await sb.auth.getSession()).data.session?.user||null;
 isAdmin=!!user&&(await sb.rpc("is_admin")).data===true;
 const r=await sb.from("items").select("kind,data");
 if(r.error)return toast("Base inaccessible : dernier contenu connu affiché");
 apply(r.data);if(!isAdmin)put("kms_cache",r.data);
}
async function write(kind,o){
 const active=kind==="prompt"?o.status==="publié":o.active!==false;
 const r=await sb.from("items").upsert({id:o.id,kind,active,data:o});
 if(r.error){toast("Échec : "+r.error.message);return false}
 await load();return true;
}
async function copy(id){
 const p=D.prompt.find(x=>x.id===id);let ok=true;
 try{await navigator.clipboard.writeText(p.text)}catch(e){const a=document.createElement("textarea");a.value=p.text;document.body.append(a);a.select();ok=document.execCommand("copy");a.remove()}
 if(!ok)return toast("Copie impossible : sélectionnez le texte");
 document.querySelectorAll(`[data-copy="${CSS.escape(id)}"]`).forEach(b=>{const t=b.textContent;b.textContent="Copié ✓";setTimeout(()=>b.textContent=t,2000)});
 toast("Prompt copié !");
 if(sb){const r=await sb.rpc("increment_copy",{pid:id});if(!r.error)p.copies=(p.copies||0)+1}
}

const wrap=(t,h)=>`<div class="container py-5"><h1 class="mb-4">${t}</h1>${h}</div>`;
const cols=(l,fn)=>l.length?`<div class="row g-4">${l.map(x=>`<div class="col-md-6 col-lg-4">${fn(x)}</div>`).join("")}</div>`:`<p>Rien à afficher pour le moment.</p>`;
const card=p=>`<article class="carte d-flex flex-column">${link(p.image)?`<img src="${link(p.image)}" alt="" loading="lazy" class="mb-3">`:""}<div>${[p.platform,p.category,p.level].map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
<h3><a class="t" href="#/p/${esc(p.slug)}">${esc(p.title)}</a></h3><p class="flex-grow-1">${esc(p.desc)}</p><small class="mb-2">${esc(p.date)}</small><div class="d-flex gap-2"><button class="btn btn-kms" data-copy="${esc(p.id)}">Copier</button><a class="btn btn-outline-secondary" href="#/p/${esc(p.slug)}">Voir le prompt</a></div></article>`;
const tile=(k,v)=>`<a href="#/explorer" class="text-decoration-none" data-go="${k}" data-v="${esc(v)}"><div class="carte"><h3>${esc(v)}</h3>${pub().filter(p=>p[k]===v).length} prompt(s)</div></a>`;
const options=(l,v,first)=>(first?`<option value="">${first}</option>`:"")+l.map(x=>`<option ${x===v?"selected":""}>${esc(x)}</option>`).join("");
function results(){
 const l=pub().filter(p=>["platform","category","level"].every(k=>!f[k]||p[k]===f[k])&&[p.title,p.desc,p.tags,p.text].join(" ").toLowerCase().includes(q.toLowerCase()));
 l.sort((a,b)=>f.sort==="pop"?(b.copies||0)-(a.copies||0):String(b.date).localeCompare(a.date));
 return cols(l.slice(0,limit),card)+(l.length>limit?`<button class="btn btn-outline-secondary mt-4" data-act="more">Afficher plus</button>`:"");
}
function explorer(){
 const sel=(k,l,first)=>`<div class="col-6 col-md-2"><select class="form-select" data-f="${k}" aria-label="${first}">${options(l,f[k],first)}</select></div>`;
 return wrap("Explorer les prompts",`<div class="row g-2 mb-4"><div class="col-md-4"><input id="q" class="form-control" placeholder="Rechercher…" aria-label="Rechercher" value="${esc(q)}"></div>${sel("platform",names("platform","platform"),"Plateformes")}${sel("category",names("category","category"),"Catégories")}${sel("level",LV,"Niveaux")}<div class="col-6 col-md-2"><select class="form-select" data-f="sort" aria-label="Tri"><option value="date">Plus récents</option><option value="pop" ${f.sort==="pop"?"selected":""}>Populaires</option></select></div></div><div id="res">${results()}</div>`);
}
function home(){
 const S=D.settings, stat=(n,t)=>`<span class="stat me-4"><b>${n}</b>${t}</span>`;
 return `<section class="hero"><div class="container"><h1>Tes meilleurs prompts IA, au même endroit.</h1><p>Découvre, copie et utilise des prompts pratiques pour exploiter l'intelligence artificielle dans tes études, ton activité professionnelle et ton business.</p>
<form id="search" class="input-group input-group-lg my-4" style="max-width:640px"><input class="form-control" name="q" aria-label="Rechercher" placeholder="Rechercher : business, cours…"><button class="btn btn-kms">Rechercher</button></form>
<a class="btn btn-kms btn-lg me-2 mb-2" href="#/explorer">Explorer les prompts</a><a class="btn btn-outline-light btn-lg mb-2" href="#/plateformes">Découvrir les outils IA</a>
${S.stats?`<div class="mt-4">${stat(pub().length,"prompts")}${stat(names("category","category").length,"catégories")}${stat(on("platform").length,"plateformes IA")}</div>`:""}</div></section>
${S.recommandes?`<div class="container pt-5"><h2 class="mb-4">Prompts populaires</h2>${cols(pub().filter(p=>p.reco),card)}</div>`:""}
${S.categories?`<div class="container pt-5"><h2 class="mb-4">Catégories</h2>${cols(names("category","category"),c=>tile("category",c))}</div>`:""}`;
}
function detail(slug){
 const p=(isAdmin?D.prompt:pub()).find(x=>x.slug===slug);if(!p)return wrap("Prompt introuvable",`<a href="#/explorer">Voir tous les prompts</a>`);
 const y=(p.video||"").match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/), sim=pub().filter(x=>x.category===p.category&&x.id!==p.id).slice(0,3);
 return wrap(esc(p.title),`<p class="lead">${esc(p.desc)}</p><p>${[p.platform,p.category,p.level,p.duration,...(p.tags||"").split(",")].filter(Boolean).map(t=>`<span class="tag">${esc(t.trim())}</span>`).join("")}</p>
<p><strong>Objectif :</strong> ${esc(p.goal)}</p><p><strong>Utilisation :</strong> ${esc(p.how||"Copiez le prompt, collez-le dans la plateforme, adaptez les détails à votre cas, puis vérifiez la réponse.")}</p>
<div class="d-flex flex-wrap gap-2"><button class="btn btn-kms" data-copy="${esc(p.id)}">Copier le prompt</button>${btn(p.url,"Ouvrir "+p.platform,"btn-outline-secondary")}<button class="btn btn-outline-secondary" data-act="share">Partager</button></div>
<pre class="prompt mt-4"><code>${esc(p.text)}</code></pre>${y?`<div class="ratio ratio-16x9"><iframe src="https://www.youtube-nocookie.com/embed/${y[1]}" title="Vidéo" allowfullscreen></iframe></div>`:""}${sim.length?`<h2 class="mt-5 mb-3">Prompts similaires</h2>${cols(sim,card)}`:""}`);
}
const platforms=()=>wrap("Plateformes IA",cols(on("platform"),x=>`<div class="carte"><h3>${link(x.icon)?`<img src="${link(x.icon)}" alt="" style="width:32px;aspect-ratio:1" class="me-2">`:esc(x.icon)+" "}${esc(x.name)}</h3><p>${esc(x.desc)}</p><div class="d-flex gap-2">${btn(x.url,"Site officiel")}<a class="btn btn-outline-secondary" href="#/explorer" data-go="platform" data-v="${esc(x.name)}">Prompts</a></div></div>`));
const resources=()=>wrap("Liens et ressources",cols(on("resource"),x=>`<div class="carte">${link(x.image)?`<img src="${link(x.image)}" alt="" loading="lazy" class="mb-3">`:""}<div>${[x.type,x.category,x.platform].filter(Boolean).map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div><h3>${esc(x.title)}</h3><p>${esc(x.desc)}</p>${btn(x.url,"Ouvrir")}</div>`));

const ytid=u=>(u||"").match(/(?:[?&]v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/)?.[1];
const player=id=>`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" title="Vidéo YouTube" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
const ICONS={facebook:"facebook",youtube:"youtube",instagram:"instagram",tiktok:"tiktok",whatsapp:"whatsapp",linkedin:"linkedin",telegram:"telegram",x:"twitter-x"};
const ico=x=>link(x.icon)?`<img class="ico" src="${link(x.icon)}" alt="">`:`<i class="bi bi-${ICONS[x.name.trim().toLowerCase()]||"link-45deg"}"></i>`;
const socialList=()=>on("social").filter(x=>okUrl(x.url));
const socials=()=>wrap("Mes réseaux sociaux",cols(socialList(),x=>`<a class="carte social text-decoration-none" href="${link(x.url)}" target="_blank" rel="noopener">${ico(x)}<span>${esc(x.name)}</span></a>`));
const products=()=>wrap("Mes produits",cols(on("product"),x=>`<div class="carte d-flex flex-column">${link(x.image)?`<img src="${link(x.image)}" alt="" loading="lazy" class="mb-3">`:""}<div><span class="tag">${esc(x.type)}</span></div><h3>${esc(x.title)}</h3><p class="flex-grow-1">${esc(x.desc)}</p><p class="fw-bold">${esc(x.price)}</p>${btn(x.url,x.label||"Voir le produit")}</div>`));
const videos=()=>wrap("Mes vidéos YouTube",cols(on("video").filter(x=>ytid(x.url)),x=>`<div class="carte"><div class="ratio ratio-16x9 mb-3"><button class="yt" data-yt="${ytid(x.url)}" aria-label="Lire la vidéo"><img src="https://img.youtube.com/vi/${ytid(x.url)}/hqdefault.jpg" alt="" loading="lazy"><i class="bi bi-play-fill"></i></button></div><h3>${esc(x.title)}</h3><p>${esc(x.desc)}</p></div>`));
const act=[["active","Actif","check"]], ord=["order","Ordre d'affichage","number"];
const F={
 prompt:[["title","Titre"],["slug","Slug (vide = automatique)"],["desc","Description courte","area"],["text","Texte intégral","area"],["how","Instructions d'utilisation","area"],["platform","Plateforme","select",()=>names("platform","platform")],["category","Catégorie","select",()=>names("category","category")],["level","Niveau","select",()=>LV],["status","Statut","select",()=>["brouillon","publié","archivé"]],["goal","Objectif"],["duration","Durée estimée"],["url","URL de la plateforme","url"],["image","Image (URL)","url"],["video","Vidéo YouTube (URL)","url"],["tags","Tags (virgules)"],["date","Date de publication","date"],["reco","Recommandé","check"]],
 category:[["name","Nom"],...act],
 platform:[["name","Nom"],["desc","Description","area"],["url","URL officielle","url"],["icon","Icône (emoji ou URL d'image)"],...act],
 resource:[["title","Titre"],["desc","Description","area"],["url","URL","url"],["type","Type","select",()=>["Plateforme IA","Tutoriel YouTube","Formation","Document PDF","Site utile","Outil gratuit","Ressource pédagogique"]],["category","Catégorie","select",()=>names("category","category")],["platform","Plateforme","select",()=>["",...names("platform","platform")]],["image","Image (URL)","url"],["order","Ordre d'affichage","number"],...act],
 product:[["title","Titre"],["desc","Description","area"],["type","Type","select",()=>["Ebook","Livre","Formation","Autre"]],["price","Prix affiché (ex. 2 000 FCFA)"],["url","Lien de vente (Chariow ou autre)","url"],["label","Texte du bouton"],["image","Image (URL)","url"],ord,...act],
 video:[["title","Titre"],["desc","Description","area"],["url","Lien YouTube","url"],ord,...act],
 social:[["name","Réseau (Facebook, TikTok, WhatsApp…)"],["url","Lien du profil","url"],["icon","Image (URL, facultatif)","url"],ord,...act],
 settings:[["name","Nom du site"],["slogan","Slogan"],["logo","Logo (URL ou chemin)"],["email","Email de contact","email"],["kms","Lien KMS DIGITAL LEARNING","url"],["footer","Pied de page"],["nuit","Couleur principale","color"],["orange","Couleur d'accent","color"],["stats","Afficher les statistiques","check"],["recommandes","Afficher les prompts populaires","check"],["categories","Afficher les catégories","check"]]};
function form(kind,o){
 const field=([n,l,t="text",list])=>{const v=o[n]??"";
  if(t==="check")return `<div class="col-md-4"><label><input type="checkbox" name="${n}" ${v||(n==="active"&&o[n]===undefined)?"checked":""}> ${l}</label></div>`;
  const i=t==="area"?`<textarea class="form-control" name="${n}" rows="${n==="text"?12:2}" ${n==="text"?"required":""}>${esc(v)}</textarea>`:t==="select"?`<select class="form-select" name="${n}">${options(list(),v)}</select>`:`<input class="form-control" type="${t}" name="${n}" value="${esc(v)}" ${["name","title"].includes(n)?"required":""}>`;
  return `<div class="${t==="area"?"col-12":"col-md-4"}"><label class="w-100">${l}${i}</label></div>`};
 return `<form id="item" data-kind="${kind}" class="row g-3">${F[kind].map(field).join("")}<div><button class="btn btn-kms me-2">Enregistrer</button>${kind==="settings"?"":`<button type="button" class="btn btn-outline-secondary" data-act="back">Annuler</button>`}</div></form>`;
}
const passForm=()=>`<form id="pass" class="carte" style="max-width:420px"><label class="w-100 mb-3">Nouveau mot de passe (8 caractères minimum)<input class="form-control" type="password" name="password" minlength="8" required autocomplete="new-password"></label><button class="btn btn-kms">Changer le mot de passe</button></form>`;
function admin(){
 if(!sb)return wrap("Administration","<p>Configurez Supabase dans assets/config.js (voir README) pour activer l'administration.</p>");
 if(recovery)return wrap("Nouveau mot de passe",passForm());
 if(!user)return wrap("Connexion administrateur",`<form id="login" class="carte" style="max-width:420px"><label class="w-100 mb-3">Email<input class="form-control" type="email" name="email" required></label><label class="w-100 mb-3">Mot de passe<input class="form-control" type="password" name="password" required></label><button class="btn btn-kms me-2">Se connecter</button><button type="button" class="btn btn-link" data-act="forgot">Mot de passe oublié</button></form>`);
 const out=`<button class="btn btn-sm btn-outline-danger" data-act="logout">Déconnexion</button>`;
 if(!isAdmin)return wrap("Accès refusé",`<p>Ce compte n'est pas administrateur.</p>${out}`);
 const T={dash:"Tableau de bord",prompt:"Prompts",category:"Catégories",platform:"Plateformes IA",resource:"Ressources",product:"Mes produits",video:"Vidéos YouTube",social:"Réseaux sociaux",settings:"Paramètres",me:"Mon profil"};
 let h;
 if(tab==="dash"){const P=D.prompt;h=cols([["Prompts",P.length],["Publiés",P.filter(p=>p.status==="publié").length],["Brouillons",P.filter(p=>p.status==="brouillon").length],["Catégories",D.category.length],["Plateformes",D.platform.length],["Produits",D.product.length],["Vidéos",D.video.length],["Copies",P.reduce((s,p)=>s+(p.copies||0),0)]],([l,n])=>`<div class="carte"><div class="stat"><b>${n}</b></div>${l}</div>`)+`<h2 class="mt-4">Derniers prompts</h2><ul>${[...P].sort((a,b)=>b.id.localeCompare(a.id)).slice(0,5).map(p=>`<li>${esc(p.title)}</li>`).join("")}</ul>`}
 else if(tab==="me")h=`<p>${esc(user.email)}</p>${passForm()}`;
 else if(tab==="settings")h=form("settings",D.settings);
 else if(edit)h=form(tab,edit);
 else h=`<button class="btn btn-kms mb-3" data-act="new">Ajouter</button><div class="table-responsive"><table class="table align-middle">${D[tab].map(x=>`<tr><td>${esc(x.title||x.name)}</td><td>${esc(x.status||(x.active===false?"inactif":"actif"))}</td><td class="text-end">${[["edit","Modifier"],...(tab==="prompt"?[["dup","Dupliquer"],["pub",x.status==="publié"?"Dépublier":"Publier"],["arc","Archiver"]]:[]),["del","Supprimer"]].map(([a,l])=>`<button class="btn btn-sm btn-outline-secondary m-1" data-act="${a}" data-id="${esc(x.id)}">${l}</button>`).join("")}${tab==="prompt"?`<a class="btn btn-sm btn-outline-secondary m-1" href="#/p/${esc(x.slug)}">Prévisualiser</a>`:""}</td></tr>`).join("")}</table></div>`;
 const I={dash:"speedometer2",prompt:"chat-square-text",category:"grid",platform:"cpu",resource:"link-45deg",product:"bag",video:"play-btn",social:"share",settings:"gear",me:"person"};
 return `<div class="container py-4 adm"><aside class="side" aria-label="Menu administration">${Object.entries(T).map(([k,l])=>`<button class="${k===tab?"on":""}" data-tab="${k}"><i class="bi bi-${I[k]}"></i>${l}</button>`).join("")}${out}</aside><section><h1 class="mb-4">${T[tab]}</h1>${h}</section></div>`;
}
function render(){
 const h=location.hash||"#/", S=D.settings;
 for(const k of ["nuit","orange"])document.documentElement.style.setProperty("--"+k,S[k]);
 $("#brand").innerHTML=(S.logo?`<img src="${esc(S.logo)}" alt="">`:"")+esc(S.name);
 const about=()=>wrap("À propos",`<p class="lead">KMS PROMPT LIBRARY est une bibliothèque de ressources dédiée à l'utilisation pratique de l'intelligence artificielle. Notre objectif est de rendre les outils IA plus accessibles aux étudiants, enseignants, entrepreneurs et créateurs de contenu.</p><p>Une initiative de KMS DIGITAL LEARNING.</p>${btn(S.kms,"Visiter KMS DIGITAL LEARNING")}`);
 const pages={"#/":home,"#/explorer":explorer,"#/categories":()=>wrap("Catégories",cols(names("category","category"),c=>tile("category",c))),"#/plateformes":platforms,"#/ressources":resources,"#/produits":products,"#/videos":videos,"#/reseaux":socials,"#/apropos":about,"#admin":admin};
 $("#app").innerHTML=h.startsWith("#/p/")?detail(h.slice(4)):(pages[h]||home)();
 document.querySelectorAll("nav a").forEach(a=>a.classList.toggle("active",a.getAttribute("href")===h));
 document.title=($("#app h1")&&h!=="#/"?$("#app h1").textContent+" | ":"")+S.name;
 $("#foot").innerHTML=`<div class="container"><p>${esc(S.slogan)}</p>${[...socialList(),...(okUrl(S.kms)?[{name:"KMS DIGITAL LEARNING",url:S.kms}]:[])].map(x=>`<a href="${link(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join("")}${S.email?`<a href="mailto:${esc(S.email)}">${esc(S.email)}</a>`:""}<div class="mt-3">${esc(S.footer)}</div></div>`;
}
document.addEventListener("click",async e=>{
 const t=e.target.closest("[data-copy],[data-act],[data-tab],[data-go],[data-yt]");if(!t)return;const d=t.dataset;
 if(d.copy)return copy(d.copy);
 if(d.yt){t.parentElement.innerHTML=player(d.yt);return}
 if(d.go){q="";f={platform:"",category:"",level:"",sort:"date",[d.go]:d.v};return}
 if(d.tab){tab=d.tab;edit=null;return render()}
 const x=d.id&&D[tab].find(i=>i.id===d.id), a=d.act;
 if(a==="more"){limit+=9;$("#res").innerHTML=results();return}
 if(a==="share"){try{if(navigator.share)await navigator.share({title:document.title,url:location.href});else{await navigator.clipboard.writeText(location.href);toast("Lien copié")}}catch(e){}return}
 if(a==="forgot"){const m=$("#login [name=email]").value;if(!m)return toast("Saisissez d'abord votre email");const r=await sb.auth.resetPasswordForEmail(m,{redirectTo:location.origin+location.pathname});return toast(r.error?r.error.message:"Email de réinitialisation envoyé")}
 if(a==="logout"){await sb.auth.signOut();return location.reload()}
 if(a==="new")edit=tab==="prompt"?{status:"brouillon",date:today()}:{};
 if(a==="back")edit=null;
 if(a==="edit")edit=x;
 if(a==="dup")await write("prompt",{...x,id:"p"+Date.now(),title:x.title+" (copie)",slug:x.slug+"-"+Date.now().toString(36),status:"brouillon",copies:0});
 if(a==="pub")await write("prompt",{...x,status:x.status==="publié"?"brouillon":"publié"});
 if(a==="arc")await write("prompt",{...x,status:"archivé"});
 if(a==="del"&&confirm("Supprimer définitivement ?")){const r=await sb.from("items").delete().eq("id",x.id);if(r.error)toast(r.error.message);else await load()}
 render();
});
document.addEventListener("submit",async e=>{
 e.preventDefault();const el=e.target,v=Object.fromEntries(new FormData(el));
 if(el.id==="search"){q=v.q;f={platform:"",category:"",level:"",sort:"date"};location.hash="#/explorer"}
 if(el.id==="login"){const r=await sb.auth.signInWithPassword(v);if(r.error)return toast("Email ou mot de passe incorrect");await load();render()}
 if(el.id==="pass"){const r=await sb.auth.updateUser(v);if(r.error)return toast(r.error.message);recovery=false;toast("Mot de passe modifié");await load();render()}
 if(el.id==="item"){
  const k=el.dataset.kind, old=k==="settings"?D.settings:edit;
  for(const [n,l,t] of F[k]){if(t==="check")v[n]=!!v[n];else{v[n]=v[n].trim();if(t==="url"&&v[n]&&!okUrl(v[n]))return toast(l+" : adresse invalide (https://…)")}}
  if(["resource","product","video","social"].includes(k)&&!v.url)return toast("Le lien est obligatoire");
  if(k==="video"&&!ytid(v.url))return toast("Lien YouTube non reconnu");
  const o={...old,...v,id:k==="settings"?"settings":old.id||k[0]+Date.now()};
  if(k==="prompt"){o.slug=(o.slug||o.title).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");if(D.prompt.some(p=>p.id!==o.id&&p.slug===o.slug))o.slug+="-"+Date.now().toString(36)}
  if(await write(k,o)){edit=null;toast("Enregistré");render()}
 }
});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="q")q=t.value;else if(t.dataset.f)f[t.dataset.f]=t.value;else return;limit=9;$("#res").innerHTML=results()});
function theme(t){document.documentElement.dataset.bsTheme=t;$("#theme").textContent=t==="dark"?"Mode clair":"Mode sombre"}
$("#theme").onclick=()=>{const t=document.documentElement.dataset.bsTheme==="dark"?"light":"dark";theme(t);put("kms_theme",t)};
theme(get("kms_theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"));
addEventListener("hashchange",()=>{if(location.hash.includes("access_token"))return;edit=null;render();scrollTo(0,0);});
if(sb)sb.auth.onAuthStateChange(ev=>{if(ev==="PASSWORD_RECOVERY"){recovery=true;location.hash="#admin";setTimeout(render)}});
const done=()=>$("#loader").classList.add("off"), cached=sb&&get("kms_cache");
if(cached)apply(cached);
let shown="";
const show=()=>{shown=JSON.stringify(D);render();done()};
if(!sb||(cached&&location.hash!=="#admin"))show();
const wait=setTimeout(show,4000);
load().catch(()=>toast("Connexion impossible")).then(()=>{clearTimeout(wait);if(JSON.stringify(D)!==shown||location.hash==="#admin")show()});
addEventListener("scroll",()=>$("#up").classList.toggle("on",scrollY>400));
$("#up").onclick=()=>scrollTo({top:0,behavior:"smooth"});
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
