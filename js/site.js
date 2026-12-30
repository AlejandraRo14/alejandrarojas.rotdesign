/* Contenido, idioma, filtros, casos y navegación. Funciona sin las librerías ni la intro 3D. */
{
let L='en';
try{const s=localStorage.getItem('arot-lang');if(T[s])L=s}catch(e){}
const emit=n=>dispatchEvent(new Event(n));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const tx=v=>typeof v==='string'?v:v[L],src=k=>`img/${k}.webp`,pad=n=>String(n).padStart(2,'0');
const motion=document.documentElement.classList.contains('motion'),EASE='cubic-bezier(.2,.8,.2,1)';

/* ---------- portada de Rotaria ----------
   Si subes una portada propia, escribe aquí 'img/rotaria-cover.webp' */
const ROTARIA_COVER='';
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
let rotariaURL='';
const rotaria=(async()=>{
 if(ROTARIA_COVER)return rotariaURL=ROTARIA_COVER;
 const [star]=await Promise.all([loadImg(src('54884e88')),document.fonts.load('400 200px "Bebas Neue"').catch(()=>{})]);
 const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1440;c.height=900;
 x.fillStyle='#000';x.fillRect(0,0,1440,900);
 const h=480,w=h*star.naturalWidth/star.naturalHeight;x.drawImage(star,1440-w-52,48,w,h);
 x.fillStyle='#fff';x.font='400 430px "Bebas Neue",Impact,sans-serif';x.textBaseline='alphabetic';x.fillText('ROTARIA',52,850);
 return rotariaURL=c.toDataURL('image/png')})();
const dims=p=>SIZE[p.star?'rotaria':p.img],ratio=p=>dims(p)[0]/dims(p)[1];
const fillRotaria=()=>rotaria.then(u=>$$('[data-rotaria]').forEach(i=>i.src=u)).catch(()=>{});
const cover=(p,alt=p.n)=>p.star?`<img data-rotaria${rotariaURL?` src="${rotariaURL}"`:''} alt="${alt}">`:`<img src="${src(p.img)}" alt="${alt}">`;

/* ---------- páginas del libro: segunda imagen de cada proyecto ---------- */
const DETAIL={julleria:'julleria-19',crowncode:'crowncode-24','julleria-web':'r-julleriaweb',beneath:'r-beneath'};
const firstSentence=s=>(s.match(/^.*?[.:](?=\s|$)/)||[s])[0].replace(/:$/,'.');

/* ---------- contenido ---------- */
let filt='all';
function render(){
 document.documentElement.lang=L;$('#lang').textContent=L==='en'?'ES':'EN';
 $$('[data-i]').forEach(e=>{const v=T[L][e.dataset.i];if(v!=null)e.innerHTML=v});
 $('#mq').textContent=TAGS.repeat(8);
 $('#track').innerHTML=P.filter(p=>p.sel).sort((a,b)=>a.sel-b.sel).map(p=>`<button class="spread s${p.sel}" data-p="${P.indexOf(p)}"><span class="sp-a" style="aspect-ratio:${ratio(p).toFixed(4)};--r:${ratio(p).toFixed(4)}">${cover(p)}</span><span class="sp-b" style="aspect-ratio:${(SIZE[DETAIL[p.id]][0]/SIZE[DETAIL[p.id]][1]).toFixed(4)}"><img src="${src(DETAIL[p.id])}" alt="" loading="lazy"></span><span class="sp-t"><span class="sp-n">(${pad(p.sel)})</span><span class="sp-h">${p.n}</span><span class="sp-p">${firstSentence(p.d[L][0])}</span></span></button>`).join('');
 $('#filters').innerHTML=[['all',T[L].all],...Object.entries(F).map(([k,v])=>[k,v[L]])].map(([k,v])=>`<button data-f="${k}" aria-pressed="${filt===k}">${v}</button>`).join('');
 $('#grid').innerHTML=P.map((p,i)=>p.more?'':`<button class="ix i${i+1}" data-p="${i}"><span class="ix-img" style="aspect-ratio:${ratio(p).toFixed(4)}">${cover(p,'')}</span><span class="ix-txt"><span class="ix-n">${pad(i+1)}</span><span class="ix-t">${p.n}</span><span class="ix-c">${tx(p.cat)}${p.live?` · ${T[L].live}`:''}</span></span></button>`).join('');
 $('#more').innerHTML=P.map((p,i)=>p.more?`<li><button data-p="${i}"><b>${p.n}</b><span>${tx(p.cat)}</span></button></li>`:'').join('');
 placeFiltered();
 $('#tools').innerHTML=TOOLS.map(([n,k,g])=>`<li class="tool"><span>${n}</span><img src="${src(k)}" alt="" loading="lazy"><em>${g}</em></li>`).join('');
 $('#xp').innerHTML=XP.map(x=>`<li><span>${tx(x[0])}</span><span>${x[1]}</span><small>${tx(x[2])}</small></li>`).join('');
 $('#edu').innerHTML=EDU.map(x=>`<li><span>${tx(x[0])}</span><span>${x[1]}</span></li>`).join('');
 $('#svc').innerHTML=SVC[L].map(s=>`<li class="wide">${s}</li>`).join('');
 $('#lg').innerHTML=LG.map(l=>`<li><span>${tx(l[0])}</span><span>${tx(l[1])}</span></li>`).join('');
 fillRotaria();splitLead();fitContact();
}

/* ---------- filtros: las piezas viajan a su nuevo sitio ---------- */
function placeFiltered(){
 $('#grid').classList.toggle('filtered',filt!=='all');let n=0;
 $$('.ix').forEach(e=>{const on=filt==='all'||P[e.dataset.p].f.includes(filt);e.classList.toggle('hide',!on);if(on)e.dataset.s=n++;else delete e.dataset.s});
}
function setFilter(f){
 if(f===filt)return;
 const els=$$('.ix'),grid=$('#grid'),box=e=>e.getBoundingClientRect();
 const old=new Map(els.filter(e=>!e.classList.contains('hide')).map(e=>[e,[box($('.ix-img',e)),box($('.ix-txt',e))]]));
 els.forEach(e=>[e,...e.children].forEach(c=>c.getAnimations().forEach(a=>a.cancel())));
 filt=f;$$('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f));
 placeFiltered();emit('arot:layout');
 if(!motion)return;
 const g=box(grid),t={duration:750,easing:EASE};
 els.forEach(e=>{
  const o=old.get(e),img=$('.ix-img',e),txt=$('.ix-txt',e);
  if(e.classList.contains('hide')){ // las que salen se desvanecen en su sitio
   if(!o)return;const c=img.cloneNode(true);
   Object.assign(c.style,{position:'absolute',margin:0,left:o[0].left-g.left+'px',top:o[0].top-g.top+'px',width:o[0].width+'px',height:o[0].height+'px',pointerEvents:'none'});
   grid.append(c);c.animate([{opacity:1},{opacity:0}],{duration:260,easing:'linear',fill:'forwards'}).finished.finally(()=>c.remove());return}
  const a=box(img),b=box(txt);
  if(o){
   img.animate([{transformOrigin:'0 0',transform:`translate(${o[0].left-a.left}px,${o[0].top-a.top}px) scale(${o[0].width/a.width})`},{transformOrigin:'0 0',transform:'none'}],t);
   txt.animate([{transform:`translate(${o[1].left-b.left}px,${o[1].top-b.top}px)`},{transform:'none'}],t);
  }else{
   img.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],{...t,delay:120,fill:'backwards'});
   txt.animate([{opacity:0},{opacity:1}],{duration:350,delay:380,fill:'backwards'});
  }});
}

