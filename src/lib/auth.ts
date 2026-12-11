export interface ParsedAuthUrl {
  code: string | null
  codeSource: 'search' | 'hash' | null
  errorDescription: string | null
  isRecovery: boolean
  hasAuthParams: boolean
}

export interface PasswordValidationResult {
  valid: boolean
  score: 0 | 1 | 2 | 3
  label: string
  message: string | null
}

const AUTH_QUERY_KEYS = [
  'code',
  'error',
  'error_code',
  'error_description',
  'sb',
]

export function getAppBaseUrl(
  origin = typeof window !== 'undefined' ? window.location.origin : 'https://j-ar-vis.github.io',
  baseUrl = import.meta.env?.BASE_URL ?? '/'
): string {
  const normalizedBase = baseUrl.startsWith('/') ? baseUrl : `/${baseUrl}`
  const withTrailing = normalizedBase.endsWith('/') ? normalizedBase : `${normalizedBase}/`
  return `${origin.replace(/\/+$/, '')}${withTrailing}`
}

export function getAuthRedirectUrl(
  hashRoute?: string,
  origin?: string,
  baseUrl?: string
): string {
  const base = getAppBaseUrl(origin, baseUrl)
  if (!hashRoute) return base
  const cleanRoute = hashRoute.startsWith('/') ? hashRoute : `/${hashRoute}`
  return `${base}#${cleanRoute}`
}

export function parseAuthRedirectParams(href: string): ParsedAuthUrl {
  const url = new URL(href, 'https://dayloop.local')
  const searchCode = url.searchParams.get('code')
  const searchError =
    url.searchParams.get('error_description') || url.searchParams.get('error')
  const searchType = url.searchParams.get('type')

  const rawHash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash
  let hashParams = new URLSearchParams()

  if (rawHash.startsWith('/')) {
    const qIdx = rawHash.indexOf('?')
    if (qIdx !== -1) {
      hashParams = new URLSearchParams(rawHash.slice(qIdx + 1))
    }
  } else if (rawHash.includes('=')) {
    hashParams = new URLSearchParams(rawHash)
  }

  const hashCode = hashParams.get('code')
  const hashError = hashParams.get('error_description') || hashParams.get('error')
  const hashType = hashParams.get('type')
  const hasImplicitTokens =
    hashParams.has('access_token') || hashParams.has('refresh_token')

  const code = searchCode || hashCode || null
  const codeSource = searchCode ? 'search' : hashCode ? 'hash' : null
  const errorDescription = searchError || hashError || null
  const isRecovery = searchType === 'recovery' || hashType === 'recovery'
  const hasAuthParams = Boolean(
    code || errorDescription || hasImplicitTokens || searchType || hashType
  )

  return {
    code,
    codeSource,
    errorDescription,
    isRecovery,
    hasAuthParams,
  }
}

export function buildCleanedUrl(href: string): string {
  const url = new URL(href, 'https://dayloop.local')

  for (const key of AUTH_QUERY_KEYS) {
    url.searchParams.delete(key)
  }
  if (url.searchParams.get('type') === 'recovery') {
    url.searchParams.delete('type')
  }

  const rawHash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash
  if (rawHash.startsWith('/')) {
    const qIdx = rawHash.indexOf('?')
    if (qIdx !== -1) {
      const routePart = rawHash.slice(0, qIdx)
      const hp = new URLSearchParams(rawHash.slice(qIdx + 1))
      for (const key of AUTH_QUERY_KEYS) {
        hp.delete(key)
      }
      if (hp.get('type') === 'recovery') {
        hp.delete('type')
      }
      const nextQs = hp.toString()
      url.hash = nextQs ? `#${routePart}?${nextQs}` : `#${routePart}`
    }
  } else if (
    rawHash.includes('access_token=') ||
    rawHash.includes('error=') ||
    rawHash.includes('error_description=') ||
    rawHash.includes('type=recovery')
  ) {
    url.hash = ''
  }

  const searchStr = url.searchParams.toString()
  return `${url.pathname}${searchStr ? `?${searchStr}` : ''}${url.hash}`
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (password.length < 8) {
    return {
      valid: false,
      score: password.length > 0 ? 1 : 0,
      label: password.length > 0 ? 'Too short' : 'Empty',
      message: 'Use at least 8 characters with both letters and numbers.',
    }
  }

  const hasLetter = /[A-Za-z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSymbolOrUpper = /[^A-Za-z0-9]/.test(password) || (/[A-Z]/.test(password) && /[a-z]/.test(password))

  if (!hasLetter || !hasNumber) {
    return {
      valid: false,
      score: 1,
      label: 'Weak',
      message: 'Include at least 1 letter and 1 number.',
    }
  }

  if (password.length >= 12 && hasSymbolOrUpper) {
    return {
      valid: true,
      score: 3,
      label: 'Strong',
      message: null,
    }
  }

  return {
    valid: true,
    score: 2,
    label: 'Good',
    message: null,
  }
}

export function isEmailNotConfirmedError(message: string): boolean {
  const lower = message.toLowerCase()
  return lower.includes('email not confirmed') || lower.includes('confirm your email')
}

export function mapSignInError(message: string): string {
  if (isEmailNotConfirmedError(message)) {
    return 'Please confirm your email address before signing in. You can resend the confirmation email below.'
  }
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Invalid email or password. If you created your account with Google, click "Continue with Google" below.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a minute and try again.'
  }
  return message
}

export function isGoogleOnlyAccount(user: {
  app_metadata?: { provider?: string; providers?: string[] }
  identities?: Array<{ provider?: string }>
} | null): boolean {
  if (!user) return false
  const providers = user.app_metadata?.providers
  if (Array.isArray(providers) && providers.length > 0) {
    return providers.includes('google') && !providers.includes('email')
  }
  if (Array.isArray(user.identities) && user.identities.length > 0) {
    const idProviders = user.identities.map((i) => i.provider).filter(Boolean)
    return idProviders.includes('google') && !idProviders.includes('email')
  }
  return user.app_metadata?.provider === 'google'
}
