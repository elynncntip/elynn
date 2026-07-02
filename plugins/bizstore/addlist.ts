//---------------------[ PLUGIN: BIZSTORE / ADDLIST ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { setStoreListEntry } from '../../database/storeList.js'

const plugin: PluginDef = {
  command: 'addlist',
  aliases: ['setlist'],
  description: '𝗺𝗲𝗻𝗮𝗺𝗯𝗮𝗵 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝗱𝗮𝗻 𝗯𝗮𝗹𝗮𝘀𝗮𝗻 𝘁𝗼𝗸𝗼',
  emoji: '➕',
  category: 'bizstore',
  categoryLabel: '𝗧𝗢𝗞𝗢 𝗗𝗜𝗚𝗜𝗧𝗔𝗟',
  categoryEmoji: '🛒',
  isOwner: true,
  async run(ctx: PluginCtx) {
    const separator = ctx.text.indexOf('|')
    if (separator < 1) return ctx.reply(ctx.sock, ctx.jid, `Format: \`${ctx.prefix}addlist kata_kunci|isi balasan\`\nContoh: \`${ctx.prefix}addlist ff|List top up Free Fire tersedia di sini.\``, ctx.msg)
    const item = setStoreListEntry(ctx.text.slice(0, separator), ctx.text.slice(separator + 1))
    await ctx.reply(ctx.sock, ctx.jid, `✅ List *${item.keyword}* berhasil disimpan secara global.`, ctx.msg)
  }
}
export default plugin
