import { AppEnvironment } from './environment.model';

const apiBaseUrl = 'http://localhost:5078';
const appOrigin = typeof window === 'undefined' ? 'http://localhost:4201' : window.location.origin;

export const environment: AppEnvironment = {
  production: false,
  appVersion: 'local',
  apiBaseUrl,
  contactEmail: 'privacy@coffeecodex.my',
  auth: {
    domain: 'hlmkhld.us.auth0.com',
    clientId: 'Wy2YuCeyjf5mlLFo70bQMfHzrOkaoELx',
    audience: 'https://api.coffeecodex.my',
    hasEmailCode: true,
    redirectUri: appOrigin,
    logoutReturnUri: appOrigin,
    protectedApiRoutes: [
      { uri: `${apiBaseUrl}/recipes`, httpMethod: 'POST' },
      { uri: `${apiBaseUrl}/recipes/*`, httpMethod: 'PUT' },
      { uri: `${apiBaseUrl}/recipes/*`, httpMethod: 'DELETE' },
      { uri: `${apiBaseUrl}/recipes/*/images`, httpMethod: 'POST' },
      { uri: `${apiBaseUrl}/me` },
      { uri: `${apiBaseUrl}/me/*` },
      { uri: `${apiBaseUrl}/admin/*` },
      { uri: `${apiBaseUrl}/mod/*` },
    ],
  },
};
