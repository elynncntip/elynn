//---------------------[ LIB: CANVAS / PROFILE ] -----------------------\\

import { createCanvas, loadImage } from 'canvas'
import config from '../../settings/settings.js'
import { rpgMedia } from '../../settings/settings-rpg.js'

function num(value, fallback=0) { const n=Number(value); return Number.isFinite(n) ? n : fallback }
function text(value, fallback='-') { const s=String(value ?? '').trim(); return s || fallback }

export async function renderProfileCard(rawUser={}, pushname='Player', avatarUrl='') {
  const level=Math.max(1,num(rawUser.level,1)), exp=Math.max(0,num(rawUser.exp,0)), expNeeded=Math.max(1,num(rawUser.expNeeded,100))
  const gold=Math.max(0,num(rawUser.gold,0)), maxHp=Math.max(1,num(rawUser.maxHp,100)), hp=Math.max(0,Math.min(maxHp,num(rawUser.hp,maxHp)))
  const atk=Math.max(0,num(rawUser.atk,10)), def=Math.max(0,num(rawUser.def,5)), wins=Math.max(0,num(rawUser.wins,0)), losses=Math.max(0,num(rawUser.losses,0))
  const W=1000,H=560,canvas=createCanvas(W,H),ctx=canvas.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#1c1c24'); bg.addColorStop(1,'#2a2a38'); ctx.fillStyle=bg; ctx.fillRect(0,0,W,H)
  try { const image=await loadImage(rpgMedia.profileBackground); ctx.globalAlpha=.10; ctx.drawImage(image,0,0,W,H); ctx.globalAlpha=1 } catch {}
  ctx.fillStyle='rgba(255,255,255,.04)'; for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(W-80+i*10,80-i*10,Math.max(35,140-i*18),0,Math.PI*2);ctx.fill()}
  const x=80,y=80,size=200; ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2+6,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,.15)';ctx.fill()
  ctx.save();ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2,0,Math.PI*2);ctx.clip();try{const avatar=await loadImage(avatarUrl||rpgMedia.profileFallbackAvatar);ctx.drawImage(avatar,x,y,size,size)}catch{ctx.fillStyle='#3a3a4a';ctx.fillRect(x,y,size,size)}ctx.restore()
  ctx.fillStyle='#f5f5f7';ctx.font='bold 46px sans-serif';ctx.fillText(text(pushname,'Player').slice(0,22),320,140)
  ctx.fillStyle='#9a9aae';ctx.font='28px sans-serif';ctx.fillText(`Level ${level} · ${wins}W ${losses}L`,320,185)
  const bx=320,by=220,bw=600,bh=18;ctx.fillStyle='rgba(255,255,255,.08)';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,9);ctx.fill();const pct=Math.max(0,Math.min(1,exp/expNeeded));const eg=ctx.createLinearGradient(bx,0,bx+bw,0);eg.addColorStop(0,'#7c8cff');eg.addColorStop(1,'#a78bfa');ctx.fillStyle=eg;if(pct>0){ctx.beginPath();ctx.roundRect(bx,by,Math.max(2,bw*pct),bh,9);ctx.fill()}
  ctx.fillStyle='#cfcfe0';ctx.font='22px sans-serif';ctx.fillText(`${exp} / ${expNeeded} EXP`,bx,by+50)
  const stats=[['Gold',`Rp ${gold.toLocaleString('id-ID')}`],['HP',`${hp}/${maxHp}`],['ATK',String(atk)],['DEF',String(def)]]
  stats.forEach(([label,value],i)=>{const sx=80+i*220;ctx.fillStyle='rgba(255,255,255,.05)';ctx.beginPath();ctx.roundRect(sx,360,190,120,18);ctx.fill();ctx.fillStyle='#8e8ea8';ctx.font='22px sans-serif';ctx.fillText(label,sx+24,402);ctx.fillStyle='#f5f5f7';ctx.font='bold 30px sans-serif';ctx.fillText(value.slice(0,13),sx+24,444)})
  ctx.fillStyle='#6f6f86';ctx.font='20px sans-serif';ctx.fillText(text(config?.botName,'ElynnBot'),80,H-40)
  return canvas.toBuffer('image/png')
}
export default { renderProfileCard }
