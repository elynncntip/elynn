//---------------------[ LIB: CANVAS / RPGCARD ] -----------------------\\

import { createCanvas } from 'canvas'
import config from '../../settings/settings.js'

export const CANVAS_CONFIG = {
  width: 1000, height: 560,
  font: { title: 'bold 50px sans-serif', subtitle: '26px sans-serif', label: '22px sans-serif', value: 'bold 24px sans-serif', watermark: '20px sans-serif', emoji: '92px sans-serif' },
  colors: { text: '#f5f5f7', textMuted: '#9a9aae', textDim: '#6f6f86', divider: 'rgba(255,255,255,0.12)', rowBg: 'rgba(255,255,255,0.05)' }
}

export const THEMES = {
  victory: { c1:'#1c2b1c', c2:'#16321f', accent:'#4ade80', accent2:'#86efac', glow:'rgba(74,222,128,0.18)' },
  defeat: { c1:'#2b1414', c2:'#3a1414', accent:'#f87171', accent2:'#fca5a5', glow:'rgba(248,113,113,0.18)' },
  work: { c1:'#13202e', c2:'#16314a', accent:'#60a5fa', accent2:'#93c5fd', glow:'rgba(96,165,250,0.18)' },
  daily: { c1:'#2b240f', c2:'#3a2f10', accent:'#facc15', accent2:'#fde68a', glow:'rgba(250,204,21,0.18)' },
  item: { c1:'#1f1a2e', c2:'#2a2240', accent:'#a78bfa', accent2:'#c4b5fd', glow:'rgba(167,139,250,0.18)' },
  dungeon: { c1:'#1c1c24', c2:'#2a2a38', accent:'#7c8cff', accent2:'#a78bfa', glow:'rgba(124,140,255,0.18)' },
  heal: { c1:'#10251d', c2:'#153a2d', accent:'#34d399', accent2:'#a7f3d0', glow:'rgba(52,211,153,0.18)' },
  danger: { c1:'#291512', c2:'#421811', accent:'#fb923c', accent2:'#fdba74', glow:'rgba(251,146,60,0.18)' }
}

function n(value, fallback = 0) { const x = Number(value); return Number.isFinite(x) ? x : fallback }
function safeText(value, fallback = '-') { const text = String(value ?? '').trim(); return text || fallback }

export async function renderRpgCard({ theme='item', emoji='⚔️', title='', subtitle='', lines=[] } = {}) {
  const cfg = CANVAS_CONFIG
  const t = THEMES[theme] || THEMES.item
  const canvas = createCanvas(cfg.width, cfg.height)
  const ctx = canvas.getContext('2d')
  const bg = ctx.createLinearGradient(0, 0, cfg.width, cfg.height)
  bg.addColorStop(0, t.c1); bg.addColorStop(1, t.c2)
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cfg.width, cfg.height)
  ctx.fillStyle = t.glow
  for (let i=0;i<5;i++) { ctx.beginPath(); ctx.arc(cfg.width-60+i*14, 70-i*14, Math.max(35,160-i*22),0,Math.PI*2); ctx.fill() }
  ctx.beginPath(); ctx.arc(60,cfg.height-60,180,0,Math.PI*2); ctx.fill()
  ctx.save(); ctx.globalAlpha=.06; ctx.fillStyle=t.accent; ctx.beginPath(); ctx.moveTo(0,cfg.height*.65); ctx.lineTo(cfg.width,cfg.height*.4); ctx.lineTo(cfg.width,cfg.height*.5); ctx.lineTo(0,cfg.height*.75); ctx.closePath(); ctx.fill(); ctx.restore()
  ctx.beginPath(); ctx.arc(150,150,109,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.06)'; ctx.fill()
  ctx.beginPath(); ctx.arc(150,150,95,0,Math.PI*2); ctx.fillStyle=t.accent; ctx.globalAlpha=.22; ctx.fill(); ctx.globalAlpha=1
  ctx.font=cfg.font.emoji; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=cfg.colors.text; ctx.fillText(safeText(emoji,'⚔️'),150,156)
  ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillStyle=cfg.colors.text; ctx.font=cfg.font.title; ctx.fillText(safeText(title,'RPG'),80,330)
  ctx.fillStyle=t.accent2; ctx.font=cfg.font.subtitle; ctx.fillText(safeText(subtitle,'ELYNN RPG'),80,370)
  ctx.strokeStyle=cfg.colors.divider; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(80,395); ctx.lineTo(920,395); ctx.stroke()
  let y=430
  for (const raw of (Array.isArray(lines) ? lines : []).slice(0,4)) {
    const line = raw || {}
    ctx.fillStyle=cfg.colors.rowBg; ctx.beginPath(); ctx.roundRect(80,y-28,840,44,12); ctx.fill()
    ctx.fillStyle=cfg.colors.textMuted; ctx.font=cfg.font.label; ctx.fillText(safeText(line.label,'INFO'),100,y)
    ctx.fillStyle=t.accent2; ctx.font=cfg.font.value; ctx.textAlign='right'; ctx.fillText(safeText(line.value,'-').slice(0,34),920,y); ctx.textAlign='left'; y+=56
  }
  ctx.fillStyle=cfg.colors.textDim; ctx.font=cfg.font.watermark; ctx.fillText(safeText(config?.botName,'ElynnBot'),80,530)
  return canvas.toBuffer('image/png')
}

export function safeRpgNumber(value, fallback = 0) { return n(value, fallback) }
export default { renderRpgCard, CANVAS_CONFIG, THEMES }
