/* eslint-disable react-refresh/only-export-components */
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { StaticAuthProvider } from './context/AuthContext'
import { AboutPage } from './pages/AboutPage'
import { LandingPage } from './pages/LandingPage'
import { OG_IMAGE_URL, buildCanonicalUrl, getSeoMetaForPath } from './lib/seo'

export { OG_IMAGE_URL, buildCanonicalUrl, getSeoMetaForPath }

export function renderPublicRoute(routePath: string): string {
  const location = `/dayloop${routePath === '/' ? '/' : routePath}`
  const page = routePath === '/about' ? <AboutPage /> : <LandingPage />

  return renderToString(
    <StaticAuthProvider>
      <StaticRouter location={location} basename="/dayloop">
        {page}
      </StaticRouter>
    </StaticAuthProvider>
  )
}
