import { initArtMotion } from '/art-motion-v3.js';
const $=s=>document.querySelector(s);
let toastTimer;
function notify(msg){const t=$('#status');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3000);}
async function copy(button){
 const value=button.dataset.copy;if(!value)return;
 try{await navigator.clipboard.writeText(value);notify(button.id==='copy-ca'?'Contract address copied':'Link copied');}
 catch{
  if(button.id==='copy-ca'){
   const address=$('#contract-address'),selection=window.getSelection(),range=document.createRange();
   range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);
   notify('Address selected. Use your device’s Copy command.');
  }else notify('Clipboard unavailable. Open the link to copy its address.');
 }
}
document.addEventListener('click',event=>{const b=event.target.closest('button[data-copy]');if(b&&!b.disabled)void copy(b);});
initArtMotion();
