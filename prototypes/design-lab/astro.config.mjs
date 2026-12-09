import { defineConfig } from 'astro/config';

// 纯视觉原型：无 Starlight、无内容集合，只验证门户视觉语言。
// 三个方案分别位于 /a/ /b/ /c/，可独立访问、可互相切换。
export default defineConfig({
  site: 'https://whaledown007.github.io',
  base: '/',
  trailingSlash: 'always',
});