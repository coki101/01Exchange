export const links = [
  {id:'website',name:'Website',description:'Discover the onchain everything exchange.',url:'https://o1.exchange/',category:'product',position:0,enabled:true},
  {id:'launchpad',name:'Launchpad',description:'Discover and launch new tokens.',url:'https://launch.o1.exchange/',category:'product',position:1,enabled:true},
  {id:'terminal',name:'Trading App',description:'Trade onchain from one terminal.',url:'https://trade.o1.exchange/',category:'product',position:2,enabled:true},
  {id:'twitter',name:'X / Twitter',description:'Follow announcements.',url:'https://x.com/o1_exchange',category:'community',position:3,enabled:true},
  {id:'discord',name:'Discord',description:'Join the community.',url:'https://discord.com/invite/o1exchange',category:'community',position:4,enabled:true},
  {id:'telegram',name:'Telegram',description:'Connect with the community.',url:'https://t.me/+qqoKvLdi4D45YjE5',category:'community',position:5,enabled:true}
];
export function validateLink(input, id) {
  if (!input || typeof input !== 'object') throw new Error('Invalid link');
  const name=String(input.name||'').trim(), description=String(input.description||'').trim();
  if (!name || name.length>64 || description.length>160) throw new Error('Name or description length is invalid');
  let url;
  try {url=new URL(input.url);} catch {throw new Error('Enter a valid HTTPS URL');}
  if(url.protocol!=='https:' || url.username || url.password || url.href.length>2048) throw new Error('Only HTTPS URLs without credentials are allowed');
  const position=Number(input.position);
  if(!Number.isInteger(position)||position<0||position>999) throw new Error('Position must be 0–999');
  if(!['product','community'].includes(input.category)) throw new Error('Invalid category');
  if(typeof input.enabled!=='boolean') throw new Error('Enabled must be a boolean');
  return {id,name,description,url:url.href,category:input.category,position,enabled:input.enabled};
}
