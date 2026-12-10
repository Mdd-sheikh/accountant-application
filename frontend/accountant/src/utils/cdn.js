// Images served from Cloudinary. f_auto picks AVIF/WebP for the browser, q_auto picks a sensible quality,
// and w_ resizes on Cloudinary's side, so a phone never downloads the laptop-sized file.
const BASE = 'https://res.cloudinary.com/dnfjsqgjh/image/upload'

export const cdnUrl = (path, width) => `${BASE}/f_auto,q_auto${width ? `,w_${width}` : ''}/${path}`
export const cdnSrcSet = (path, widths) => widths.map((w) => `${cdnUrl(path, w)} ${w}w`).join(', ')

export const HERO_DESKTOP = 'v1796880265/site/hero-dashboard-desktop.png'
export const HERO_MOBILE = 'v1796880266/site/hero-dashboard-mobile.png'
export const HERO_DESKTOP_WIDTHS = [480, 800, 1200]
export const HERO_MOBILE_WIDTHS = [200, 320, 404]
export const HERO_DESKTOP_SIZES = '(max-width: 980px) 92vw, 600px'
export const HERO_MOBILE_SIZES = '(max-width: 640px) 30vw, 150px'
