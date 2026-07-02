//---------------------[ PLUGIN: AI / RESET SURFSENSE ] -----------------------\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { clearSurfSenseHistory } from '../../database/surfsense.js'

const plugin: PluginDef = {
  command: 'resetsurfsense',
  aliases: ['surfsensereset'],
  description: '𝗺𝗲𝗻𝗴𝗵𝗮𝗽𝘂𝘀 𝗿𝗶𝘄𝗮𝘆𝗮𝘁 𝗽𝗲𝗿𝗰𝗮𝗸𝗮𝗽𝗮𝗻 𝗦𝘂𝗿𝗳𝗦𝗲𝗻𝘀𝗲',
  emoji: '🗑️',
  category: 'ai',
  async run(ctx: PluginCtx) {
    clearSurfSenseHistory(ctx.sender)
    await ctx.reply(ctx.sock, ctx.jid, '> ✅ ꜱᴇꜱɪ ꜱᴜʀꜰꜱᴇɴꜱᴇ ʙᴇʀʜᴀꜱɪʟ ᴅɪʀᴇꜱᴇᴛ.', ctx.msg)
  }
}

export default plugin
