/** Load the explorer from the shared site entry, only after its DOM is available. */
export function bootstrapNetworkExplorer() {
  let loading = false;
  const activate = async () => {
    const root = document.querySelector<HTMLElement>('[data-network-explorer]');
    if (!root || loading || root.dataset.ready === 'true' || root.dataset.startup === 'failed') return;
    // Chrome may execute modules while a link-hover prerender is still hidden.
    if ((document as Document & { prerendering?: boolean }).prerendering) return;
    loading = true;
    root.dataset.startup = 'loading';
    const notice = root.querySelector<HTMLElement>('[data-explorer-boot]')!;
    notice.hidden = false;
    try {
      const { initNetworkExplorer } = await import('./network-explorer');
      initNetworkExplorer();
      if (root.dataset.ready !== 'true') throw new Error('Explorer did not finish initialization');
      root.dataset.startup = 'ready';
      notice.hidden = true;
    } catch (error) {
      root.dataset.startup = 'failed';
      notice.querySelector('[data-explorer-boot-message]')!.textContent = 'The interactive controls could not load. Reload the explorer, or read the conversation transcripts below.';
      const retry = new URL(location.href);
      retry.searchParams.set('reload', String(Date.now()));
      notice.querySelector<HTMLAnchorElement>('[data-explorer-reload]')!.href = retry.href;
      console.warn('Network explorer could not start:', error);
    } finally {
      loading = false;
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => void activate(), { once: true });
  else void activate();
  document.addEventListener('prerenderingchange', () => void activate());
  window.addEventListener('pageshow', () => void activate());
}
