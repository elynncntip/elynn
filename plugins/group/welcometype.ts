//---------------------[ PLUGIN: GROUP / WELCOMETYPE ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Carousel, Button } from '../../lib/rich.js'
import { buatCanvasWelcomeElegan, buatCanvasLeaveElegan } from '../../lib/welcome.js'
import { getWelcomeType, setWelcomeType } from '../../database/welcome.js'
import { WELCOME_TYPES, getWelcomeTypePreset } from '../../lib/welcomeTypePresets.js'

async function createPreviewBuffer(presetId: string) {
  const sampleJid = '6285711513693@s.whatsapp.net'
  const version = getWelcomeTypePreset(presetId)
  const groupName = `TYPE ${version.number} • ${version.name}`
  return version.number % 2 === 0
    ? buatCanvasLeaveElegan(sampleJid, groupName, 128, null)
    : buatCanvasWelcomeElegan(sampleJid, groupName, 128, null)
}

const plugin: PluginDef = {
  command: 'welcometype',
  aliases: ['wctype', 'tipewelcome'],
  description: '𝗺𝗲𝗺𝗶𝗹𝗶𝗵 𝘁𝗶𝗽𝗲 𝘄𝗲𝗹𝗰𝗼𝗺𝗲/𝗴𝗼𝗼𝗱𝗯𝘆𝗲 𝗴𝗿𝘂𝗽',
  emoji: '🎨',
  category: 'group',
  categoryLabel: '𝗚𝗥𝗢𝗨𝗣 𝗠𝗘𝗡𝗨',
  categoryEmoji: '👥',
  isGroup: true,
  isAdmin: true,

  async run(ctx: PluginCtx) {
    const currentType = await getWelcomeType(ctx.jid)
    const action = String(ctx.args[0] || '').trim().toLowerCase()
    const rawType = String(ctx.args[1] || ctx.args[0] || '').trim().toLowerCase()

    if (['set', 'use', 'pakai', 'make', 'apply'].includes(action) || /^v[1-5]$/.test(rawType)) {
      const selected = /^v[1-5]$/.test(rawType)
        ? rawType
        : String(ctx.args[1] || '').trim().toLowerCase()
      const preset = getWelcomeTypePreset(selected)
      await setWelcomeType(ctx.jid, preset.id)
      await ctx.reply(
        ctx.sock,
        ctx.jid,
        `🎨 *𝘄𝗲𝗹𝗰𝗼𝗺𝗲 𝘁𝘆𝗽𝗲* berhasil diubah ke *versi ${preset.number}* (${preset.name}).`,
        ctx.msg
      )
      return
    }

    const carousel = new Carousel(ctx.sock)
    carousel
      .setBody(
        `🎨 𝗪𝗘𝗟𝗖𝗢𝗠𝗘 𝗧𝗬𝗣𝗘\n\nTipe aktif saat ini: *${getWelcomeTypePreset(currentType).name}* (${currentType.toUpperCase()})\nGeser kartu untuk melihat 5 tipe welcome yang tersedia, masing-masing memiliki format pesan yang berbeda saat ada member masuk atau keluar.`
      )
      .setFooter('Pilih tombol “Gunakan” pada kartu yang diinginkan.')
      .addPayload({
        messageContextInfo: {
          deviceListMetadata: {},
          deviceListMetadataVersion: 2
        }
      })

    for (const preset of WELCOME_TYPES) {
      const card = new Button(ctx.sock)
      const preview = await createPreviewBuffer(preset.id)
      card
        .setTitle(`𝗩𝗘𝗥𝗦𝗜 ${preset.number}`)
        .setSubtitle(preset.name)
        .setImage(preview)
        .setBody(
          `${preset.summary}\n\nFormat event: ${preset.eventMode}\nStatus: ${currentType === preset.id ? 'AKTIF SEKARANG' : 'TERSEDIA'}\nID: ${preset.id.toUpperCase()}`
        )
        .setFooter('Swipe kartu lalu pilih tombol untuk memakai tipe ini.')
        .addReply('✅ 𝗚𝘂𝗻𝗮𝗸𝗮𝗻', `${ctx.prefix}welcometype set ${preset.id}`)
      carousel.addCard(await card.toCard())
    }

    await carousel.send(ctx.jid, { quoted: ctx.fakeEventCombo || ctx.msg })
  }
}

export default plugin
