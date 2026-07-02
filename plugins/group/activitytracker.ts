//---------------------[ PLUGIN: GROUP / ACTIVITYTRACKER ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { track } from '../../database/groupActivity.js'

const plugin: PluginDef = {
  category: 'group',
  description: '𝗽𝗲𝗻𝗰𝗮𝘁𝗮𝘁 𝗮𝗸𝘁𝗶𝘃𝗶𝘁𝗮𝘀 𝗽𝗲𝘀𝗮𝗻 𝗺𝗲𝗺𝗯𝗲𝗿 𝗴𝗿𝘂𝗽',
  onAllMessages: true,
  isGroup: true,

  async run(ctx) {
    if (ctx.msg?.key?.fromMe) return
    const sender = await ctx.normalizeLid(ctx.sender)
    if (!sender || sender.endsWith('@g.us')) return
    track(ctx.jid, sender)
  }
}

export default plugin
