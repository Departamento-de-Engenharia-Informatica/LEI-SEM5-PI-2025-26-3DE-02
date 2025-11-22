/// <reference types="vite/client" />

// Augment the ImportMetaEnv expected in Vite projects so TypeScript
// knows about VITE_... environment variables used in the code.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  // add other VITE_ variables here if needed
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Added declarations for static asset imports used for texture maps
declare module '*.jpg'
declare module '*.png'
