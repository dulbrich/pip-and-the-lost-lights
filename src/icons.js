const icons = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  exit: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  play: '<path fill="currentColor" stroke="none" d="M5 4.9C5 3 6.7 2 8.4 3l12.1 7.1c1.5.9 1.5 2.9 0 3.8L8.4 21C6.7 22 5 21 5 19.1Z"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  map: '<path d="m2 5 7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15"/>',
  vr: '<path d="M6 6h12q3 0 3.5 4l.5 4q0 4-3.5 4h-2q-1.5 0-2.5-2-2-3-4 0-1 2-2.5 2h-2Q2 18 2 14l.5-4Q3 6 6 6Z"/><path d="M6 10h2m8 0h2"/>',
  ar: '<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  up: '<path stroke-width="2.6" d="m5 11 7-7 7 7m-7-7v16"/>',
  bell: '<path d="M4 17h16q-2-3-2-8a6 6 0 0 0-12 0q0 5-2 8zm6 3q2 2 4 0M12 2V1"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 0Q10 10 1 12q9 2 11 12 2-10 11-12Q14 10 12 0"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  tick: '<path d="m4 13 5 5L20 6"/>',
  home: '<path d="M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9"/>',
  restart: '<path d="M4 5v6h6m-6 0a8 8 0 1 1 1.4 6"/>',
}
export function icon(id) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">' +
    icons[id] +
    '</svg>'
  )
}
export function decorate() {
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
  document.querySelectorAll('.sprig').forEach(
    (el) =>
      (el.innerHTML = `<svg viewBox="0 0 100 95" fill="currentColor">
    <path d="M94 83Q58 74 24 33Q44 70 94 83"/><path d="M41 55Q24 53 19 27Q37 34 41 55M61 70Q43 66 45 39Q60 50 61 70M48 66Q30 67 9 55Q33 51 48 66M67 76Q45 72 27 80Q47 86 67 76M77 76Q62 65 67 52Q79 61 77 76"/>
    <path d="M57 4Q56 23 43 25Q56 27 57 45Q59 27 72 25Q59 23 57 4M83 28Q82 36 76 37Q82 38 83 46Q84 38 90 37Q84 36 83 28"/>
    <circle cx="12" cy="42" r="2.6"/><circle cx="33" cy="16" r="3.2"/></svg>`),
  )
  const motes = document.querySelector('#motes')
  for (let i = 0; i < 34; i++) {
    const el = document.createElement('i')
    el.style.cssText =
      'left:' +
      Math.random() * 100 +
      '%;top:' +
      Math.random() * 100 +
      '%;animation-delay:-' +
      Math.random() * 14 +
      's;animation-duration:' +
      (7 + Math.random() * 9) +
      's'
    motes.append(el)
  }
}
