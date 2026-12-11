/**
 * Inlined on /works/ before the client bundle: it records interactions made while React is
 * still hydrating, so they can be replayed once the handlers are attached.
 *
 * Without this, a controlled input is reset to its server value during hydration and the
 * reader's first keystrokes (or a province/sort choice) silently disappear. The buffer keeps
 * element references, so the replay in WorksBrowser is exact and needs no CSS selectors.
 */
export const WORKS_PREHYDRATION_SCRIPT = `(function () {
  if (window.__persianaWorksHydrated) return;
  var pending = (window.__persianaWorksPending = []);
  function inBrowser(e) {
    return e.target && e.target.closest ? e.target.closest('[data-works-browser]') : null;
  }
  function record(type) {
    return function (e) {
      if (window.__persianaWorksHydrated || !inBrowser(e)) return;
      // React never saw this click (it is still hydrating); keep it single by stopping
      // propagation and replaying it after mount.
      if (type === 'click') e.stopPropagation();
      pending.push({ el: e.target, type: type, value: e.target.value });
    };
  }
  document.addEventListener('click', record('click'), true);
  document.addEventListener('input', record('input'), true);
  document.addEventListener('change', record('change'), true);
})();`;
