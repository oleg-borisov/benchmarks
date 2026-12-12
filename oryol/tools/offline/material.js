import { asURL } from './files.js'
const name = new URLSearchParams(location.search).get('file')
if (name && Object.hasOwn(globalThis.oryolFiles, name)) {
  const url = asURL(name)
  const a = document.querySelector('#save')
  a.href = url
  a.download = name.split('/').pop()
  a.textContent = 'Скачать ' + a.download
  document.querySelector('img').src = url
}
