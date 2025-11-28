const keyEl = document.getElementById('key')
const statusEl = document.getElementById('status')
const saveEl = document.getElementById('save')
chrome.storage.local.get(['openai_api_key']).then(({ openai_api_key }) => {
  if (openai_api_key) keyEl.value = openai_api_key
})
saveEl.addEventListener('click', async () => {
  const v = keyEl.value.trim()
  await chrome.storage.local.set({ openai_api_key: v })
  statusEl.textContent = 'Saved'
  setTimeout(() => statusEl.textContent = '', 1200)
})