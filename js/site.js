/* Contenido, idioma, casos y navegación. Funciona sin la intro 3D. */
{
let L='en';
const emit=n=>dispatchEvent(new Event(n));
const $=s=>document.querySelector(s),tx=v=>typeof v==='string'?v:v[L],src=k=>`img/${k}.webp`;
const cover=p=>p.star?`<div class="cover-star"><img src="${src(p.star)}" alt="" loading="lazy"></div>`:`<img src="${src(p.img)}" alt="${p.n}" loading="lazy"${p.top?' style="object-position:top"':''}>`;
let filt='all';
/* Si subes una portada propia de Rotaria, escribe aquí 'img/rotaria-cover.webp' */
const ROTARIA_COVER='';
/* Pieza negra con la estrella y el nombre; la usan la cinta 3D y el índice */
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
const rotaria=(async()=>{
 if(ROTARIA_COVER)return ROTARIA_COVER;
 const [star]=await Promise.all([loadImg(src('54884e88')),document.fonts.load('400 200px "Bebas Neue"').catch(()=>{})]);
 const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1440;c.height=900;
 x.fillStyle='#000';x.fillRect(0,0,1440,900);
 const h=480,w=h*star.naturalWidth/star.naturalHeight;x.drawImage(star,1440-w-52,48,w,h);
 x.fillStyle='#fff';x.font='400 430px "Bebas Neue",Impact,sans-serif';x.textBaseline='alphabetic';x.fillText('ROTARIA',52,850);
 return c.toDataURL('image/png')})();
const indexCover=p=>p.star?`<img data-rotaria alt="${p.n}">`:`<img src="${src(p.img)}" alt="${p.n}"${p.top?' style="object-position:top"':''}>`;
function render(){
 document.documentElement.lang=L;$('#lang').textContent=L==='en'?'ES':'EN';
 document.querySelectorAll('[data-i]').forEach(e=>{const v=T[L][e.dataset.i];if(v!=null)e.innerHTML=v});
 $('#mq').textContent=TAGS.repeat(8);
 $('#sel').innerHTML=P.filter(p=>p.sel).sort((a,b)=>a.sel-b.sel).map(p=>`<button class="feat rv" data-p="${P.indexOf(p)}"><div class="fi">${cover(p)}</div><div><div class="num">(${String(p.sel).padStart(2,'0')})</div><h3>${p.n}</h3><div class="cat">${tx(p.cat)}</div></div></button>`).join('');
 $('#filters').innerHTML=[['all',T[L].all],...Object.entries(F).map(([k,v])=>[k,v[L]])].map(([k,v])=>`<button data-f="${k}" aria-pressed="${filt===k}">${v}</button>`).join('');
 $('#grid').innerHTML=P.map((p,i)=>`<button class="ix ix-${p.id}${filt==='all'||p.f===filt?'':' hide'}" data-p="${i}"><span class="ix-img">${indexCover(p)}</span><span class="ix-txt"><span class="ix-n">${String(i+1).padStart(2,'0')}</span><span class="ix-t">${p.n}</span><span class="ix-c">${tx(p.cat)}${p.live?` · ${T[L].live}`:''}</span></span></button>`).join('');
 rotaria.then(u=>document.querySelectorAll('[data-rotaria]').forEach(i=>i.src=u)).catch(()=>{});
 $('#tools').innerHTML=TOOLS.map(([n,k,g])=>`<div class="tool"><em>${g}</em><img src="${src(k)}" alt="" loading="lazy"><span>${n}</span></div>`).join('');
 $('#xp').innerHTML=XP.map(x=>`<li><b>${tx(x[0])}</b>${x[1]}<br><small>${tx(x[2])}</small></li>`).join('');
 $('#edu').innerHTML=EDU.map(x=>`<li><b>${tx(x[0])}</b>${x[1]}</li>`).join('');
 $('#svc').innerHTML=SVC[L].map(s=>`<li>${s}</li>`).join('');
 $('#lg').innerHTML=LG.map(l=>`<li><b>${tx(l[0])}</b><small>${tx(l[1])}</small><div class="bar"><i style="--w:${l[2]}%"></i></div></li>`).join('');
 watch();
}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
function watch(){document.querySelectorAll('.rv:not(.in)').forEach((e,i)=>{io.observe(e)});io.observe($('#langbox'))}

/* case study */
const dlg=$('#dlg');let cur=0;
function openP(i){cur=(i+P.length)%P.length;const p=P[cur],t=T[L],nx=P[(cur+1)%P.length];
 const meta=[[t.cat,tx(p.cat)],p.tools&&[t.tools,p.tools],p.role&&[t.role,tx(p.role)],p.year&&[t.year,p.year]].filter(Boolean);
 const imgs=p.star?[p.star]:p.gal;
 $('#mb').innerHTML=`<div class="mtop"><button id="mback">${t.back}</button><span>@AROT.DESIGN</span><button id="mx">${t.close}</button></div>
 <div class="mhero"><div class="paren red">(((${F[p.f][L]})))</div><h2>${p.n}</h2>${p.live?`<a class="btn red livebtn" href="${p.live[0]}" target="_blank" rel="noopener"><span class="ldot"></span>${t[p.live[1]]}</a>`:''}</div>
 ${imgs.length>1?`<div class="galnav"><button id="gp" aria-label="${t.prev}">←</button><button id="gn" aria-label="${t.nxt}">→</button></div>`:''}
 <div class="gal${imgs.length===1?' one':''}" id="gal" tabindex="0">${imgs.map(k=>p.star?`<figure class="sq"><div class="cover-star" style="height:min(62svh,560px)"><img src="${src(k)}" alt="${p.n}" style="width:50%"></div></figure>`:`<figure><img src="${src(k)}" alt="${p.n}" onload="if(this.naturalHeight>this.naturalWidth*1.6)this.parentNode.classList.add('tall')"></figure>`).join('')}</div>
 <div class="mgrid"><div>${tx(p.d).map(s=>`<p>${s}</p>`).join('')}${p.deliv?`<p class="px" style="font-size:20px;color:var(--red);margin-top:24px">${t.deliv}</p><ul>${p.deliv[L].map(d=>`<li>${d}</li>`).join('')}</ul>`:''}
 ${p.live?`<a class="btn" href="${p.live[0]}" target="_blank" rel="noopener" style="margin:10px 10px 0 0">${t[p.live[1]]}</a>`:''}${p.link?`<a class="btn red" href="${p.link}" target="_blank" rel="noopener" style="margin-top:10px">${t.beh}</a>`:''}</div>
 <dl>${meta.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
 <button class="mnext" id="mn"><small>${t.next} →</small><b>${nx.n}</b></button>`;
 $('#mx').onclick=$('#mback').onclick=()=>dlg.close();$('#mn').onclick=()=>openP(cur+1);
 const g=$('#gal'),mv=d=>g.scrollBy({left:d*g.clientWidth*.8,behavior:'smooth'});
 if($('#gp')){$('#gp').onclick=()=>mv(-1);$('#gn').onclick=()=>mv(1)}
 g.onkeydown=e=>{if(e.key==='ArrowRight'){e.preventDefault();mv(1)}if(e.key==='ArrowLeft'){e.preventDefault();mv(-1)}};
 if(!dlg.open)dlg.showModal();emit('arot:open');dlg.scrollTop=0;try{history.replaceState(null,'','#'+p.id)}catch(e){}}
dlg.addEventListener('close',()=>{emit('arot:close');try{history.replaceState(null,'',' ')}catch(e){}});

document.addEventListener('click',e=>{const f=e.target.closest('[data-f]');
 if(f){filt=f.dataset.f;document.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b===f));
  document.querySelectorAll('.ix').forEach(c=>c.classList.toggle('hide',!(filt==='all'||P[c.dataset.p].f===filt)));emit('arot:layout');return}
 const c=e.target.closest('[data-p]');if(c)openP(+c.dataset.p)});
