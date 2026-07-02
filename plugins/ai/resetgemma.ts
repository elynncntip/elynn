//---------------------[ PLUGIN: AI / RESET GEMMA ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { clearGemmaSession } from '../../database/gemma.js'

const plugin: PluginDef = {
  command: 'resetgemma',
  aliases: ['gemmareset'],
  description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝘀𝗲𝘀𝗶 𝗽𝗲𝗿𝗰𝗮𝗸𝗮𝗽𝗮𝗻 𝗚𝗲𝗺𝗺𝗮',
  emoji: '🗑️',
  category: 'ai',
  async run(ctx: PluginCtx) {
    clearGemmaSession(ctx.sender)
    await ctx.reply(ctx.sock, ctx.jid, '> ✅ ꜱᴇꜱɪ ɢᴇᴍᴍᴀ ʙᴇʀʜᴀꜱɪʟ ᴅɪʀᴇꜱᴇᴛ.', ctx.msg)
  }
}

export default plugin
