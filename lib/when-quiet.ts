/** Runs once the page has loaded and the browser has nothing better to do. Returns a cancel. */
export function whenQuiet(run: () => void): () => void {
  let idle = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const queue = () => {
    if ("requestIdleCallback" in window) idle = window.requestIdleCallback(() => run(), { timeout: 4000 });
    else timer = setTimeout(run, 1000);
  };
  if (document.readyState === "complete") queue();
  else window.addEventListener("load", queue, { once: true });
  return () => {
    window.removeEventListener("load", queue);
    if (idle) window.cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}
