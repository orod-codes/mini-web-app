export async function shareLink(opts: { title?: string; text?: string; url: string }) {
  const { title, text, url } = opts;
  const nav = navigator as any;

  try {
    if (nav.share) {
      await nav.share({ title, text, url });
      return { ok: true as const, method: 'native' as const };
    }
  } catch {
    // user cancelled or share failed; fall back below
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return { ok: true as const, method: 'clipboard' as const };
    }
  } catch {
    // ignore
  }

  // last resort
  window.prompt('Copy this link:', url);
  return { ok: true as const, method: 'prompt' as const };
}

