//---------------------[ PLUGIN: NSFW / NUDE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'nude',
  aliases: ['nud'],
  description: '𝗿𝗮𝗻𝗱𝗼𝗺 𝗻𝘂𝗱𝗲 𝗶𝗺𝗮𝗴𝗲',
  emoji: '🔞',
  category: 'nsfw',
  categoryLabel: '𝗡𝗦𝗙𝗪',
  categoryEmoji: '🔞',
  isOwner: false,
  isPremium: true,

  async run({ sock, jid, msg, reply, reactDone, axios }: PluginCtx) {
    await reply(sock, jid, '> ⬣ ᴄᴏᴍɪɴɢ ꜱᴏᴏɴ...', msg)
    await reactDone()
  }
}

export default plugin
