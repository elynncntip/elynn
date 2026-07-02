//---------------------[ PLUGIN: BIZSTORE / LISTSTORE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button } from '../../lib/rich.js'
import { listStoreListEntries } from '../../database/storeList.js'

const plugin: PluginDef = {
  command: 'liststore', aliases: ['daftarlist', 'listkeyword'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗸𝗮𝘁𝗮 𝗸𝘂𝗻𝗰𝗶 𝗯𝗮𝗹𝗮𝘀𝗮𝗻 𝘁𝗼𝗸𝗼', emoji: '📋', category: 'bizstore',
  async run(ctx: PluginCtx) {
    const entries = listStoreListEntries()
    if (!entries.length) return ctx.reply(ctx.sock, ctx.jid, `Belum ada list tersimpan. Owner dapat menambah lewat \`${ctx.prefix}addlist kata|balasan\`.`, ctx.msg)
    const button = new Button(ctx.sock)
    button.setTitle('📋 𝗟𝗜𝗦𝗧 𝗧𝗢𝗞𝗢').setBody(`Tersedia *${entries.length}* kata kunci. Pilih salah satu untuk menampilkan balasannya.`).setFooter(ctx.config.botName)
      .addSelection('𝗣𝗶𝗹𝗶𝗵 𝗟𝗶𝘀𝘁').makeSection('𝗞𝗮𝘁𝗮 𝗞𝘂𝗻𝗰𝗶')
    for (const item of entries.slice(0, 30)) button.makeRow('LIST', item.keyword, item.response.slice(0, 70), item.keyword)
    await button.send(ctx.jid, { quoted: ctx.msg })
  }
}
export default plugin
