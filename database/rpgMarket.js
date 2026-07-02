//---------------------[ DATABASE: RPGMARKET ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'fs'
import { randomUUID } from 'crypto'
const DIR = './database/data'
const FILE = `${DIR}/rpg-market.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })
function blank() { return { auctions: {}, trades: {} } }
function load() {
  if (!existsSync(FILE)) return blank()
  try {
    const x = JSON.parse(readFileSync(FILE, 'utf8'))
    const data = { auctions: x.auctions || {}, trades: x.trades || {} }
    const now = Date.now(), retention = 30 * 24 * 60 * 60 * 1000
    let changed = false
    for (const [id, auction] of Object.entries(data.auctions)) {
      if (auction.status === 'open' && Number(auction.expiresAt || 0) <= now) { auction.status = 'expired'; changed = true }
      const ended = Number(auction.closedAt || (auction.status === 'expired' ? auction.expiresAt : 0) || 0)
      if (!['open', 'expired'].includes(auction.status) && ended > 0 && now - ended > retention) { delete data.auctions[id]; changed = true }
    }
    for (const [id, trade] of Object.entries(data.trades)) {
      const ended = Number(trade.resolvedAt || 0)
      if (trade.status !== 'pending' && ended > 0 && now - ended > retention) { delete data.trades[id]; changed = true }
    }
    if (changed) save(data)
    return data
  } catch { return blank() }
}
function save(data) { writeFileSync(TMP, JSON.stringify(data, null, 2)); renameSync(TMP, FILE) }
export function createAuction(seller, itemId, qty, price, ttl = 24 * 3600_000) { const data = load(); const id = `A-${randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()}`; data.auctions[id] = { id, seller, itemId, qty, price, status:'open', createdAt:Date.now(), expiresAt:Date.now()+ttl }; save(data); return data.auctions[id] }
export function listAuctions() { const data = load(); let changed=false; for (const a of Object.values(data.auctions)) if (a.status==='open' && a.expiresAt <= Date.now()) { a.status='expired'; changed=true } if (changed) save(data); return Object.values(data.auctions).filter(a=>a.status==='open') }
export function getAuction(id) { return load().auctions[String(id||'').toUpperCase()] || null }
export function closeAuction(id, status='sold', buyer='') { const data=load(); const a=data.auctions[String(id||'').toUpperCase()]; if(!a||!['open','expired'].includes(a.status)) return null; a.status=status; a.buyer=buyer; a.closedAt=Date.now(); save(data); return a }
export function createTrade(from, target, itemId, qty, price, ttl=10*60_000) { const data=load(); const id=`T-${randomUUID().replace(/-/g,'').slice(0,8).toUpperCase()}`; data.trades[id]={id,from,target,itemId,qty,price,status:'pending',createdAt:Date.now(),expiresAt:Date.now()+ttl}; save(data); return data.trades[id] }
export function getTrade(id) { return load().trades[String(id||'').toUpperCase()] || null }
export function resolveTrade(id,target,accepted) { const data=load(),trade=data.trades[String(id||'').toUpperCase()]; if(!trade||trade.target!==target||trade.status!=='pending')return {ok:false,reason:'invalid'}; if(trade.expiresAt<=Date.now()){trade.status='expired';trade.resolvedAt=Date.now();save(data);return {ok:false,reason:'expired',trade}} trade.status=accepted?'accepted':'declined';trade.resolvedAt=Date.now();save(data);return {ok:true,accepted,trade} }
export function cancelTrade(id,from) { const data=load(),trade=data.trades[String(id||'').toUpperCase()]; if(!trade||trade.from!==from||trade.status!=='pending')return null; trade.status='cancelled';trade.resolvedAt=Date.now();save(data);return trade }
export default { createAuction, listAuctions, getAuction, closeAuction, createTrade, getTrade, resolveTrade, cancelTrade }
