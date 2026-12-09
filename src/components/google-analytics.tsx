/**
 * The standard GA4 gtag.js snippet, rendered into the server HTML (not
 * injected after hydration) so Google's tag check can see it. Client-side
 * navigations are counted by GA4 enhanced measurement (history changes).
 */
export function GoogleAnalytics({ gaId }: { gaId: string }) {
  const init = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`;
  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />
      <script dangerouslySetInnerHTML={{ __html: init }} />
    </>
  );
}
