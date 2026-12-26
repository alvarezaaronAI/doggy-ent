import { readFileSync } from 'node:fs'

export function storefrontVersion(env) {
  const version = readFileSync(new URL('../../VERSION', import.meta.url), 'utf8').trim()
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error('Expected a numeric major.minor.patch in VERSION')
  }
  // A branch name alone is never evidence that a build is in production.
  if (env.VERCEL_ENV === 'production') return 'v' + version
  if (env.VERCEL_GIT_COMMIT_REF === 'dev-main') return 'v' + version + '-dev'
  return 'v' + version + (env.VERCEL_ENV === 'preview' ? '-preview' : '-local')
}
