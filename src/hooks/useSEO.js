import { useEffect } from 'react'

const DEFAULT_TITLE = 'CollabSpace — The Real-Time Team Operating System'
const DEFAULT_DESCRIPTION =
  'A high-velocity, real-time team collaboration SaaS platform. Sprint Kanban, CRDT Collaborative Docs, Infinite Canvas Whiteboards, Real-Time Chat, and 100% PostgreSQL RLS Security.'
const BASE_URL = 'https://collabspace.dev'

/**
 * Updates document head metadata dynamically per route for Google Search Optimization.
 *
 * @param {object} options
 * @param {string} [options.title] - Page title
 * @param {string} [options.description] - Meta description
 * @param {string} [options.canonicalPath] - Path relative to domain root (e.g. '/privacy')
 * @param {boolean} [options.noIndex] - Whether to set noindex, nofollow for private/error routes
 */
export function useSEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  canonicalPath = '/',
  noIndex = false,
} = {}) {
  useEffect(() => {
    if (typeof document === 'undefined') return

    document.title = title

    const setMetaTag = (selector, attrName, attrValue, content) => {
      let element = document.querySelector(selector)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attrName, attrValue)
        document.head.appendChild(element)
      }
      element.setAttribute('content', content)
    }

    const canonicalUrl = `${BASE_URL}${canonicalPath === '/' ? '/' : canonicalPath}`

    setMetaTag('meta[name="description"]', 'name', 'description', description)
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    )
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title)
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description)
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title)
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description)

    let canonicalLink = document.querySelector('link[rel="canonical"]')
    if (!canonicalLink) {
      canonicalLink = document.createElement('link')
      canonicalLink.setAttribute('rel', 'canonical')
      document.head.appendChild(canonicalLink)
    }
    canonicalLink.setAttribute('href', canonicalUrl)
  }, [title, description, canonicalPath, noIndex])
}

export default useSEO