$('#lang').onclick=()=>{L=L==='en'?'es':'en';try{localStorage.setItem('arot-lang',L)}catch(e){}render();document.querySelectorAll('.rv').forEach(e=>e.classList.add('in'));emit('arot:lang')};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText('alejandrarot.design@gmail.com');toast(T[L].copied)}catch(e){toast('alejandrarot.design@gmail.com')}};

/* nav hide on scroll down, active section */
let ly=0;addEventListener('scroll',()=>{const y=scrollY;$('#nav').classList.toggle('hide',y>ly&&y>300);ly=y;$('#nav').classList.toggle('top',y<10);
 let on='top';for(const s of ['projects','info']){if(document.getElementById(s).getBoundingClientRect().top<160)on=s}
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+on));},{passive:true});

/* cursor */
const cu=$('#cur');addEventListener('pointermove',e=>{cu.style.opacity=e.target.closest('.feat,.ix')?1:0;cu.style.left=e.clientX+'px';cu.style.top=e.clientY+'px';cu.classList.toggle('big',!!e.target.closest('.feat,.ix'))});

try{const s=localStorage.getItem('arot-lang');if(s)L=s}catch(e){}
render();
const route=()=>{const h=location.hash.slice(1),pi=P.findIndex(p=>p.id===h);if(pi>-1&&!(dlg.open&&cur===pi))openP(pi)};route();addEventListener('hashchange',route);
/* Puente con js/intro.js */
window.AROT={P,T,open:openP,rotaria,src,tx,get lang(){return L}};
$('#nav').classList.toggle('top',scrollY<10);
$('#skip').onclick=()=>$('#projects').scrollIntoView();
}
