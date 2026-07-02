//---------------------[ PLUGIN: OWNER / JOINGC ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'joingc', aliases: ['joingroup'], description: '𝗯𝗲𝗿𝗴𝗮𝗯𝘂𝗻𝗴 𝗸𝗲 𝗴𝗿𝘂𝗽 𝗱𝗮𝗿𝗶 𝗹𝗶𝗻𝗸 𝘂𝗻𝗱𝗮𝗻𝗴𝗮𝗻',
  emoji: '🔗', category: 'owner', isOwner: true,
  async run(ctx: PluginCtx) {
    const input = ctx.text.trim()
    const match = input.match(/chat\.whatsapp\.com\/([A-Za-z0-9_-]{15,30})/i)
    const code = match?.[1] || (/^[A-Za-z0-9_-]{15,30}$/.test(input) ? input : '')
    if (!code) return ctx.reply(ctx.sock, ctx.jid, `> ⬣ ꜰᴏʀᴍᴀᴛ: \`${ctx.prefix}joingc https://chat.whatsapp.com/KODE\``, ctx.msg)
    try {
      const groupJid = await ctx.sock.groupAcceptInvite(code)
      let subject = String(groupJid)
      try { subject = (await ctx.sock.groupMetadata(groupJid)).subject || subject } catch {}
      await ctx.reply(ctx.sock, ctx.jid, `> ✅ ʙᴏᴛ ʙᴇʀɢᴀʙᴜɴɢ ᴋᴇ *${subject}*.`, ctx.msg)
    } catch (error: any) {
      await ctx.reply(ctx.sock, ctx.jid, `> ❌ ɢᴀɢᴀʟ ᴊᴏɪɴ: \`${error?.message || error}\``, ctx.msg)
    }
  }
}
export default plugin
