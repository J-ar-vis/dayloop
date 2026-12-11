import { describe, expect, it, vi } from 'vitest'
import {
  buildCleanedUrl,
  getAppBaseUrl,
  getAuthRedirectUrl,
  isEmailNotConfirmedError,
  isGoogleOnlyAccount,
  mapSignInError,
  parseAuthRedirectParams,
  validatePasswordStrength,
} from '../auth'

describe('Phase 2 auth helpers', () => {
  it('builds deployed redirect URLs with the /dayloop/ base path', () => {
    expect(getAppBaseUrl('https://j-ar-vis.github.io', '/dayloop/')).toBe(
      'https://j-ar-vis.github.io/dayloop/'
    )
    expect(getAppBaseUrl('http://localhost:5173', '/')).toBe('http://localhost:5173/')
    expect(getAuthRedirectUrl('/reset-password', 'https://j-ar-vis.github.io', '/dayloop/')).toBe(
      'https://j-ar-vis.github.io/dayloop/#/reset-password'
    )
  })

  it('parses PKCE codes, hash recovery tokens, and OAuth errors cleanly', () => {
    const pkce = parseAuthRedirectParams(
      'https://j-ar-vis.github.io/dayloop/?code=abc123#/today'
    )
    expect(pkce).toEqual({
      code: 'abc123',
      codeSource: 'search',
      errorDescription: null,
      isRecovery: false,
      hasAuthParams: true,
    })

    const hashRecovery = parseAuthRedirectParams(
      'https://j-ar-vis.github.io/dayloop/#/reset-password?code=rec999&type=recovery'
    )
    expect(hashRecovery).toEqual({
      code: 'rec999',
      codeSource: 'hash',
      errorDescription: null,
      isRecovery: true,
      hasAuthParams: true,
    })

    const implicitRecovery = parseAuthRedirectParams(
      'https://j-ar-vis.github.io/dayloop/#access_token=tok&refresh_token=ref&type=recovery'
    )
    expect(implicitRecovery.isRecovery).toBe(true)
    expect(implicitRecovery.hasAuthParams).toBe(true)

    const oauthErr = parseAuthRedirectParams(
      'https://j-ar-vis.github.io/dayloop/?error=access_denied&error_description=User+cancelled'
    )
    expect(oauthErr.errorDescription).toBe('User cancelled')
  })

  it('cleans auth params from URL while preserving HashRouter route', () => {
    expect(
      buildCleanedUrl('https://j-ar-vis.github.io/dayloop/?code=abc123#/today')
    ).toBe('/dayloop/#/today')

    expect(
      buildCleanedUrl(
        'https://j-ar-vis.github.io/dayloop/#/reset-password?code=xyz&type=recovery'
      )
    ).toBe('/dayloop/#/reset-password')

    expect(
      buildCleanedUrl('https://j-ar-vis.github.io/dayloop/#access_token=tok&type=recovery')
    ).toBe('/dayloop/')
  })

  it('validates client-side password strength rules', () => {
    expect(validatePasswordStrength('abc').valid).toBe(false)
    expect(validatePasswordStrength('abcdefgh').valid).toBe(false)
    expect(validatePasswordStrength('12345678').valid).toBe(false)
    expect(validatePasswordStrength('habit123').valid).toBe(true)
    expect(validatePasswordStrength('StrongPass123!').score).toBe(3)
  })

  it('maps auth errors neutrally and detects Google-only accounts', () => {
    expect(isEmailNotConfirmedError('Email not confirmed')).toBe(true)
    expect(mapSignInError('Invalid login credentials')).toContain('Continue with Google')

    expect(
      isGoogleOnlyAccount({
        app_metadata: { provider: 'google', providers: ['google'] },
      })
    ).toBe(true)

    expect(
      isGoogleOnlyAccount({
        app_metadata: { provider: 'google', providers: ['google', 'email'] },
      })
    ).toBe(false)
  })

  it('simulates mocked PKCE Google sign-in and password reset flow', async () => {
    const mockAuth = {
      signInWithOAuth: vi.fn().mockResolvedValue({ data: { url: 'https://accounts.google.com' }, error: null }),
      exchangeCodeForSession: vi.fn().mockResolvedValue({
        data: { session: { user: { id: 'u1', email: 'user@example.com' } } },
        error: null,
      }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
      updateUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
    }

    const redirectTo = getAuthRedirectUrl(undefined, 'https://j-ar-vis.github.io', '/dayloop/')
    await mockAuth.signInWithOAuth({ provider: 'google', options: { redirectTo } })
    expect(mockAuth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'https://j-ar-vis.github.io/dayloop/' },
    })

    const callbackParams = parseAuthRedirectParams(
      'https://j-ar-vis.github.io/dayloop/?code=pkce_code_1'
    )
    expect(callbackParams.code).toBe('pkce_code_1')
    const exchanged = await mockAuth.exchangeCodeForSession(callbackParams.code!)
    expect(exchanged.data.session?.user.id).toBe('u1')

    await mockAuth.resetPasswordForEmail('user@example.com', {
      redirectTo: getAuthRedirectUrl('/reset-password', 'https://j-ar-vis.github.io', '/dayloop/'),
    })
    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith('user@example.com', {
      redirectTo: 'https://j-ar-vis.github.io/dayloop/#/reset-password',
    })

    await mockAuth.updateUser({ password: 'NewPassword99' })
    expect(mockAuth.updateUser).toHaveBeenCalledWith({ password: 'NewPassword99' })
  })
})
