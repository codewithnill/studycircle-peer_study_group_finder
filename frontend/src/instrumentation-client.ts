// next.js runs this file in the browser before the app starts. the file name is fixed by next.js.

// next.js calls this function each time a move to another page begins:
// a clicked link, "router.push", "router.replace", or the back button.
export function onRouterTransitionStart(url: string) {
  // "new URL" reads the address. the second part completes a short address like "/groups".
  const next = new URL(url, window.location.href);
  // only a move to another page starts the bar. a change of filters or tabs on the same page does not.
  if (next.pathname === window.location.pathname) return;
  // sends a message inside the browser. the progress bar listens for it.
  window.dispatchEvent(new Event("page-load-start"));
}
