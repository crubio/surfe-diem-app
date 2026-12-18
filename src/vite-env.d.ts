/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
  /** 'true' enables the Ask box in the home hero; anything else is a hard off. */
  readonly VITE_ASK_ENABLED?: string;
}
