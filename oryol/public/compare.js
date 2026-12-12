const wipe = document.querySelector('#wipe'),
  picture = document.querySelector('figure')
function reveal(percent) {
  wipe.value = percent
  picture.style.setProperty('--split', percent + '%')
}
wipe.oninput = () => reveal(wipe.value)
document.querySelector('#photo').onclick = () => reveal(100)
document.querySelector('#mesh').onclick = () => reveal(0)
picture.onpointerdown = (e) => {
  picture.setPointerCapture(e.pointerId)
  setPosition(e)
}
function setPosition(e) {
  if (!picture.hasPointerCapture(e.pointerId)) return
  const b = picture.getBoundingClientRect()
  reveal(Math.max(0, Math.min(100, ((e.clientX - b.left) * 100) / b.width)))
}
picture.onpointermove = setPosition
picture.ondragstart = () => false
picture.style.touchAction = 'pan-y'
