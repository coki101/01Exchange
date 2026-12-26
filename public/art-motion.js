// Art is professionally rendered as real images; subtle motion is applied in the UI.
export function initArtMotion(){
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 for(const host of document.querySelectorAll('.art-motion')){
  const img=host.querySelector('.cinematic-art');
  if(!img)continue;
  const fail=()=>{img.hidden=true;host.classList.add('art-unavailable');};
  img.addEventListener('error',fail,{once:true});
  if(img.complete&&!img.naturalWidth)fail();
  let frame=0;
  let x=0,y=0;
  function paint(){host.style.setProperty('--art-x',x+'px');host.style.setProperty('--art-y',y+'px');frame=0;}
  host.addEventListener('pointermove',ev=>{
   if(media.matches||!fine.matches)return;
   const box=host.getBoundingClientRect();
   x=Math.round(((ev.clientX-box.left)/box.width-.5)*8);
   y=Math.round(((ev.clientY-box.top)/box.height-.5)*6);
   if(!frame)frame=requestAnimationFrame(paint);
  });
  host.addEventListener('pointerleave',()=>{x=y=0;if(!frame)frame=requestAnimationFrame(paint);});
 }
}