/* ---------- sobre mí: revelado línea por línea ---------- */
let leadDone=!motion;
function splitLead(){
 const el=$('#lead'),text=T[L].a1;
 if(leadDone){el.textContent=text;return}
 el.innerHTML=text.split(' ').map(w=>`<i style="font-style:normal">${w}</i>`).join(' ');
 const lines=[];let y=null;
 $$('i',el).forEach(w=>{if(y===null||Math.abs(w.offsetTop-y)>8){lines.push([]);y=w.offsetTop}lines[lines.length-1].push(w.textContent)});
 el.innerHTML=lines.map((l,i)=>`<span class="li" style="--i:${i}"><span>${l.join(' ')}</span></span> `).join('');
 el.dataset.n=lines.length;
}
new IntersectionObserver((es,o)=>es.forEach(e=>{if(!e.isIntersecting||leadDone)return;o.disconnect();
 e.target.classList.add('go');setTimeout(()=>{leadDone=true;splitLead();e.target.classList.remove('go')},1100+90*(+e.target.dataset.n||0))}),{rootMargin:'0px 0px -22% 0px'}).observe($('#lead'));
const rows=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rows.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px'});
$$('.row').forEach(r=>rows.observe(r));

/* ---------- contacto: el título llena el ancho ---------- */
function fitContact(){
 const h=$('#big'),w=h.clientWidth;h.style.fontSize='100px';
 const r=document.createRange(),widths=[...h.childNodes].filter(n=>n.textContent.trim()).map(n=>{r.selectNodeContents(n);return r.getBoundingClientRect().width});
 h.style.fontSize=Math.floor(100*w/Math.max(...widths)*10-2)/10+'px';
}
let lastW=innerWidth;
addEventListener('resize',()=>{if(innerWidth===lastW)return;lastW=innerWidth;splitLead();fitContact()});
document.fonts.ready.then(()=>{splitLead();fitContact()});

