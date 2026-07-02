//---------------------[ PLUGIN: RPG / ACHIEVEMENT ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { getClaimed, claim } from '../../database/achievement.js'

const ACHIEVEMENTS = [
  { id: 'level5', label: 'Pemula Tangguh', check: (u: any) => (u.level || 1) >= 5, gold: 100, exp: 20 },
  { id: 'level10', label: 'Petualang Andal', check: (u: any) => (u.level || 1) >= 10, gold: 250, exp: 50 },
  { id: 'win5', label: 'Lima Kemenangan', check: (u: any) => (u.wins || 0) >= 5, gold: 175, exp: 35 },
  { id: 'dungeon3', label: 'Penjelajah Dungeon', check: (u: any) => (u.dungeonClears || 0) >= 3, gold: 225, exp: 45 },
  { id: 'gold5000', label: 'Tabungan 5K', check: (u: any) => (u.gold || 0) >= 5000, gold: 100, exp: 60 }
]

const plugin: PluginDef = {
  command: 'achievement',
  aliases: ['pencapaian'],
  description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗱𝗮𝗻 𝗺𝗲𝗻𝗴𝗸𝗹𝗮𝗶𝗺 𝗮𝗰𝗵𝗶𝗲𝘃𝗲𝗺𝗲𝗻𝘁 𝗥𝗣𝗚',
  emoji: '🏅',
  category: 'rpg',

  async run(ctx) {
    const jid = await ctx.normalizeLid(ctx.sender)
    const user = await ctx.getUser(jid)
    const claimed = new Set(getClaimed(jid))
    const unlocked = ACHIEVEMENTS.filter(a => a.check(user))
    const fresh = unlocked.filter(a => !claimed.has(a.id))
    let rewardGold = 0, rewardExp = 0
    for (const item of fresh) { rewardGold += item.gold; rewardExp += item.exp }
    if (fresh.length) {
      claim(jid, fresh.map(x => x.id))
      await ctx.addGold(jid, rewardGold)
      await ctx.addExp(jid, rewardExp)
    }
    const lines = ACHIEVEMENTS.map(a => `${a.check(user) ? '✅' : '🔒'} ${a.label}${claimed.has(a.id) || fresh.some(x => x.id === a.id) ? ' · diklaim' : ''}`).join('\n')
    await ctx.reply(ctx.sock, ctx.jid, `*🏅 ᴀᴄʜɪᴇᴠᴇᴍᴇɴᴛ*\n${lines}${fresh.length ? `\n\n🎁 ᴋʟᴀɪᴍ ʙᴀʀᴜ: +${rewardExp} ᴇxᴘ, +${rewardGold} ɢᴏʟᴅ` : '\n\n> ʙᴇʟᴜᴍ ᴀᴅᴀ ʀᴇᴡᴀʀᴅ ʙᴀʀᴜ ᴜɴᴛᴜᴋ ᴅɪᴋʟᴀɪᴍ.'}`, ctx.msg)
  }
}
export default plugin
