import { isInAppBrowser } from './in-app-browser';

const iPhone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 9';

describe('isInAppBrowser', () => {
  it.each([
    [`${iPhone} Mobile/22B83 Instagram 360.0.0`, true],
    [`${iPhone} Mobile/22B83`, true],
    [
      `${android}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36`,
      true,
    ],
    [`${iPhone} Version/18.1 Mobile/15E148 Safari/604.1`, false],
    [`${iPhone} CriOS/131.0 Mobile/15E148 Safari/604.1`, false],
    [`${android}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36`, false],
  ])('should tell a browser from a page inside an app: %s', (userAgent, isInApp) => {
    expect(isInAppBrowser(userAgent)).toBe(isInApp);
  });
});