/* ---------- vista de caso ---------- */
const dlg=$('#dlg'),sheet=$('#mb');
let cur=0,origin=null,busy=false;
function fill(i){
 cur=(i+P.length)%P.length;const p=P[cur],t=T[L],nx=P[(cur+1)%P.length];
 const meta=[[t.cat,tx(p.cat)],p.tools&&[t.tools,p.tools],p.role&&[t.role,tx(p.role)],p.year&&[t.year,p.year],p.credit&&[t.credit,tx(p.credit)]].filter(Boolean);
 const go=[p.live&&`<a class="btn" href="${p.live[0]}" target="_blank" rel="noopener">${t[p.live[1]]}</a>`,p.link&&`<a class="btn" href="${p.link}" target="_blank" rel="noopener">${t.beh}</a>`].filter(Boolean).join('');
 // galería por filas: todas las piezas de una fila comparten altura
 const pic=k=>VIDEO.has(k)?`<video class="p" src="img/${k}.mp4" poster="${src(k)}" width="${SIZE[k][0]}" height="${SIZE[k][1]}" muted loop playsinline preload="none" aria-label="${p.n}"${motion?'':' controls'}></video>`:`<img class="p" src="${src(k)}" alt="${p.n}" width="${SIZE[k][0]}" height="${SIZE[k][1]}" loading="lazy">`;
 const rowsHTML=p.rows&&`<div class="gal-rows">${p.rows.map(r=>r.cols?`<div class="gr-cols${r.phone?' phone':''}">${r.cols.map(c=>`<div>${c.map(k=>`<figure>${pic(k)}</figure>`).join('')}</div>`).join('')}</div>`:`<div class="gr n${r.length}">${r.map(k=>`<figure style="flex:${(SIZE[k][0]/SIZE[k][1]).toFixed(4)} 1 0;max-width:${SIZE[k][0]}px">${pic(k)}</figure>`).join('')}</div>`).join('')}</div>`;
 sheet.innerHTML=`<div class="mtop"><button id="mback">${t.back}</button><button id="mx">${t.close}</button></div>
 <div class="c-top"><div class="c-cover" style="--r:${ratio(p).toFixed(4)};--w:${dims(p)[0]}px">${cover(p)}</div></div>
 <div class="c-head"><p class="c-k">${p.f.map(k=>F[k][L]).join(' · ')}</p><h2 id="ctitle">${p.n}</h2>${go?`<div class="c-go">${go}</div>`:''}</div>
 <div class="c-text g12"><div class="c-main">${p.d[L].map(s=>`<p>${s}</p>`).join('')}${p.s?`<div class="c-sec">${p.s[L].map(([h,x])=>`<section><h3>${h}</h3><p>${x}</p></section>`).join('')}</div>`:''}${p.deliv?`<h3>${t.deliv}</h3><ul>${p.deliv[L].map(d=>`<li>${d}</li>`).join('')}</ul>`:''}</div>
 <dl class="facts">${meta.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
 ${rowsHTML||''}${rowsHTML&&go?`<div class="c-go c-end">${go}</div>`:''}
 <button class="mnext" id="mn"><small>${t.next} →</small><b>${nx.n}</b></button>`;
 fillRotaria();sheet.scrollTop=0;stickCols();watchVideos();
 $('#mx').onclick=$('#mback').onclick=closeP;
 $('#mn').onclick=()=>{origin=null;fill(cur+1);$('#mx').focus({preventScroll:true});if(motion)sheet.animate([{opacity:0},{opacity:1}],{duration:350,easing:'linear'})};
 try{history.replaceState(null,'','#'+p.id)}catch(e){}
}
// los videos solo corren mientras se ven
const player=motion?new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(!v.isConnected)return player.unobserve(v);if(e.isIntersecting)v.play().catch(()=>{});else v.pause()}),{rootMargin:'120px'}):null;
function watchVideos(){if(player)$$('video',sheet).forEach(v=>player.observe(v))}
// la columna corta acompaña a la larga mientras se recorre
function stickCols(){$$('.gr-cols',sheet).forEach(g=>[...g.children].forEach(c=>{c.style.top=Math.min(70,sheet.clientHeight-c.offsetHeight-24)+'px'}))}
addEventListener('resize',()=>{if(dlg.open)stickCols()});
// La imagen viaja entre su sitio y la portada; object-fit evita que se estire
function fly(steps,ms){
 const p=P[cur],f=document.createElement('div');f.className='fly';f.innerHTML=cover(p,'');dlg.append(f);
 const k=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 return{el:f,done:f.animate(steps.map(([r,offset])=>({...k(r),offset,easing:EASE})),{duration:ms,fill:'both'}).finished};
}
// Rectángulo con la proporción real de la imagen, centrado dentro de otro: así siempre se ve entera
const whole=(r,q)=>{const w=Math.min(r.width,r.height*q),h=w/q;return{left:r.left+(r.width-w)/2,top:r.top+(r.height-h)/2,width:w,height:h}};
// ...y completa dentro de la pantalla, aunque la pieza estuviera medio fuera
const inside=r=>({...r,left:Math.max(0,Math.min(innerWidth-r.width,r.left)),top:Math.max(0,Math.min(innerHeight-r.height,r.top))});
const start=(r,q)=>origin.el?whole(r,q):inside(whole(r,q));
const seen=r=>r&&r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
const home=()=>origin?(origin.el?origin.el.getBoundingClientRect():origin.rect()):null;
async function openP(i,from){
 if(busy)return;
 if(dlg.open){origin=null;fill(i);return}
 origin=from||null;fill(i);
 dlg.showModal();stickCols();$('#mx').focus({preventScroll:true});emit('arot:open');
 const r=home(),c=$('.c-cover',sheet);
 if(!motion||P[cur].star&&!rotariaURL)return;
 if(!seen(r)){sheet.animate([{opacity:0},{opacity:1}],{duration:350,easing:'linear'});return}
 busy=true;c.style.visibility='hidden';if(origin.el)origin.el.style.visibility='hidden';
 // primero crece entera hasta llenar la pantalla; después se acomoda como portada y entra el texto
 const q=ratio(P[cur]),full=whole({left:0,top:0,width:innerWidth,height:innerHeight},q);
 sheet.animate([{opacity:0},{opacity:1}],{duration:380,easing:'linear'});
 $$('.mtop,.c-head,.c-text',sheet).forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:350,delay:850,easing:'linear',fill:'backwards'}));
 const f=fly([[start(r,q),0],[full,.56],[full,.64],[c.getBoundingClientRect(),1]],1350);
 try{await f.done}catch(e){}
 c.style.visibility='';f.el.remove();busy=false;
}
async function closeP(){
 if(busy||!dlg.open)return;
 // tras "siguiente proyecto", vuelve a su lugar en el índice si está a la vista
 if(!origin){const el=$(`.ix[data-p="${cur}"] .ix-img`);if(el&&document.documentElement.className.indexOf('flying')<0)origin={el}}
 const r=home(),c=$('.c-cover',sheet);
 if(motion){busy=true;
  if(seen(r)){sheet.scrollTop=0;const b=c.getBoundingClientRect(),f=fly([[b,0],[start(r,ratio(P[cur])),1]],650);c.style.visibility='hidden';
   sheet.animate([{opacity:1},{opacity:0}],{duration:420,easing:'linear',fill:'forwards'});try{await f.done}catch(e){}
   if(origin.el)origin.el.style.visibility='';f.el.remove()}
  else{try{await sheet.animate([{opacity:1},{opacity:0}],{duration:250,easing:'linear',fill:'forwards'}).finished}catch(e){}}
  busy=false}
 $$('[data-p] .ix-img,[data-p] .sp-a').forEach(e=>e.style.visibility='');
 dlg.close();sheet.getAnimations().forEach(a=>a.cancel());
}
dlg.addEventListener('cancel',e=>{e.preventDefault();closeP()});
dlg.addEventListener('close',()=>{sheet.innerHTML='';emit('arot:close');try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}});

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
 const f=e.target.closest('[data-f]');if(f)return setFilter(f.dataset.f);
 const c=e.target.closest('[data-p]');if(c){const el=$('.ix-img,.sp-a',c);openP(+c.dataset.p,el&&{el})}});
