// Tauri doesn't have a Node.js server to do proper SSR
// so we use adapter-static with a fallback to index.html to put the site in SPA mode
// See: https://svelte.dev/docs/kit/single-page-apps
// See: https://v2.tauri.app/start/frontend/sveltekit/ for more info
import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      fallback: "index.html",
    }),
    alias: {
			// 这个别名将 `$lib` 指向 `src/lib`
			'$lib': 'src/lib',

			// 这个别名允许你导入 $lib 目录下的子文件，例如 $lib/core/store
			'$lib/*': 'src/lib/*'
		},
  },
};

export default config;
