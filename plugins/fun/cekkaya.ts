//---------------------[ PLUGIN: FUN / CEKKAYA ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekkaya.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekkaya',
  aliases: ['kaya', 'tajir'],
  description: '𝗖𝗲𝗸 𝘀𝗲𝗯𝗲𝗿𝗮𝗽𝗮 𝘁𝗮𝗷𝗶𝗿 𝗱𝗮𝗻 𝗯𝗲𝗿𝗱𝘂𝗶𝘁 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '💸',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
