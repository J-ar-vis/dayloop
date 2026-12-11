import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const rootDir = process.cwd()
const distDir = resolve(rootDir, 'dist')
const ssrDir = resolve(rootDir, '.prerender')

const PUBLIC_ROUTES = ['/', '/about', '/downloads']

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function applyRouteMeta(template, meta, canonicalUrl, ogImageUrl) {
  const title = escapeAttr(meta.title)
  const desc = escapeAttr(meta.description)
  const canonical = escapeAttr(canonicalUrl)
  const ogImg = escapeAttr(ogImageUrl)

  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${desc}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${title}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${desc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${ogImg}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${title}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${desc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${ogImg}" />`
    )
}

async function run() {
  const templatePath = resolve(distDir, 'index.html')
  const template = readFileSync(templatePath, 'utf8')
  const ssrEntryUrl = pathToFileURL(resolve(ssrDir, 'entry-prerender.js')).href
  const { renderPublicRoute, getSeoMetaForPath, buildCanonicalUrl, OG_IMAGE_URL } =
    await import(ssrEntryUrl)

  for (const route of PUBLIC_ROUTES) {
    const appHtml = renderPublicRoute(route)
    const meta = getSeoMetaForPath(route)
    const canonical = buildCanonicalUrl(route)
    let html = applyRouteMeta(template, meta, canonical, OG_IMAGE_URL)
    html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)

    const outPath =
      route === '/'
        ? templatePath
        : resolve(distDir, route.replace(/^\/+/, ''), 'index.html')
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, html, 'utf8')
    console.log(`Pre-rendered ${route} -> ${outPath.replace(rootDir + '/', '')}`)
  }

  rmSync(ssrDir, { recursive: true, force: true })
}

run().catch((err) => {
  rmSync(ssrDir, { recursive: true, force: true })
  console.error(err)
  process.exit(1)
})
