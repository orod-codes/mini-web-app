export function downloadUrl(url: string, filename?: string, opts?: { wifiOnly?: boolean; autoSave?: boolean }) {
  // Prefer browser-native download navigation (more reliable than fetch+blob).
  // Works best when server sends Content-Disposition: attachment.
  if (opts?.wifiOnly) {
    const anyNav = navigator as any;
    const conn = anyNav.connection || anyNav.mozConnection || anyNav.webkitConnection;
    const type = conn?.type as string | undefined;
    // Best-effort: if we can detect non-wifi, block.
    if (type && type !== 'wifi') {
      alert('Downloads are set to Wi‑Fi only.');
      return;
    }
  }

  if (opts?.autoSave === false) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }

  const a = document.createElement('a');
  a.href = url;
  if (filename) a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

