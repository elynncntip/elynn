//---------------------[ INSTALL FONT - ANSI FALLBACK ] -----------------------\\

import { existsSync, mkdirSync, createWriteStream, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import https from 'node:https'

const __dirname=dirname(fileURLToPath(import.meta.url)),ttfDir=join(__dirname,'src','ttf'),fontPath=join(ttfDir,'Emoji.ttf')
const fontUrl='https://github.com/googlefonts/noto-emoji/raw/main/fonts/NotoColorEmoji.ttf'
const C={cyan:'\x1b[36m',green:'\x1b[32m',yellow:'\x1b[33m',red:'\x1b[31m',bold:'\x1b[1m',reset:'\x1b[0m'}
const spin=['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏'];let frame=0
function line(text){process.stdout.write(`\r\x1b[2K${text}`)}
function bar(percent){const p=Math.max(0,Math.min(100,percent)),done=Math.round(p/5);return `[${'█'.repeat(done)}${'░'.repeat(20-done)}] ${String(Math.round(p)).padStart(3)}%`}
function request(url,redirects=0){return new Promise((resolve,reject)=>{if(redirects>5)return reject(new Error('Terlalu banyak redirect'));https.get(url,res=>{if([301,302,303,307,308].includes(res.statusCode||0)&&res.headers.location){res.resume();return resolve(request(new URL(res.headers.location,url).toString(),redirects+1))}if((res.statusCode||500)>=400){res.resume();return reject(new Error(`HTTP ${res.statusCode}`))}resolve(res)}).on('error',reject)})}
async function main(){
  mkdirSync(ttfDir,{recursive:true});if(existsSync(fontPath)){console.log(`${C.green}✓${C.reset} Font emoji sudah tersedia.`);return}
  const response=await request(fontUrl),total=Number(response.headers['content-length']||0);let received=0
  const file=createWriteStream(fontPath);const ticker=setInterval(()=>{const pct=total?received/total*100:Math.min(95,frame*2);line(`${C.cyan}${spin[frame++%spin.length]}${C.reset} Mengunduh font ${C.yellow}${bar(pct)}${C.reset}`)},80)
  try{await new Promise((resolve,reject)=>{response.on('data',c=>{received+=c.length});response.on('error',reject);file.on('error',reject);file.on('finish',resolve);response.pipe(file)});clearInterval(ticker);line(`${C.green}✓ ${bar(100)} Font emoji terpasang.${C.reset}\n`)}catch(error){clearInterval(ticker);rmSync(fontPath,{force:true});line(`${C.red}✗ Instalasi font gagal: ${error.message}${C.reset}\n`);process.exitCode=1}
}
main().catch(error=>{console.error(`${C.red}✗ Instalasi font gagal: ${error.message}${C.reset}`);process.exit(1)})
