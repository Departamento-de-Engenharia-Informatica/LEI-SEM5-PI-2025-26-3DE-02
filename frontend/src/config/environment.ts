interface AppConfig {
  apiBaseUrl: string;
  oemApiBaseUrl: string;
}

let config: AppConfig | null = null;

// Initialize with environment variable or fallback immediately
const initConfig = (): AppConfig => {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  return {
    apiBaseUrl,
    oemApiBaseUrl: import.meta.env.VITE_OEM_API_BASE_URL || apiBaseUrl
  };
};

// Set initial config
config = initConfig();

export const loadConfig = async (): Promise<AppConfig> => {
  try {
    const response = await fetch('/config.json');
    const loadedConfig = await response.json();
    config = loadedConfig;
    return config!;
  } catch (error) {
    console.warn('Failed to load config.json, using environment variables:', error);
    // Keep the initial config from env vars
    return config!;
  }
};

export const getConfig = (): AppConfig => {
  if (!config) {
    config = initConfig();
  }
  return config;
};

export const getApiBaseUrl = (): string => {
  if (!config) {
    config = initConfig();
  }
  return config.apiBaseUrl;
};

export const getOemApiBaseUrl = (): string => {
  if (!config) {
    config = initConfig();
  }
  return config.oemApiBaseUrl;
};
