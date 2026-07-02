//---------------------[ LIB: INTERACTIVE INPUT ] -----------------------\\

const pendingInputs = globalThis.__elynnPendingInputs || new Map()
globalThis.__elynnPendingInputs = pendingInputs

function keyOf(sender, jid) {
  return `${String(sender || '').toLowerCase()}|${String(jid || '').toLowerCase()}`
}

export function setPendingInput({ sender, jid, type = 'text', ttlMs = 5 * 60_000, label = '', handler }) {
  if (typeof handler !== 'function') throw new TypeError('handler wajib berupa function')
  const key = keyOf(sender, jid)
  const entry = {
    type,
    label,
    createdAt: Date.now(),
    expiresAt: Date.now() + Math.max(10_000, Number(ttlMs) || 0),
    handler
  }
  pendingInputs.set(key, entry)
  return entry
}

export function cancelPendingInput(sender, jid) {
  return pendingInputs.delete(keyOf(sender, jid))
}

export function getPendingInput(sender, jid) {
  const key = keyOf(sender, jid)
  const entry = pendingInputs.get(key)
  if (!entry) return null
  if (entry.expiresAt <= Date.now()) {
    pendingInputs.delete(key)
    return null
  }
  return entry
}

export async function consumePendingInput(ctx) {
  const entry = getPendingInput(ctx.sender, ctx.jid)
  if (!entry) return false

  const raw = String(ctx.body ?? ctx.text ?? '').trim()
  const prefix = String(ctx.prefix || '.')
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const cancelPattern = new RegExp(`^${escapedPrefix}(?:cancel|batal)$`, 'i')
  const commandLike = raw.startsWith(prefix)
  if (commandLike && !cancelPattern.test(raw)) return false

  pendingInputs.delete(keyOf(ctx.sender, ctx.jid))
  if (cancelPattern.test(raw)) {
    await ctx.reply(ctx.sock, ctx.jid, '> ✅ input dibatalkan.', ctx.msg)
    return true
  }

  await entry.handler({ ...ctx, pending: entry })
  return true
}

export function cleanupPendingInputs() {
  const now = Date.now()
  for (const [key, value] of pendingInputs) {
    if (!value || value.expiresAt <= now) pendingInputs.delete(key)
  }
}

setInterval(cleanupPendingInputs, 60_000).unref?.()

export default { setPendingInput, cancelPendingInput, getPendingInput, consumePendingInput }
