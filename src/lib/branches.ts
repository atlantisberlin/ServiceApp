export type BranchCode = { branch: string; code: string }

let _cache: BranchCode[] | null = null

/**
 * BRANCH_CODES: JSON-Array [{"branch":"Berlin","code":"..."}, ...] — anders
 * als die RetourenApp (ein globaler DEVICE_ACCESS_CODE) bekommt hier jede
 * Filiale ihren eigenen Geräte-Code, damit das Gerät fest der Filiale
 * zugeordnet ist und niemand die Filiale manuell auswählen muss.
 */
export function getBranchCodes(): BranchCode[] {
  if (_cache) return _cache

  const raw = process.env.BRANCH_CODES?.trim()
  if (!raw) {
    _cache = []
    return _cache
  }

  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) throw new Error('BRANCH_CODES muss ein JSON-Array sein')
    _cache = parsed
      .filter(
        (e): e is BranchCode =>
          typeof e?.branch === 'string' && typeof e?.code === 'string' &&
          e.branch.trim().length > 0 && e.code.trim().length > 0
      )
      .map((e) => ({ branch: e.branch.trim(), code: e.code.trim() }))
    return _cache
  } catch (err) {
    console.error('[branches] BRANCH_CODES konnte nicht geparst werden:', err)
    _cache = []
    return _cache
  }
}
