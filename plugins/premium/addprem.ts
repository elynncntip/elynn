//---------------------[ PLUGIN: PREMIUM / ADDPREM ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { addPremium, formatPremiumRemaining, parsePremiumDuration } from '../../database/premium.js'

const plugin: PluginDef = {
  command: 'addprem',
  aliases: ['addpremium'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗯𝗮𝗵𝗸𝗮𝗻 𝗺𝗮𝘀𝗮 𝗽𝗿𝗲𝗺𝗶𝘂𝗺 𝘂𝘀𝗲𝗿',
  emoji: '💎',
  category: 'premium',
  categoryLabel: '𝗣𝗥𝗘𝗠𝗜𝗨𝗠',
  categoryEmoji: '💎',
  isOwner: true,
  async run(ctx: PluginCtx) {
    const targetRaw = await ctx.getTargetJid()
    const numberArg = String(ctx.args[0] || '').replace(/\D/g, '')
    const target = targetRaw ? await ctx.normalizeLid(targetRaw) : (/^\d{7,15}$/.test(numberArg) ? `${numberArg}@s.whatsapp.net` : '')
    const durationRaw = [...ctx.args].reverse().find((value: string) => parsePremiumDuration(value) > 0) || ''
    const durationMs = parsePremiumDuration(durationRaw)
    if (!target || !durationMs) {
      return ctx.reply(ctx.sock, ctx.jid,
        `> 乂 *ᴀᴅᴅ ᴘʀᴇᴍɪᴜᴍ*\n\n` +
        `> ⬡ \`${ctx.prefix}addprem @user 30d\`\n` +
        `> ⬡ \`${ctx.prefix}addprem 628xxx 1y\`\n` +
        `> ⬡ ꜰᴏʀᴍᴀᴛ: \`m/h/d/w/mo/y\``, ctx.msg)
    }
    const entry = addPremium(target, durationMs, await ctx.normalizeLid(ctx.sender))
    await ctx.sock.sendMessage(ctx.jid, {
      text: `> 💎 *ᴘʀᴇᴍɪᴜᴍ ᴀᴄᴛɪᴠᴀᴛᴇᴅ*\n> ⬡ ᴜꜱᴇʀ: @${target.split('@')[0]}\n> ⬡ ꜱɪꜱᴀ: *${formatPremiumRemaining(entry.expiresAt)}*`,
      mentions: [target]
    }, { quoted: ctx.msg })
  }
}
export default plugin
