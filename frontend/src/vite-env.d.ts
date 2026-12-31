/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional explicit API origin, e.g. "https://api.example.com". Defaults to same-origin. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
