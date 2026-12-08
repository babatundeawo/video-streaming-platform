// Applies the saved or system theme before the first paint, so there is no flash.
;(function () {
  var saved
  try {
    saved = JSON.parse(localStorage.getItem('afterglow:theme'))
  } catch (e) {
    saved = null
  }
  var theme = saved || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  document.documentElement.dataset.theme = theme
  var meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'light' ? '#faf8fc' : '#0e0b14'
})()
