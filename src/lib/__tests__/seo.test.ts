import { describe, expect, it } from 'vitest'
import { OG_IMAGE_URL, buildCanonicalUrl, getSeoMetaForPath } from '../seo'

function encodeSpa404(urlStr: string, pathSegmentsToKeep = 1): string {
  const l = new URL(urlStr)
  const baseSegments = l.pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/')
  const restPath = l.pathname
    .slice(1)
    .split('/')
    .slice(pathSegmentsToKeep)
    .join('/')
    .replace(/&/g, '~and~')
  const query = l.search ? `&${l.search.slice(1).replace(/&/g, '~and~')}` : ''
  return `${l.protocol}//${l.host}${baseSegments}/?/${restPath}${query}${l.hash}`
}

function restoreSpaUrl(redirectedUrlStr: string): string {
  const l = new URL(redirectedUrlStr)
  if (l.search[1] === '/') {
    const decoded = l.search
      .slice(1)
      .split('&')
      .map((s) => s.replace(/~and~/g, '&'))
    return (
      l.pathname.slice(0, -1) +
      decoded[0] +
      (decoded[1] ? `?${decoded.slice(1).join('&')}` : '') +
      l.hash
    )
  }
  return l.pathname + l.search + l.hash
}

describe('Phase 4 routing & SEO helpers', () => {
  it('provides distinct per-page SEO metadata and canonical URLs', () => {
    const home = getSeoMetaForPath('/')
    const about = getSeoMetaForPath('/about')
    const downloads = getSeoMetaForPath('/downloads')
    const reset = getSeoMetaForPath('/reset-password')

    expect(home.title).toContain('DayLoop')
    expect(about.title).toContain('About DayLoop')
    expect(about.noindex).toBeUndefined()
    expect(downloads.title).toContain('Downloads')
    expect(reset.noindex).toBe(true)

    expect(buildCanonicalUrl('/')).toBe('https://j-ar-vis.github.io/dayloop/')
    expect(buildCanonicalUrl('/about')).toBe('https://j-ar-vis.github.io/dayloop/about')
    expect(OG_IMAGE_URL).toBe('https://j-ar-vis.github.io/dayloop/og-image.png')
  })

  it('preserves BrowserRouter deep links and PKCE query params across 404.html fallback', () => {
    const original = 'https://j-ar-vis.github.io/dayloop/auth/callback?code=pkce_123&type=recovery'
    const encoded = encodeSpa404(original)
    expect(encoded).toBe(
      'https://j-ar-vis.github.io/dayloop/?/auth/callback&code=pkce_123~and~type=recovery'
    )
    expect(restoreSpaUrl(encoded)).toBe('/dayloop/auth/callback?code=pkce_123&type=recovery')

    const aboutUrl = 'https://j-ar-vis.github.io/dayloop/about'
    expect(restoreSpaUrl(encodeSpa404(aboutUrl))).toBe('/dayloop/about')
  })
})
