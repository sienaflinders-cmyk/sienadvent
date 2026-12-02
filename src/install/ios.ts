// Show the "Add to Home Screen" guide only in iPhone/iPad Safari, and only
// when the app isn't already running from the home screen.
export function shouldShowIosGuide(): boolean {
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
    || window.matchMedia('(display-mode: standalone)').matches;
  let dismissed = false;
  try { dismissed = localStorage.getItem('sienadvent:iosGuideDismissed') === '1'; } catch { /* ignore */ }
  return iOS && !otherBrowser && !standalone && !dismissed;
}

export function dismissIosGuide(): void {
  try { localStorage.setItem('sienadvent:iosGuideDismissed', '1'); } catch { /* ignore */ }
}
