/**
 * Keep touch and mouse gestures inside the game from opening native browser
 * menus or selecting page content. Individual game controls still receive
 * their normal pointer events; only the browser's default gestures are blocked.
 */
export function suppressBrowserMenus() {
  const block = (event) => event.preventDefault();
  for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
    window.addEventListener(type, block, { capture: true, passive: false });
  }
  // Older iOS Safari exposes long-press callouts through these non-standard
  // events even when CSS touch-callout is set.
  for (const type of ['gesturestart', 'gesturechange']) {
    document.addEventListener(type, block, { capture: true, passive: false });
  }
}
