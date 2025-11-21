interface AppConfig {
  apiBaseUrl: string;
}

let config: AppConfig | null = null;

export const loadConfig = async (): Promise<AppConfig> => {
  if (config) {
    return config;
  }

  try {
    const response = await fetch('/config.json');
    config = await response.json();
    return config!;
  } catch (error) {
    console.error('Failed to load config, using defaults:', error);
    // Fallback to environment variable or default
    config = {
      apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
    };
    return config;
  }
};

export const getConfig = (): AppConfig => {
  if (!config) {
    throw new Error('Config not loaded. Call loadConfig() first.');
  }
  return config;
};

export const getApiBaseUrl = (): string => {
  return config?.apiBaseUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
};
