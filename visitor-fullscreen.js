/* Rolê da Virada — visitor-only, optional browser fullscreen. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  // Do not change the organizer or OBS workflows.
  if (params.has('organizador') || params.get('admin') === '1' || params.get('obs') === '1') return;

  function fullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const request = typeof root.requestFullscreen === 'function' && document.fullscreenEnabled !== false
      ? root.requestFullscreen : root.webkitRequestFullscreen || root.webkitRequestFullScreen;
    if (typeof request !== 'function') return;
    try {
      const result = request.call(root);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (_) { /* Unsupported/in-app browsers stay usable as normal. */ }
  }

  document.addEventListener('submit', (event) => {
    if (!event.isTrusted || event.target.id !== 'join-form') return;
    const button = document.getElementById('join-button');
    if (!button || button.disabled || !event.target.checkValidity()) return;
    const handle = document.getElementById('entry-handle');
    if (handle && !handle.hidden && handle.required && !/^@?[a-z0-9_.]{1,30}$/i.test(handle.value.trim())) return;
    // Request synchronously within the user's activation; do not delay or intercept entry.
    fullscreen();
  }, true);

  document.addEventListener('click', (event) => {
    if (!event.isTrusted) return;
    const button = event.target.closest && event.target.closest('#resume-ride');
    if (button && !button.hidden && !button.disabled) fullscreen();
  }, true);
})();
