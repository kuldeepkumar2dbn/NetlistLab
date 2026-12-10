(function () {
  try {
    var stored = localStorage.getItem('project-showcase-theme');
    var theme =
      stored === 'light' || stored === 'dark' || stored === 'cobalt' || stored === 'system'
        ? stored
        : 'system';
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme;
    var root = document.documentElement;
    root.classList.remove('dark', 'cobalt');
    if (resolved === 'cobalt') {
      root.classList.add('dark', 'cobalt');
      root.setAttribute('data-theme', 'cobalt');
    } else if (resolved === 'dark') {
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.setAttribute('data-theme', 'light');
    }
  } catch (e) {
    // Ignore storage access errors
  }
})();
