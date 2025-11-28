const hostEl = document.getElementById('host')
const btn = document.getElementById('toggle')
const statusEl = document.getElementById('status')
const globalEl = document.getElementById('global')
const getActive = () => new Promise((resolve) => {
  try {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => resolve(tabs && tabs[0]))
  } catch (e) {
    resolve(null)
  }
})
const getDisabled = () => new Promise((resolve) => {
  chrome.storage.local.get(['disabledHosts', 'disabledGlobal'], (res) => resolve(res || {}))
})
const setDisabled = (map, disabledGlobal) => new Promise((resolve) => {
  chrome.storage.local.set({ disabledHosts: map, disabledGlobal }, () => resolve())
})
const init = async () => {
  const tab = await getActive()
  if (!tab || !tab.url || !/^https?:/.test(tab.url)) {
    hostEl.textContent = 'Open a website tab'
    btn.disabled = true
    btn.textContent = 'Unavailable here'
    const st = await getDisabled()
    globalEl.checked = !!st.disabledGlobal
    globalEl.onchange = async () => {
      const map = st.disabledHosts || {}
      await setDisabled(map, globalEl.checked)
      statusEl.textContent = globalEl.checked ? 'Disabled globally' : 'Enabled globally'
    }
    return
  }
  const u = new URL(tab.url)
  const host = u.hostname
  hostEl.textContent = host
  const st = await getDisabled()
  const map = st.disabledHosts || {}
  const disabledGlobal = !!st.disabledGlobal
  globalEl.checked = disabledGlobal
  globalEl.onchange = async () => {
    await setDisabled(map, globalEl.checked)
    statusEl.textContent = globalEl.checked ? 'Disabled globally' : 'Enabled globally'
  }
  const disabled = !!map[host]
  btn.textContent = disabled ? 'Enable on this site' : 'Disable on this site'
  btn.onclick = async () => {
    const next = !disabled
    map[host] = next ? true : undefined
    Object.keys(map).forEach((k) => { if (!map[k]) delete map[k] })
    await setDisabled(map, globalEl.checked)
    statusEl.textContent = next ? 'Disabled for this site' : 'Enabled for this site'
    btn.textContent = next ? 'Enable on this site' : 'Disable on this site'
  }
}
init()