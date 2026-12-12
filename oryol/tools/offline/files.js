// The portable build resolves only the closed list emitted by build.mjs.
// No directory picker, browser flags, service worker or loopback server.
const root = new URL('./', document.baseURI).href
const urls = new Map()
function read(url) {
  const full = new URL(url, root).href
  const path = full.startsWith(root) ? full.slice(root.length) : ''
  if (!Object.hasOwn(globalThis.oryolFiles, path)) throw Error('Нет локального ресурса: ' + path)
  const [type, content] = globalThis.oryolFiles[path]
  let bytes
  if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(content)
  else {
    const raw = atob(content)
    bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; ++i) bytes[i] = raw.charCodeAt(i)
  }
  return new Blob([bytes], { type })
}

export function asURL(url) {
  if (url.startsWith('blob:') || url.startsWith('data:')) return url
  if (!urls.has(url)) urls.set(url, URL.createObjectURL(read(url)))
  return urls.get(url)
}

// esbuild injects this binding only for unqualified fetch() calls in the
// portable bundle. No change to window.fetch or the online application.
export async function fetch(url) {
  return new Response(read(url))
}
