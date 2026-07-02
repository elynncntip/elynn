//---------------------[ PLUGIN: TOOLS / TES ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Button, ButtonV2, Carousel, AIRich } from '../../lib/rich.js'

const SAMPLE_IMG = 'https://i.pravatar.cc/500'
const SAMPLE_IMG2 = 'https://picsum.photos/seed/nixel/500/500'
const SAMPLE_VIDEO = 'https://www.w3schools.com/html/mov_bbb.mp4'

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms))
}

type FeatureFn = (ctx: PluginCtx) => Promise<void>

const FEATURES: Record<string, FeatureFn> = {

  async button(ctx) {
    const { sock, jid, msg } = ctx
    const btn = new Button(sock)
    btn.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘').setSubtitle('𝗜𝗻𝘁𝗲𝗿𝗮𝗰𝘁𝗶𝘃𝗲 𝗠𝗲𝘀𝘀𝗮𝗴𝗲').setBody('ᴘɪʟɪʜ ᴍᴇɴᴜ ᴅɪ ʙᴀᴡᴀʜ').setFooter('© ɴɪxᴇʟ')
    btn.setImage(SAMPLE_IMG)
    btn.addReply('📋 𝗠𝗲𝗻𝘂', 'tes_menu')
    btn.addUrl('🌐 𝗪𝗲𝗯𝘀𝗶𝘁𝗲', 'https://example.com')
    btn.addCopy('📑 𝗖𝗼𝗽𝘆 𝗖𝗼𝗱𝗲', 'NIXCODE-123')
    btn.addSelection('🗂️ 𝗣𝗶𝗹𝗶𝗵 𝗞𝗮𝘁𝗲𝗴𝗼𝗿𝗶')
    btn.makeSection('𝗞𝗮𝘁𝗲𝗴𝗼𝗿𝗶 𝗔')
    btn.makeRow('', '𝗥𝗼𝘄 𝟭', '𝗱𝗲𝘀𝗸𝗿𝗶𝗽𝘀𝗶 𝗿𝗼𝘄 𝟭', 'row1')
    btn.makeRow('', '𝗥𝗼𝘄 𝟮', '𝗱𝗲𝘀𝗸𝗿𝗶𝗽𝘀𝗶 𝗿𝗼𝘄 𝟮', 'row2')
    await btn.send(jid, { quoted: msg })
  },


  async buttonv2(ctx) {
    const { sock, jid, msg } = ctx
    const btn2 = new ButtonV2(sock)
    btn2.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘').setSubtitle('𝗕𝘂𝘁𝘁𝗼𝗻𝘀 𝗠𝗲𝘀𝘀𝗮𝗴𝗲 (𝗹𝗲𝗴𝗮𝗰𝘆)').setBody('ʜᴀʟᴏ ᴅᴜɴɪᴀ').setFooter('ꜰᴏᴏᴛᴇʀ ᴍᴇꜱꜱᴀɢᴇ')
    btn2.setThumbnail(SAMPLE_IMG)
    btn2.addButton('📋 𝗠𝗲𝗻𝘂', 'tes_menu_v2')
    btn2.addButton('👤 𝗣𝗿𝗼𝗳𝗶𝗹𝗲', 'tes_profile_v2')
    await btn2.send(jid, { quoted: msg })
  },


  async carousel(ctx) {
    const { sock, jid, msg } = ctx
    const card1 = new Button(sock)
    card1.setTitle('𝗕𝘂𝗿𝗴𝗲𝗿 🍔').setBody('ʙᴜʀɢᴇʀ ᴛᴇʀᴇɴᴀᴋ').setFooter('$5').setImage(SAMPLE_IMG)
    card1.addReply('🛒 𝗕𝘂𝘆', 'tes_buy_burger')

    const card2 = new Button(sock)
    card2.setTitle('𝗣𝗶𝘇𝘇𝗮 🍕').setBody('ᴘɪᴢᴢᴀ ᴍᴏᴢᴢᴀʀᴇʟʟᴀ').setFooter('$7').setImage(SAMPLE_IMG2)
    card2.addReply('🛒 𝗕𝘂𝘆', 'tes_buy_pizza')

    const carousel = new Carousel(sock)
    carousel.setBody('🧪 ᴘʀᴏᴅᴜᴄᴛ ʟɪꜱᴛ').setFooter('ꜱᴡɪᴘᴇ ᴜɴᴛᴜᴋ ʟɪʜᴀᴛ')
    carousel.addCard(await card1.toCard())
    carousel.addCard(await card2.toCard())
    await carousel.send(jid, { quoted: msg })
  },


  async text(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘')
    rich.addText('ɪɴɪ ᴀᴅᴀʟᴀʜ ᴛᴇxᴛ ᴛɪᴘ (ᴍᴇᴛᴀᴅᴀᴛᴀ ᴛᴇxᴛ)')
    rich.addText('**ʜᴀʟᴏ ᴅᴜɴɪᴀ**\n\nɴɪxᴄᴏᴅᴇ')
    rich.addTip('Yellow Text')
    rich.addText('ɪɴɪ ʜʏᴘᴇʀʟɪɴᴋ:\n[ɢᴏᴏɢʟᴇ](https://google.com)')
    rich.addText('ɪɴɪ ᴀᴜᴛᴏ ᴄɪᴛᴀᴛɪᴏɴ (ᴄᴜᴍᴀ ɪᴋᴏɴ, ᴛᴇᴋꜱ ꜱᴇɴɢᴀᴊᴀ ᴋᴏꜱᴏɴɢ, ᴅɪᴘᴀᴋᴀɪ ɪɴʟɪɴᴇ ᴅɪ ᴛᴇɴɢᴀʜ ᴋᴀʟɪᴍᴀᴛ ʙᴜᴋᴀɴ ʙᴇʀᴅɪʀɪ ꜱᴇɴᴅɪʀɪ):\n[](https://example.com)')
    rich.addText('ɪɴɪ ʟᴀᴛᴇx (ᴘᴀᴋᴀɪ ᴋᴜʀᴜɴɢ ꜱᴜᴅᴜᴛ <ᴜʀʟ>, ʙᴜᴋᴀɴ ᴋᴜʀᴜɴɢ ʙɪᴀꜱᴀ):\n[ᴇ=ᴍᴄ^2|120|60]<https://latex.codecogs.com/png.latex?E=mc^2>')
    await rich.send(jid, { quoted: msg })
  },


  async tip(ctx) {
    const { sock, jid, msg } = ctx
    const richA = new AIRich(sock)
    richA.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗧𝗶𝗽 (𝘀𝗲𝗻𝗱𝗶𝗿𝗶𝗮𝗻, 𝘀𝘂𝗯𝗺𝗲𝘀𝘀𝗮𝗴𝗲 𝗽𝗲𝗿𝘁𝗮𝗺𝗮)')
    richA.addTip('Yellow Text — solo')
    await richA.send(jid, { quoted: msg })

    const richB = new AIRich(sock)
    richB.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗧𝗶𝗽 (𝘀𝗲𝘀𝘂𝗱𝗮𝗵 𝗮𝗱𝗱𝗧𝗲𝘅𝘁)')
    richB.addText('ᴛᴇᴋꜱ ʙɪᴀꜱᴀ ᴅᴜʟᴜ ɴɪʜ.')
    richB.addTip('Yellow Text — sesudah addText')
    await richB.send(jid, { quoted: msg })
  },


  async code(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗖𝗼𝗱𝗲')
    rich.addText('ᴊᴀᴠᴀꜱᴄʀɪᴘᴛ ᴋᴏᴅᴇ:')
    rich.addCode('javascript', `class Nixel {\n  static hello() {\n    return 'Hello World';\n  }\n}`)
    await rich.send(jid, { quoted: msg })
  },


  async table(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗧𝗮𝗯𝗹𝗲')
    rich.addText('ᴄᴏɴᴛᴏʜ ᴛᴀʙʟᴇ:')
    rich.addTable([
      ['ꜱᴛᴀᴛꜱ', 'ᴠᴀʟᴜᴇ'],
      ['ᴜꜱᴇʀɴᴀᴍᴇ', '@ɴɪxᴇʟ'],
      ['ꜰᴏʟʟᴏᴡᴇʀꜱ', '1234'],
    ])
    await rich.send(jid, { quoted: msg })
  },


  async image(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗜𝗺𝗮𝗴𝗲')
    rich.addText('ꜱɪɴɢʟᴇ ɪᴍᴀɢᴇ:')
    rich.addImage(SAMPLE_IMG)
    rich.addText('ᴍᴜʟᴛɪ ɪᴍᴀɢᴇ:')
    rich.addImage([SAMPLE_IMG, SAMPLE_IMG2])
    await rich.send(jid, { quoted: msg })
  },


  async video(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗩𝗶𝗱𝗲𝗼')
    rich.addText('ᴄᴏɴᴛᴏʜ ᴠɪᴅᴇᴏ:')
    rich.addVideo(SAMPLE_VIDEO)
    await rich.send(jid, { quoted: msg })
  },


  async post(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗣𝗼𝘀𝘁')
    rich.addText('ᴄᴏɴᴛᴏʜ ᴘᴏꜱᴛ ᴄᴀʀᴅ (ʜꜱᴄʀᴏʟʟ):')
    rich.addPost([
      { title: 'Reaction #1', username: 'nixel.ai', thumbnail_url: SAMPLE_IMG, is_verified: true, post_type: 'IMAGE' },
      { title: 'Reaction #2', username: 'nixel.ai', thumbnail_url: SAMPLE_IMG2, is_verified: true, post_type: 'IMAGE' },
    ])
    await rich.send(jid, { quoted: msg })
  },


  async product(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗣𝗿𝗼𝗱𝘂𝗰𝘁')
    rich.addText('ꜱɪɴɢʟᴇʟᴀʏᴏᴜᴛ ᴘʀᴏᴅᴜᴄᴛ:')
    rich.addProduct({ title: 'Fiora Sylvie', brand: 'Nixel', price: 'Rp 0', sale_price: 'Rp 1000', image_url: SAMPLE_IMG })
    rich.addText('ʜꜱᴄʀᴏʟʟ ᴘʀᴏᴅᴜᴄᴛ (ᴀʀʀᴀʏ):')
    rich.addProduct([
      { title: 'Fiora Sylvie', brand: 'Nixel', price: 'Rp 0', sale_price: 'Rp 1000', image_url: SAMPLE_IMG },
      { title: 'Fiora Sylvie 2', brand: 'Nixel', price: 'Rp 0', sale_price: 'Rp 1000', image_url: SAMPLE_IMG2 },
    ])
    await rich.send(jid, { quoted: msg })
  },


  async source(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗦𝗼𝘂𝗿𝗰𝗲')
    rich.addText('ᴄᴏɴᴛᴏʜ ꜱᴜᴍʙᴇʀ ʀᴇꜰᴇʀᴇɴꜱɪ:')
    rich.addSource([SAMPLE_IMG, 'https://google.com', 'Google'])
    await rich.send(jid, { quoted: msg })
  },


  async suggest(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗦𝘂𝗴𝗴𝗲𝘀𝘁')
    rich.addText('ᴄᴏɴᴛᴏʜ ꜰᴏʟʟᴏᴡ-ᴜᴘ ꜱᴜɢɢᴇꜱᴛɪᴏɴ (ᴘɪʟʟ ᴅɪ ʙᴀᴡᴀʜ ɪɴɪ, ᴄᴏʙᴀ ᴛᴀᴘ ꜱᴀᴛᴜ-ꜱᴀᴛᴜ ʙᴜᴀᴛ ɴɢᴇᴄᴇᴋ):')
    rich.addSuggest(['Lanjutkan', 'Jelaskan lagi', 'Buat contoh lain'])
    await rich.send(jid, { quoted: msg })
  },


  async reels(ctx) {
    const { sock, jid, msg } = ctx
    const rich = new AIRich(sock)
    rich.setTitle('🧪 𝗡𝗜𝗫𝗖𝗢𝗗𝗘 — 𝗥𝗲𝗲𝗹𝘀')
    rich.addText('ᴄᴏɴᴛᴏʜ ʀᴇᴇʟꜱ ᴄᴀʀᴅ:')
    rich.addReels([
      { username: 'nixel.ai', thumbnailUrl: SAMPLE_IMG, videoUrl: SAMPLE_VIDEO, is_verified: true },
    ])
    await rich.send(jid, { quoted: msg })
  },
}

