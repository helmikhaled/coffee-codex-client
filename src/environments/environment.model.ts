export type AuthHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ProtectedApiRouteConfig {
  uri: string;
  httpMethod?: AuthHttpMethod;
}

export interface AuthEnvironmentConfig {
  domain: string;
  clientId: string;
  audience: string;
  /** Whether Auth0 is set up to send codes by email. Without it, signing in works as before. */
  hasEmailCode: boolean;
  redirectUri: string;
  logoutReturnUri: string;
  protectedApiRoutes: ProtectedApiRouteConfig[];
}

export interface AppEnvironment {
  production: boolean;
  /** Set by the deploy pipeline; see .github/workflows. */
  appVersion: string;
  apiBaseUrl: string;
  /** Where people can ask about their data. The privacy page leaves it out while it is empty. */
  contactEmail: string;
  auth: AuthEnvironmentConfig;
}
