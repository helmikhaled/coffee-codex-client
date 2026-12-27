/** Google refuses to sign people in inside the browsers of other apps, such as Instagram. */
export function isInAppBrowser(userAgent: string): boolean {
  return (
    /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly|BytedanceWebview|; wv\)/.test(
      userAgent,
    ) ||
    // On an iPhone, every real browser says "Safari". A page inside another app does not.
    (/iPhone|iPad/.test(userAgent) && !/Safari\//.test(userAgent))
  );
}
