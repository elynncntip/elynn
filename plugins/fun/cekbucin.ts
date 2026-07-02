//---------------------[ PLUGIN: FUN / CEKBUCIN ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekbucin.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekbucin',
  aliases: ['bucin', 'cekbudakcinta'],
  description: '𝗖𝗲𝗸 𝘀𝗲𝗯𝗲𝗿𝗮𝗽𝗮 𝗯𝘂𝗰𝗶𝗻 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '💘',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
