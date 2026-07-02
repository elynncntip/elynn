//---------------------[ LIB: GROUPSTATE ] -----------------------\\

const grupSedangKickall = new Set()

export function setKickallInProgress(jid, status) {
  if (status) grupSedangKickall.add(jid)
  else grupSedangKickall.delete(jid)
}

export function isKickallInProgress(jid) {
  return grupSedangKickall.has(jid)
}

export async function executeKickTargets(sock, groupJid, targets, { batchSize = 5, delayMs = 2000 } = {}) {
  const uniqueTargets = [...new Set((targets || []).filter(Boolean))]
  if (!uniqueTargets.length) return { total: 0, targets: [] }
  setKickallInProgress(groupJid, true)
  try {
    for (let index = 0; index < uniqueTargets.length; index += batchSize) {
      await sock.groupParticipantsUpdate(groupJid, uniqueTargets.slice(index, index + batchSize), 'remove')
      if (index + batchSize < uniqueTargets.length) await new Promise(resolve => setTimeout(resolve, delayMs))
    }
    return { total: uniqueTargets.length, targets: uniqueTargets }
  } finally { setKickallInProgress(groupJid, false) }
}

export async function executeKickall(sock, groupJid, participants, { protectedJids = [], batchSize = 5, delayMs = 2000 } = {}) {
  const normalizedProtected = new Set(protectedJids.map(j => String(j || '').split(':')[0].split('@')[0]))
  const targets = (participants || []).filter(p => {
    if (p.admin === 'admin' || p.admin === 'superadmin') return false
    const jid = p.id || p.jid || p.lid || p.phoneNumber
    const number = String(jid || '').split(':')[0].split('@')[0]
    return jid && !normalizedProtected.has(number)
  }).map(p => p.id || p.jid || p.lid || p.phoneNumber)
  return executeKickTargets(sock, groupJid, targets, { batchSize, delayMs })
}
