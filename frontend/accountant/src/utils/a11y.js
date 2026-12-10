// Small accessibility helpers that apply to the whole site.

// Font Awesome icons are decoration: the words next to them carry the meaning. Hide the ones that have no
// text and no label from screen readers, so they are not read out as strange characters. Icon-only buttons
// keep their aria-label, which is on the button and not on the icon.
const hideIcons = (root = document) => {
  root.querySelectorAll('i[class*="fa-"]:not([aria-hidden]):not([aria-label]):not([role])').forEach((i) => {
    if (!i.textContent.trim()) i.setAttribute('aria-hidden', 'true')
  })
}

export const startA11y = () => {
  hideIcons()
  let queued = false
  new MutationObserver(() => {
    if (queued) return
    queued = true
    requestAnimationFrame(() => { queued = false; hideIcons() })
  }).observe(document.body, { childList: true, subtree: true })
}

// "Skip to main content": move keyboard focus straight to the page's <main>
export const skipToMain = (e) => {
  e.preventDefault()
  const main = document.querySelector('main')
  if (!main) return
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1')
  main.focus()
  main.scrollIntoView()
}
