import { initArtMotion } from './art-motion.js';
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const artwork={website:'website',launchpad:'launchpad',terminal:'trading'};
const icons={
 twitter:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.4l7.2-8.3L1.8 2h6.5l4.7 7.1L18.9 2Zm-1.1 18h1.7L7.4 3.9H5.6z"/></svg>',
 discord:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 5.1A19 19 0 0 0 15 3.6l-.6 1.2a17 17 0 0 0-4.8 0L9 3.6a19 19 0 0 0-4.7 1.5C1.4 9.3.6 13.4 1 17.4a19 19 0 0 0 5.8 3l1.2-2a11 11 0 0 1-1.8-.9l.4-.3a14 14 0 0 0 10.8 0l.4.3c-.6.3-1.2.7-1.8.9l1.2 2a19 19 0 0 0 5.8-3c.4-4.8-.8-8.9-3.3-12.3ZM8.4 15.1c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm7.2 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>',
 telegram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3.5 2.8 10.7c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 11.1-7c.5-.3 1-.1.6.3l-9 8.1-.4 4.7c.6 0 .9-.3 1.2-.6l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.7-.9l3.1-14.5c.3-1.3-.5-2-1.5-1.6Z"/></svg>'
};
let toastTimer;
function notify(msg){const t=$('#status');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3000);}
async function copy(l){try{await navigator.clipboard.writeText(l.url);notify('Link copied');}catch{notify('Clipboard unavailable. Open the link to copy its address.');}}
function actions(l){const row=el('div','card-actions');const button=el('button','icon-btn');button.type='button';button.title='Copy '+l.name+' link';button.setAttribute('aria-label',button.title);button.append(el('span','copy-icon'));button.onclick=()=>copy(l);
const link=el('a','open-link','↗');link.href='/go/'+encodeURIComponent(l.id);link.rel='noopener noreferrer';link.target='_blank';link.title='Open '+l.name;link.setAttribute('aria-label',link.title);row.append(button,link);return row;}
function product(l){const card=el('article','product-card art-motion');const visual=el('div','card-visual cinematic-visual');visual.setAttribute('aria-hidden','true');const image=el('img','cinematic-art');image.src='/art/'+(artwork[l.id]||'website')+'.webp';image.alt='';image.decoding='async';image.loading='eager';visual.append(image,el('div','art-glint'));const info=el('div','card-content');const text=el('div');text.append(el('h3','',l.name),el('p','',l.description));info.append(text,actions(l));card.append(visual,info);return card;}
function social(l){const card=el('article','social-card');const symbol=el('span','social-icon');symbol.setAttribute('aria-hidden','true');if(icons[l.id])symbol.innerHTML=icons[l.id];else symbol.textContent='↗';const info=el('div','social-info');info.append(el('h3','',l.name),el('p','',l.description));card.append(symbol,info,actions(l));return card;}
async function loadContract(){
 const address=$('#contract-address'),status=$('#contract-status'),button=$('#copy-ca');
 try{
  const res=await fetch('/api/config',{cache:'no-store'});if(!res.ok)throw Error('Network error');
  const data=await res.json();
  if(data.status!=='configured'||!data.contractAddress){address.textContent='Not configured';status.textContent='Awaiting contract address';return;}
  address.textContent=data.contractAddress;status.textContent='Configured';button.disabled=false;
  button.addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(data.contractAddress);notify('Contract address copied');}
   catch{const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);notify('Address selected. Use your device’s Copy command.');}
  });
 }catch{address.textContent='Unavailable';status.textContent='Could not load contract address';}
}
async function boot(){
 void loadContract();
 $('#year').textContent=new Date().getFullYear();
 try{
 const res=await fetch('/api/links');if(!res.ok)throw Error('Network error');const links=await res.json();
 for(const [category,listId,make] of [['product','#product-list',product],['community','#community-list',social]]){const list=$(listId);const matches=links.filter(l=>l.category===category);list.replaceChildren(...matches.map(make));if(!matches.length)list.append(el('p','empty','No active links.'));list.setAttribute('aria-busy','false');}
 for(const a of document.querySelectorAll('[data-link]')){const l=links.find(x=>x.id===a.dataset.link);if(!l)a.hidden=true;else a.href='/go/'+encodeURIComponent(l.id);}
 }catch{for(const id of ['#product-list','#community-list']){$(id).replaceChildren(el('p','loading','Links could not be loaded. Please refresh.'));$(id).setAttribute('aria-busy','false');}for(const a of document.querySelectorAll('[data-link]'))a.hidden=true;}
 try{initArtMotion();}catch(e){console.warn('Art motion unavailable',e.message);}
}
boot();
