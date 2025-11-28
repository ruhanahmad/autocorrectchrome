const getApiKey = () => new Promise((resolve, reject) => {
  try {
    chrome.storage.local.get(['openai_api_key'], (res) => {
      if (chrome.runtime.lastError) return reject(chrome.runtime.lastError)
      resolve(res && res.openai_api_key)
    })
  } catch (e) {
    reject(e)
  }
})

const correctText = async (text) => {
  const openai_api_key = await getApiKey()
  if (!openai_api_key) throw new Error('Missing API key')
  const body = {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: 'Return only the corrected text. Fix grammar and spelling while preserving meaning.' },
      { role: 'user', content: text }
    ],
    temperature: 0
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${openai_api_key}`
    },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error('OpenAI error')
  const data = await res.json()
  const msg = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
  if (!msg) throw new Error('Invalid response')
  return msg.trim()
}

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req && req.type === 'correct') {
    correctText(req.text)
      .then((out) => sendResponse({ ok: true, corrected: out, requestId: req.requestId }))
      .catch((e) => sendResponse({ ok: false, error: e.message, requestId: req.requestId }))
    return true
  }
})