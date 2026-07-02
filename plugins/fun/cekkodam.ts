//---------------------[ PLUGIN: FUN / CEKKODAM ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekkodam.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekkodam',
  aliases: ['kodam', 'cekkhodam', 'khodam'],
  description: '𝗖𝗲𝗸 𝗸𝗼𝗱𝗮𝗺 𝗿𝗮𝗻𝗱𝗼𝗺 𝗺𝗶𝗹𝗶𝗸 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '🧿',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
