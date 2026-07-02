//---------------------[ PLUGIN: TOOLS / MIXX ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { AIRich } from '../../lib/rich.js'

const plugin: PluginDef = {
  command: 'social',
  aliases: ['feed'],
  description: '𝘁𝗲𝘀 𝗳𝗲𝗲𝗱 𝘀𝗼𝗰𝗶𝗮𝗹 𝗹𝗮𝗻𝗴𝗸𝗮',
  emoji: '📱',
  category: 'tools',
  isOwner: true,

  async run(ctx) {
    const { sock, jid, fakeEventCombo } = ctx
    const rich = new AIRich(sock)

    rich.setTitle('𝗦𝗬𝗦𝗧𝗘𝗠 𝗦𝗢𝗖𝗜𝗔𝗟')
    rich.addText('> 乂 *ꜰᴇᴇᴅ ᴀʀᴛᴇꜰᴀᴄᴛ*\n\n__ʜᴇʀᴇ ɪꜱ ᴛʜᴇ ʀᴀʀᴇ ꜱᴏᴄɪᴀʟ ᴄᴀʀᴅ ᴘʀɪᴍɪᴛɪᴠᴇ.__')


    rich.addPost({
      title: '𝗡𝗜𝗫𝗘𝗟 𝗔𝗜',
      username: 'ɴɪxᴇʟ.ᴀɪ',
      post_caption: 'ᴛʜɪꜱ ɪꜱ ᴀ ʀᴀʀᴇ ᴘᴏꜱᴛ ᴘʀɪᴍɪᴛɪᴠᴇ.',
      thumbnail: 'https://i.pravatar.cc/500'
    })


    rich.addReels([{
      username: 'ᴇʟʏɴɴ.ʙᴏᴛ',
      thumbnail: 'https://i.pravatar.cc/500',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
    }])

    await rich.send(jid, { quoted: fakeEventCombo })
  }
}
export default plugin
