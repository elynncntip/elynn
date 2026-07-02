//---------------------[ PLUGIN: BIZSTORE / DELLIST ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { deleteStoreListEntry } from '../../database/storeList.js'

const plugin: PluginDef = {
  command: 'dellist', aliases: ['hapuslist'], description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝘁𝗼𝗸𝗼', emoji: '🗑️', category: 'bizstore', isOwner: true,
  async run(ctx: PluginCtx) {
    const keyword = ctx.text.trim()
    if (!keyword) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}dellist kata_kunci\``, ctx.msg)
    const removed = deleteStoreListEntry(keyword)
    await ctx.reply(ctx.sock, ctx.jid, removed ? `✅ List *${keyword}* berhasil dihapus.` : `❌ List *${keyword}* tidak ditemukan.`, ctx.msg)
  }
}
export default plugin
