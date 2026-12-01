export function readAccountResetLink({ hash = '', query = {} } = {}) {
  const fragment = new URLSearchParams(hash.slice(1))
  // A fragment is authoritative when present; legacy links carry the proof in the query.
  const tokens = hash ? fragment.getAll('token') : [query.token]
  const proof = tokens.length === 1 ? tokens[0] : null
  return {
    token: typeof proof === 'string' && /^[\w-]{1,256}$/.test(proof) ? proof : '',
    invalidLink: 'error' in query || fragment.has('error'),
    redirect: query.redirect,
  }
}
