// @ts-check
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import globals from 'globals';

export default defineConfig(
  // vendor/：老框架/第三方直入檔案的法定放置區（Bootstrap、Foundation…），不進 lint/format/typecheck
  { ignores: ['dist/', '.astro/', 'node_modules/', 'public/vendor/', 'src/vendor/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    // .astro 元件內的 <script> 與 scripts/ 目錄跑在瀏覽器 / Node
    files: ['**/*.astro', 'src/**/*.ts'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    files: ['scripts/**/*.mjs', 'astro.config.mjs', '.claude/hooks/**/*.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
);
