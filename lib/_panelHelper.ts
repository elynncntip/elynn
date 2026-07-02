//---------------------[ LIB:  PANELHELPER ] -----------------------\\

import type { WASocket, proto } from 'elynn-baileys'
import { generateWAMessageFromContent, prepareWAMessageMedia } from 'elynn-baileys'
import { Button } from './rich.js'
import { PANEL_CONFIG } from './panel.js'

const BANNER_URL = 'https://files.catbox.moe/f1y29f.png'

export interface PanelPmOptions {
  sock: WASocket
  to: string
  title: string
  body: string
  buttons?: { label: string; value: string; type: 'copy' | 'url' }[]
}

export async function sendPanelPm(opts: PanelPmOptions) {
  const { sock, to, title, body, buttons = [] } = opts

  const btn = new Button(sock)
  btn.setTitle(title)
  btn.setBody(body)
  btn.setFooter('✦ ᴇʟʏɴɴ ᴘʀɪᴠᴀᴛᴇ ꜱᴇʀᴠᴇʀ ꜱʏꜱᴛᴇᴍ')


  btn.setParams({
    tap_target_configuration: {
      title: '乂 𝗘𝗟𝗬𝗡𝗡 𝗣𝗔𝗡𝗘𝗟',
      description: 'ᴇʟʏɴɴ-ᴘʀɪᴠᴀᴛᴇ-ʙᴏᴛ',
      canonical_url: PANEL_CONFIG.url,
      domain: 'elynn.xyz',
      button_index: 0,
      thumbnail_url: BANNER_URL
    }
  })

  for (const b of buttons) {
    if (b.type === 'copy') btn.addCopy(b.label, b.value)
    else btn.addUrl(b.label, b.value)
  }

  await btn.send(to)
}
