// Keep the session marker in this tab. Only a random change notification is shared.
const key = 'notes.session.change'
const pending = new Set()
let sessionId = ''
let resetting = false
let channel
try {
  channel = new window.BroadcastChannel(key)
  channel.onmessage = () => resetTab()
} catch {
  // Storage events and the server-side check also work without BroadcastChannel.
}

function readSignal() {
  try { return window.localStorage.getItem(key) } catch { return null }
}

let signal = readSignal()

function notifyTabs() {
  const change = window.crypto.getRandomValues(new Uint32Array(4)).join('-')
  try {
    window.localStorage.setItem(key, change)
    signal = change
  } catch {
    // Storage may be disabled.
  }
  channel?.postMessage(change)
}

function cancelRequests() {
  for (const request of [...pending]) request.abort()
}

function resetTab() {
  if (resetting) return
  resetting = true
  sessionId = ''
  // Discard dialogs, cached previews and pending transfers before adopting another cookie.
  document.documentElement.style.display = 'none'
  cancelRequests()
  window.location.reload()
}

window.addEventListener('storage', event => {
  if (event.key === key && event.newValue !== signal) resetTab()
})
window.addEventListener('pageshow', event => {
  if (event.persisted || signal !== readSignal()) resetTab()
})

export function bindSession(marker, signedIn = false) {
  if (resetting || typeof marker !== 'string' || !/^[a-f0-9]{64}$/.test(marker)) return false
  if (signedIn) {
    cancelRequests()
    notifyTabs()
  }
  sessionId = marker
  return true
}

export function endSession() {
  if (resetting) return
  notifyTabs()
  resetTab()
}

export function guardRequest(xhr, path) {
  if (resetting || signal !== readSignal()) {
    resetTab()
    return false
  }
  const bootstrap = /\/api\/user\/(csrf|login|register|auto-login)\/$/.test(path)
  if (!bootstrap) {
    if (!sessionId) return false
    xhr.setRequestHeader('X-Notes-Session', sessionId)
    xhr.fail(response => {
      if (response.status === 401) resetTab()
    })
  }
  pending.add(xhr)
  xhr.always(() => pending.delete(xhr))
  return true
}
