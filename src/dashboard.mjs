const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const artById={website:['website',2172,724],launchpad:['launchpad',1774,887],terminal:['trading',2172,724]};
const icons={
 twitter:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.4l7.2-8.3L1.8 2h6.5l4.7 7.1L18.9 2Zm-1.1 18h1.7L7.4 3.9H5.6z"/></svg>',
 discord:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.7 5.1A19 19 0 0 0 15 3.6l-.6 1.2a17 17 0 0 0-4.8 0L9 3.6a19 19 0 0 0-4.7 1.5C1.4 9.3.6 13.4 1 17.4a19 19 0 0 0 5.8 3l1.2-2a11 11 0 0 1-1.8-.9l.4-.3a14 14 0 0 0 10.8 0l.4.3c-.6.3-1.2.7-1.8.9l1.2 2a19 19 0 0 0 5.8-3c.4-4.8-.8-8.9-3.3-12.3ZM8.4 15.1c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Zm7.2 0c-1.1 0-2-1-2-2.2s.9-2.2 2-2.2 2 1 2 2.2-.9 2.2-2 2.2Z"/></svg>',
 telegram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3.5 2.8 10.7c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 11.1-7c.5-.3 1-.1.6.3l-9 8.1-.4 4.7c.6 0 .9-.3 1.2-.6l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.7-.9l3.1-14.5c.3-1.3-.5-2-1.5-1.6Z"/></svg>'
};
const actions=l=>`<div class="card-actions"><button type="button" class="icon-btn" data-copy="${escape(l.url)}" aria-label="Copy ${escape(l.name)} link" title="Copy ${escape(l.name)} link"><span class="copy-icon" aria-hidden="true"></span></button><a class="open-link" href="/go/${encodeURIComponent(l.id)}" rel="noopener noreferrer" target="_blank" aria-label="Open ${escape(l.name)}" title="Open ${escape(l.name)}">↗</a></div>`;
const product=l=>{
 const [art,width,height]=Object.hasOwn(artById,l.id)?artById[l.id]:artById.website;
 return `<article class="product-card art-motion"><a class="card-visual cinematic-visual" href="/go/${encodeURIComponent(l.id)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escape(l.name)}"><img class="cinematic-art" src="/art/${art}.webp" width="${width}" height="${height}" alt="" decoding="async" loading="eager"><span class="art-glint" aria-hidden="true"></span></a><div class="card-content"><div><h3>${escape(l.name)}</h3><p>${escape(l.description)}</p></div>${actions(l)}</div></article>`;
};
const social=l=>`<article class="social-card"><span class="social-icon" aria-hidden="true">${Object.hasOwn(icons,l.id)?icons[l.id]:'↗'}</span><div class="social-info"><h3>${escape(l.name)}</h3><p>${escape(l.description)}</p></div>${actions(l)}</article>`;
const heroButton=(links,id,label,cls)=>links.some(l=>l.id===id)?`<a class="${cls}" href="/go/${id}" target="_blank" rel="noopener noreferrer">${label} <span aria-hidden="true">↗</span></a>`:'';
export function renderDashboard(template,style,links,token){
 const ca=token.contractAddress;
 const productHtml=links.filter(l=>l.category==='product').map(product).join('')||'<p class="empty">No active links.</p>';
 const communityHtml=links.filter(l=>l.category==='community').map(social).join('')||'<p class="empty">No active links.</p>';
 const parts={
  '<!-- DASHBOARD_STYLE -->':'<style>'+style+'</style>',
  '<!-- PRODUCT_CARDS -->':productHtml,
  '<!-- COMMUNITY_CARDS -->':communityHtml,
  '<!-- HERO_ACTIONS -->':heroButton(links,'terminal','Open Trading App','primary')+heroButton(links,'launchpad','Launchpad','secondary'),
  '<!-- CA_STATUS -->':ca?'Configured':'Awaiting contract address',
  '<!-- CA_ADDRESS -->':escape(ca||'Not configured'),
  '<!-- CA_COPY_ATTR -->':ca?`data-copy="${escape(ca)}"`:'disabled',
  '<!-- YEAR -->':String(new Date().getFullYear())
 };
 // Replace only markers in the original template; never interpret admin-provided text as HTML.
 return template.replace(/<!-- (?:DASHBOARD_STYLE|PRODUCT_CARDS|COMMUNITY_CARDS|HERO_ACTIONS|CA_STATUS|CA_ADDRESS|CA_COPY_ATTR|YEAR) -->/g,marker=>parts[marker]);
}
