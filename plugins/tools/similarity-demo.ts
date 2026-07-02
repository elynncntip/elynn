//---------------------[ PLUGIN: TOOLS / SIMILARITY DEMO ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const CONTOH_COMMANDS = ['halo', 'sapa', 'cekstatus', 'infodiri', 'pamit']

function jarakKata(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => [])
  for (let i = 0; i <= a.length; i++) dp[i][0] = i
  for (let j = 0; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[a.length][b.length]
}

function carikataPalingMirip(input: string): string | null {
  let terbaik: string | null = null
  let jarakTerbaik = Infinity
  for (const kandidat of CONTOH_COMMANDS) {
    const jarak = jarakKata(input.toLowerCase(), kandidat.toLowerCase())
    if (jarak < jarakTerbaik) {
      jarakTerbaik = jarak
      terbaik = kandidat
    }
  }

  return jarakTerbaik <= 3 ? terbaik : null
}

const plugin: PluginDef = {
  command: 'cekmirip',
  aliases: ['cm'],
  description: '𝗱𝗲𝗺𝗼 𝘀𝗶𝗺𝗶𝗹𝗮𝗿𝗶𝘁𝘆 𝗺𝗮𝘁𝗰𝗵𝗶𝗻𝗴 𝗱𝗶 𝗽𝗹𝘂𝗴𝗶𝗻',
  emoji: '🔎',
  category: 'tools',

  async run(ctx: PluginCtx) {
    const { sock, jid, msg, text, reply, isSimilarityEnabled, prefix } = ctx

    if (!isSimilarityEnabled()) {
      await reply(sock, jid,
        `> ⬣ ꜰɪᴛᴜʀ ꜱɪᴍɪʟᴀʀɪᴛʏ ꜱᴇᴅᴀɴɢ \`OFF\` ꜱᴇᴄᴀʀᴀ ɢʟᴏʙᴀʟ.\n> ⬡ ɴʏᴀʟᴀᴋᴀɴ ᴅᴜʟᴜ ʟᴇᴡᴀᴛ \`${prefix}similarity on\` ʙᴜᴀᴛ ᴘᴀᴋᴀɪ ꜰɪᴛᴜʀ ɪɴɪ.`,
        msg
      )
      return
    }

    if (!text.trim()) {
      await reply(sock, jid,
        `> ⬡ ꜰᴏʀᴍᴀᴛ: \`${prefix}cekmirip <kata>\`\n> ⬡ ᴄᴏɴᴛᴏʜ: \`${prefix}cekmirip helo\``,
        msg
      )
      return
    }

    const hasil = carikataPalingMirip(text.trim())
    if (hasil) {
      await reply(sock, jid, `> ✅ ᴘᴀʟɪɴɢ ᴍɪʀɪᴘ ᴅᴇɴɢᴀɴ: \`${hasil}\``, msg)
    } else {
      await reply(sock, jid, `> ❌ ɢᴀᴋ ᴀᴅᴀ ʏᴀɴɢ ᴄᴜᴋᴜᴘ ᴍɪʀɪᴘ ᴅᴀʀɪ ᴅᴀꜰᴛᴀʀ ᴄᴏɴᴛᴏʜ.`, msg)
    }
  }
}

export default plugin
