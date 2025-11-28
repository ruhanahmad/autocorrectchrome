const targets = new WeakMap()
let disabledHosts = {}
let disabledGlobal = false
const host = location.hostname
const refreshDisabled = () => {
  try {
    chrome.storage.local.get(['disabledHosts', 'disabledGlobal'], (res) => {
      disabledHosts = (res && res.disabledHosts) || {}
      disabledGlobal = !!(res && res.disabledGlobal)
    })
  } catch (e) {}
}
refreshDisabled()
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      if (changes.disabledHosts) disabledHosts = changes.disabledHosts.newValue || {}
      if (changes.disabledGlobal) disabledGlobal = !!changes.disabledGlobal.newValue
    }
  })
} catch (e) {}
const debounce = (fn, wait) => {
  let t
  return (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), wait)
  }
}
const genId = () => Math.random().toString(36).slice(2)
const getText = (el) => {
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return el.value
  if (el.isContentEditable) return el.textContent || ''
  return ''
}
const setNativeValue = (el, value) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const desc = Object.getOwnPropertyDescriptor(proto, 'value')
  if (desc && desc.set) desc.set.call(el, value)
  else el.value = value
}
const setText = (el, text) => {
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
    const start = el.selectionStart
    setNativeValue(el, text)
    const pos = Math.min(text.length, start || 0)
    try { el.setSelectionRange(pos, pos) } catch (e) {}
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  if (el.isContentEditable) {
    const sel = window.getSelection()
    if (sel) {
      const range = document.createRange()
      try { range.selectNodeContents(el) } catch (e) {}
      try { sel.removeAllRanges() } catch (e) {}
      try { sel.addRange(range) } catch (e) {}
    }
    let replaced = false
    try {
      replaced = document.execCommand && document.execCommand('insertText', false, text)
    } catch (e) {}
    if (!replaced) {
      el.textContent = text
    }
    try { el.dispatchEvent(new InputEvent('input', { bubbles: true })) } catch (e) { el.dispatchEvent(new Event('input', { bubbles: true })) }
  }
}
const shouldProcess = (text) => {
  if (disabledGlobal) return false
  if (disabledHosts && disabledHosts[host]) return false
  if (!text) return false
  if (text.length < 4) return false
  return true
}
const process = debounce((el) => {
  const text = getText(el)
  if (!shouldProcess(text)) return
  const requestId = genId()
  targets.set(el, requestId)
  chrome.runtime.sendMessage({ type: 'correct', text, requestId }, (res) => {
    if (!res || !res.ok) return
    const currentId = targets.get(el)
    if (currentId !== res.requestId) return
    const latest = getText(el)
    if (!latest) return
    if (res.corrected && res.corrected !== latest) setText(el, res.corrected)
  })
}, 800)
const bind = (el) => {
  if (targets.has(el)) return
  targets.set(el, null)
  el.addEventListener('input', () => process(el))
  el.addEventListener('keyup', () => process(el))
  el.addEventListener('keydown', () => process(el))
  el.addEventListener('paste', () => process(el))
  el.addEventListener('compositionend', () => process(el))
}
const scan = () => {
  const inputs = Array.from(document.querySelectorAll('input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], textarea, [contenteditable], [role="textbox"]'))
  inputs.forEach(bind)
}
const mo = new MutationObserver(scan)
mo.observe(document.documentElement, { childList: true, subtree: true })
window.addEventListener('focusin', (e) => {
  const path = e.composedPath && e.composedPath()
  const el = (path && path[0]) || e.target
  if (!el || !el.matches) return
  if (el.matches('input, textarea, [contenteditable], [role="textbox"]')) bind(el)
})
scan()