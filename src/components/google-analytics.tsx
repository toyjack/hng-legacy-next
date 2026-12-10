/**
 * Google's own tag snippets, rendered into the server HTML <head> (not
 * injected after hydration) so Google's tag check can see them.
 * - `G-…`  (GA4 measurement ID): gtag.js
 * - `GTM-…` (Tag Manager container): gtm.js; GA4 is configured inside the container
 * Client-side navigations are counted by GA4 enhanced measurement (history changes).
 */
export function GoogleAnalytics({ gaId }: { gaId: string }) {
  const id = JSON.stringify(gaId);
  if (gaId.startsWith("GTM-")) {
    const gtm = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${id});`;
    return <script dangerouslySetInnerHTML={{ __html: gtm }} />;
  }
  const init = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${id});`;
  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />
      <script dangerouslySetInnerHTML={{ __html: init }} />
    </>
  );
}

/** GTM's <noscript> fallback, first thing in <body>; nothing for GA4 IDs. */
export function GoogleTagManagerNoScript({ gaId }: { gaId: string }) {
  if (!gaId.startsWith("GTM-")) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gaId)}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}
