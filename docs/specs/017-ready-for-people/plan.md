# Ready for People Plan

- `styles.scss` holds the few shared shapes (`btn-primary`, `btn-outline`, `field`, `chip`, `answer`, `choice`, `score`), so
  the pages only arrange them. Angular Material is gone, because nothing used it any more.
- `tintPage` gives a page the colour of a drink and takes it away when the page closes.
- `AuthFacade` loads `@auth0/auth0-spa-js` when the address or a cookie says that someone is signing in or is signed in, or
  when they tap sign in. A small interceptor adds the token to the protected addresses.
- `I18nService` loads the Malay texts before the first Malay page opens. The manifesto and the privacy notice keep their texts
  next to their own pages, so nobody else downloads them.
- `app-report-link` opens its form in place. It sends a person who is not signed in to sign in first.
- `contactEmail` in the environment files is the address on the privacy page. While it is empty, the page leaves that line out.
