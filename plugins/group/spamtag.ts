//---------------------[ PLUGIN: GROUP / SPAMTAG ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'

const SEND_DELAY_MS = 700

type SpamJob = {
  cancelled: boolean
  sent: number
  requested: number
}

const activeJobs = new Map<string, SpamJob>()

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function guide(prefix: string) {
  return [
    '> ⬣ ᴍᴀꜱᴜᴋᴋᴀɴ ᴊᴜᴍʟᴀʜ ᴅᴀɴ ᴘᴇꜱᴀɴ.',
    `> ⬡ ᴄᴏɴᴛᴏʜ : \`${prefix}spamtag 25 halo\``,
    `> ⬡ ᴀʟɪᴀꜱ : \`${prefix}tagspam 25 halo\``,
    `> ⬡ ꜱᴛᴏᴘ : \`${prefix}spamtag stop\``
  ].join('\n')
}

function parseAmount(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null
  const amount = Number(value)
  if (!Number.isSafeInteger(amount) || amount < 1) return null
  return amount
}

const plugin: PluginDef = {
  command: 'spamtag',
  aliases: ['tagspam'],
  description: '𝗞𝗶𝗿𝗶𝗺 𝗵𝗶𝗱𝗱𝗲𝗻 𝘁𝗮𝗴 𝗯𝗲𝗿𝘂𝗹𝗮𝗻𝗴 𝘁𝗮𝗻𝗽𝗮 𝗯𝗮𝘁𝗮𝘀 𝗺𝗮𝗸𝘀𝗶𝗺𝘂𝗺 𝗯𝘂𝗮𝘁𝗮𝗻',
  emoji: '📣',
  category: 'group',
  isGroup: true,
  isAdmin: true,

  async run(ctx) {
    const { sock, jid, msg, args, prefix, reply } = ctx
    const action = (args[0] || '').toLowerCase()

    if (action === 'stop' || action === 'cancel' || action === 'batal') {
      const job = activeJobs.get(jid)
      if (!job) return reply(sock, jid, '> ⬣ ᴛɪᴅᴀᴋ ᴀᴅᴀ ᴘʀᴏꜱᴇꜱ ꜱᴘᴀᴍᴛᴀɢ ʏᴀɴɢ ʙᴇʀᴊᴀʟᴀɴ.', msg)
      job.cancelled = true
      return reply(sock, jid, `> ⬣ ᴘʀᴏꜱᴇꜱ ᴅɪʜᴇɴᴛɪᴋᴀɴ ᴘᴀᴅᴀ \`${job.sent}/${job.requested}\`.`, msg)
    }

    if (activeJobs.has(jid)) {
      return reply(sock, jid, `> ⬣ ᴍᴀꜱɪʜ ᴀᴅᴀ ᴘʀᴏꜱᴇꜱ. ᴘᴀᴋᴀɪ \`${prefix}spamtag stop\`.`, msg)
    }

    const jumlah = parseAmount(args[0])
    const pesan = args.slice(1).join(' ').trim()
    if (!jumlah || !pesan) return reply(sock, jid, guide(prefix), msg)

    const participants = ctx.groupParticipants || (await sock.groupMetadata(jid)).participants || []
    const mentions = ctx.getParticipantMentionJids(participants)
    const job: SpamJob = { cancelled: false, sent: 0, requested: jumlah }
    activeJobs.set(jid, job)

    try {
      for (let index = 0; index < jumlah; index++) {
        if (job.cancelled) break

        await sock.sendMessage(
          jid,
          { text: pesan, mentions },
          index === 0 ? { quoted: msg } : {}
        )
        job.sent++

        if (index < jumlah - 1 && !job.cancelled) {
          await sleep(SEND_DELAY_MS)
        }
      }
    } finally {
      activeJobs.delete(jid)
    }
  }
}

export default plugin
