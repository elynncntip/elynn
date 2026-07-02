//---------------------[ PLUGIN: FUN / CEKJODOH ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekjodoh.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekjodoh',
  aliases: ['jodoh', 'cekpasangan'],
  description: '𝗖𝗲𝗸 𝘀𝗲𝗯𝗲𝗿𝗮𝗽𝗮 𝗯𝗲𝘀𝗮𝗿 𝗽𝗲𝗹𝘂𝗮𝗻𝗴 𝗷𝗼𝗱𝗼𝗵 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '💞',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
