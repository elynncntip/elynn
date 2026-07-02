//---------------------[ PLUGIN: FUN / CEKSABAR ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/ceksabar.json', import.meta.url)

const plugin: PluginDef = {
  command: 'ceksabar',
  aliases: ['sabar', 'cekkesabaran'],
  description: '𝗖𝗲𝗸 𝘁𝗶𝗻𝗴𝗸𝗮𝘁 𝗸𝗲𝘀𝗮𝗯𝗮𝗿𝗮𝗻 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '🧘',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
