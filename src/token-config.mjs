import { readFile } from 'node:fs/promises';
const BASE58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function isSolanaAddress(value){
  if(!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value))return false;
  let n=0n;for(const c of value)n=n*58n+BigInt(BASE58.indexOf(c));
  let bytes=0;while(n){bytes++;n>>=8n;}
  const leading=value.match(/^1*/)[0].length;
  return bytes+leading===32;
}
export function normalizeTokenConfig(config){
  if(!config||typeof config.contractAddress!=='string')throw new Error('Invalid contractAddress in src/config/token.json');
  const contractAddress=config.contractAddress.trim();
  if(!contractAddress)return {contractAddress:null,status:'unconfigured'};
  if(!/^0x[0-9a-fA-F]{40}$/.test(contractAddress)&&!isSolanaAddress(contractAddress)){
    throw new Error('Invalid contractAddress: expected a Solana or EVM address');
  }
  return {contractAddress,status:'configured'};
}
export async function readTokenConfig(){
  return normalizeTokenConfig(JSON.parse(await readFile(new URL('./config/token.json',import.meta.url),'utf8')));
}
