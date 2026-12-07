(function () {
  try {
    var saved = localStorage.getItem('trelvo-theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  } catch (_e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
