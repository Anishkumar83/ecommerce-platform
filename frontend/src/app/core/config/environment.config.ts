export interface EnvironmentConfig {
  production: boolean;
  enableMockLogin: boolean;
  apiBaseUrl: string;
}

export const environment: EnvironmentConfig = {
  production: false,
  enableMockLogin: true, // Only for development/testing
  apiBaseUrl: ''
};
