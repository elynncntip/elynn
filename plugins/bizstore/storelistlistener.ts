//---------------------[ PLUGIN: BIZSTORE / LIST LISTENER ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { getStoreListEntry } from '../../database/storeList.js'

const listener: PluginDef = {
  category: 'bizstore', onAllMessages: true, description: '𝗯𝗮𝗹𝗮𝘀𝗮𝗻 𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝘁𝗼𝗸𝗼',
  async run(ctx: PluginCtx) {
    if ((ctx.msg as any)?.key?.fromMe) return
    const text = String(ctx.body || ctx.text || '').trim()
    if (!text || text.startsWith(ctx.prefix)) return
    const entry = getStoreListEntry(text)
    if (!entry) return
    await ctx.reply(ctx.sock, ctx.jid, entry.response, ctx.msg)
  }
}
export default listener