const FEATURE_NAMES = Object.keys(FEATURES)

const plugin: PluginDef = {
  command: 'tes',
  aliases: ['testrich', 'tesrich'],
  description: '𝗧𝗲𝘀 𝘀𝗲𝗺𝘂𝗮 𝗳𝗶𝘁𝘂𝗿 𝗿𝗶𝗰𝗵.𝗷𝘀 (𝗯𝘂𝘁𝘁𝗼𝗻, 𝗯𝘂𝘁𝘁𝗼𝗻𝘃𝟮, 𝗰𝗮𝗿𝗼𝘂𝘀𝗲𝗹, 𝗔𝗜𝗥𝗶𝗰𝗵 𝘁𝗲𝘅𝘁/𝗰𝗼𝗱𝗲/𝘁𝗮𝗯𝗹𝗲/𝗶𝗺𝗮𝗴𝗲/𝘃𝗶𝗱𝗲𝗼/𝗽𝗼𝘀𝘁/𝗱𝗹𝗹)',
  emoji: '🧪',
  category: 'tools',
  categoryLabel: '𝗧𝗢𝗢𝗟𝗦',
  categoryEmoji: '🧰',
  isOwner: true,

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, reply, args, prefix, reactLoading, reactDone } = ctx

    const sub = args[0]?.toLowerCase()

    if (sub === 'list') {
      await reply(sock, jid,
        `> 🧪 *ᴅᴀꜰᴛᴀʀ ꜰɪᴛᴜʀ ʀɪᴄʜ.ᴊꜱ*\n` +
        FEATURE_NAMES.map((f) => `│ ⬡ \`${prefix}tes ${f}\``).join('\n') +
        `\n╰─⬣\n\n> ⬡ \`${prefix}tes\` ᴛᴀɴᴘᴀ ᴀʀɢᴜᴍᴇɴ = ᴊᴀʟᴀɴɪɴ ꜱᴇᴍᴜᴀ, ꜱᴀᴛᴜ-ꜱᴀᴛᴜ.`,
        msg
      )
      return
    }

    await reactLoading()


    if (sub && FEATURES[sub]) {
      try {
        await FEATURES[sub](ctx)
        await reply(sock, jid, `> ✅ ꜰɪᴛᴜʀ \`${sub}\` ʙᴇʀʜᴀꜱɪʟ ᴅɪᴋɪʀɪᴍ.`, msg)
      } catch (e: any) {
        await reply(sock, jid, `> ❌ ꜰɪᴛᴜʀ \`${sub}\` ᴇʀʀᴏʀ:\n\`\`\`\n${e?.message || e}\n\`\`\``, msg)
      }
      await reactDone()
      return
    }

    if (sub && !FEATURES[sub]) {
      await reply(sock, jid, `> ⬣ ꜰɪᴛᴜʀ \`${sub}\` ɢᴀᴋ ᴋᴇᴛᴇᴍᴜ. ᴋᴇᴛɪᴋ \`${prefix}tes list\` ʙᴜᴀᴛ ʟɪᴀᴛ ᴅᴀꜰᴛᴀʀɴʏᴀ.`, msg)
      await reactDone()
      return
    }


    await reply(sock, jid,
      `> 🧪 *ᴍᴜʟᴀɪ ᴛᴇꜱ ꜱᴇᴍᴜᴀ ꜰɪᴛᴜʀ ʀɪᴄʜ.ᴊꜱ*\n│ ⬡ ᴛᴏᴛᴀʟ ꜰɪᴛᴜʀ: \`${FEATURE_NAMES.length}\`\n│ ⬡ ᴛɪᴀᴘ ꜰɪᴛᴜʀ ᴅɪᴋɪʀɪᴍ ꜱᴇʙᴀɢᴀɪ ᴘᴇꜱᴀɴ ᴛᴇʀᴘɪꜱᴀʜ.\n╰─⬣`,
      msg
    )

    const results: { name: string, status: 'OK' | 'ERROR', detail: string }[] = []

    for (const name of FEATURE_NAMES) {
      try {
        await FEATURES[name](ctx)
        results.push({ name, status: 'OK', detail: 'terkirim' })
      } catch (e: any) {
        results.push({ name, status: 'ERROR', detail: (e?.message || String(e)).slice(0, 200) })
        await reply(sock, jid, `> ❌ ꜰɪᴛᴜʀ \`${name}\` ᴇʀʀᴏʀ:\n\`\`\`\n${(e?.message || e)}\n\`\`\``, msg)
      }
      await sleep(1200)
    }

    const okCount = results.filter((r) => r.status === 'OK').length
    const errCount = results.filter((r) => r.status === 'ERROR').length
    const failed = results.filter((r) => r.status === 'ERROR')

    let summary = `> 🧪 *ᴛᴇꜱ ꜱᴇʟᴇꜱᴀɪ*\n` +
      `╭─[ ✦ *ʜᴀꜱɪʟ* ]\n` +
      `│ ⬡ ✅ ᴏᴋ: \`${okCount}\`\n` +
      `│ ⬡ ❌ ᴇʀʀᴏʀ: \`${errCount}\`\n` +
      `│ ⬡ ᴛᴏᴛᴀʟ: \`${results.length}\`\n` +
      `╰─⬣`

    if (failed.length) {
      summary += `\n\n` + failed.map((r) => `│ ❌ \`${r.name}\` — ${r.detail}`).join('\n')
    }

    await reply(sock, jid, summary, msg)
    await reactDone()
  }
}

export default plugin
