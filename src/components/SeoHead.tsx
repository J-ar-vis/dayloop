import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { OG_IMAGE_URL, buildCanonicalUrl, getSeoMetaForPath } from '../lib/seo'

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v)
    }
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function SeoHead({ routePath }: { routePath?: string }) {
  const location = useLocation()
  const targetPath = routePath ?? location.pathname

  useEffect(() => {
    const meta = getSeoMetaForPath(targetPath)
    const canonical = buildCanonicalUrl(meta.path)

    document.title = meta.title
    upsertMeta('meta[name="description"]', { name: 'description' }, meta.description)
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, meta.title)
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, meta.description)
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonical)
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, OG_IMAGE_URL)
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, meta.title)
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, meta.description)
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, OG_IMAGE_URL)
    upsertMeta(
      'meta[name="robots"]',
      { name: 'robots' },
      meta.noindex ? 'noindex,nofollow' : 'index,follow'
    )
    upsertLink('canonical', canonical)
  }, [targetPath])

  return null
}
