//---------------------[ PLUGIN: STALK / CHESS.COM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

function errorMessage(error: any) {
  const data = error?.response?.data
  if (Buffer.isBuffer(data)) return data.toString('utf8').slice(0, 500)
  return data?.message || data?.error?.message || data?.error || error?.message || String(error)
}

function statLine(label: string, mode: any) {
  const last = mode?.last || {}
  const record = mode?.record || {}
  if (!last?.rating) return null
  return `• *${label}:* ${last.rating}  |  W ${record.win || 0} • L ${record.loss || 0} • D ${record.draw || 0}`
}

const plugin: PluginDef = {
  command: 'stalkchess', aliases: ['stalkchesscom', 'chessstalk'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗽𝗿𝗼𝗳𝗶𝗹 𝗱𝗮𝗻 𝗿𝗮𝘁𝗶𝗻𝗴 𝗽𝗲𝗺𝗮𝗶𝗻 𝗖𝗵𝗲𝘀𝘀.𝗰𝗼𝗺', emoji: '♟️', category: 'stalk', cooldown: 4000,
  async run(ctx: PluginCtx) {
    const username = ctx.args[0]?.trim()
    if (!username) return ctx.reply(ctx.sock, ctx.jid, `♟️ *ᴄʜᴇꜱꜱ.ᴄᴏᴍ ꜱᴛᴀʟᴋ*\n\nᴄᴏɴᴛᴏʜ: *${ctx.prefix}stalkchess MagnusCarlsen*`, ctx.msg)
    await ctx.reactLoading()
    try {
      const headers = { 'User-Agent': 'ElynnBot/1.2 (WhatsApp bot contact)' }
      const [profileResponse, statsResponse] = await Promise.all([
        ctx.axios.get(`https://api.chess.com/pub/player/${encodeURIComponent(username)}`, { headers, timeout: 20000 }),
        ctx.axios.get(`https://api.chess.com/pub/player/${encodeURIComponent(username)}/stats`, { headers, timeout: 20000 })
      ])
      const profile = profileResponse.data || {}
      const stats = statsResponse.data || {}
      const ratings = [
        statLine('ʀᴀᴘɪᴅ', stats.chess_rapid),
        statLine('ʙʟɪᴛᴢ', stats.chess_blitz),
        statLine('ʙᴜʟʟᴇᴛ', stats.chess_bullet),
        statLine('ᴅᴀɪʟʏ', stats.chess_daily)
      ].filter(Boolean).join('\n') || '• ʙᴇʟᴜᴍ ᴀᴅᴀ ʀᴀᴛɪɴɢ'
      const joined = profile.joined ? new Date(profile.joined * 1000).toLocaleDateString('id-ID') : '-'
      const lastOnline = profile.last_online ? new Date(profile.last_online * 1000).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'
      const caption =
        `♟️ *ᴄʜᴇꜱꜱ.ᴄᴏᴍ ᴘʀᴏꜰɪʟᴇ*\n\n` +
        `ᴜꜱᴇʀɴᴀᴍᴇ: *${profile.username || username}*\n` +
        `ɴᴀᴍᴀ: ${profile.name || '-'}\n` +
        `ᴛɪᴛʟᴇ: ${profile.title || '-'}\n` +
        `ꜰᴏʟʟᴏᴡᴇʀꜱ: ${profile.followers || 0}\n` +
        `ᴊᴏɪɴᴇᴅ: ${joined}\n` +
        `ʟᴀꜱᴛ ᴏɴʟɪɴᴇ: ${lastOnline}\n\n` +
        `*ʀᴀᴛɪɴɢ & ʀᴇᴄᴏʀᴅ*\n${ratings}\n\n` +
        `🔗 ${profile.url || `https://www.chess.com/member/${username}`}`
      if (profile.avatar) await ctx.sendImage(ctx.sock, ctx.jid, profile.avatar, caption, ctx.msg)
      else await ctx.reply(ctx.sock, ctx.jid, caption, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ᴄʜᴇꜱꜱ ꜱᴛᴀʟᴋ ɢᴀɢᴀʟ: ${errorMessage(error)}`, ctx.msg)
    } finally { await ctx.reactDone().catch(() => {}) }
  }
}

export default plugin