$('#lang').onclick=()=>{L=L==='en'?'es':'en';try{localStorage.setItem('arot-lang',L)}catch(e){}render();emit('arot:lang')};
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),1800)};
$('#copy').onclick=async()=>{const m='alejandrarot.design@gmail.com';try{await navigator.clipboard.writeText(m);toast(T[L].copied)}catch(e){toast(m)}};

/* navegación: se esconde al bajar y marca la sección activa */
let ly=0;const onScroll=()=>{const y=scrollY,n=$('#nav');n.classList.toggle('hide',y>ly&&y>300);n.classList.toggle('top',y<10);ly=y;
 let on='top';for(const s of ['projects','info','contact'])if($('#'+s).getBoundingClientRect().top<160)on=s;
 $$('nav a').forEach(a=>{const o=a.getAttribute('href')==='#'+on;a.classList.toggle('on',o);if(o)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})};
addEventListener('scroll',onScroll,{passive:true});

/* cursor: solo sobre proyectos */
const tip=$('#tip');let mx=-1,my=-1;
const overProject=el=>tip.classList.toggle('on',!!(el&&el.closest&&el.closest('[data-p]')));
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;overProject(e.target);tip.style.transform=`translate(${mx+16}px,${my+18}px)`},{passive:true});
addEventListener('scroll',()=>{if(mx>=0)overProject(document.elementFromPoint(mx,my))},{passive:true});

/* Puente con los módulos */
window.AROT={P,T,open:openP,rotaria,src,tx,get lang(){return L}};
$('#skip').onclick=()=>$('#projects').scrollIntoView();
render();onScroll();
const route=()=>{const i=P.findIndex(p=>p.id===location.hash.slice(1));if(i>-1&&!(dlg.open&&cur===i))openP(i)};route();addEventListener('hashchange',route);
}
