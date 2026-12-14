/**
 * Inlined on /works/ before the client bundle: it records interactions with the listing controls
 * made before the interactive island loads, so they can be replayed once it does.
 *
 * Only the controls the island owns are captured — facet chips (`data-facet`), the selects
 * (`data-select`) and the search box (`#works-q`). Everything else in the catalogue (the card
 * links and the already-hydrated favourite buttons) must reach its own handler untouched; a
 * blanket `[data-works-browser]` capture used to swallow card/heart clicks and is deliberately
 * avoided here. The buffer keeps element references, so the replay in lib/works-boot.ts is exact.
 */
export const WORKS_PREHYDRATION_SCRIPT = `(function () {
  if (window.__persianaWorksHydrated) return;
  var pending = (window.__persianaWorksPending = []);
  var CONTROLS = '[data-facet],[data-select],#works-q';
  function control(e) {
    return e.target && e.target.closest ? e.target.closest(CONTROLS) : null;
  }
  function record(type) {
    return function (e) {
      if (window.__persianaWorksHydrated || !control(e)) return;
      // The island has not attached its handlers yet; keep this interaction single by stopping
      // the bubble and replaying it from the buffer once the module has loaded.
      if (type === 'click') e.stopPropagation();
      pending.push({ el: e.target, type: type, value: e.target.value });
    };
  }
  document.addEventListener('click', record('click'), true);
  document.addEventListener('input', record('input'), true);
  document.addEventListener('change', record('change'), true);
})();`;
