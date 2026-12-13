import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://kit.svelte.dev/docs/integrations#preprocessors
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: undefined,
			precompress: false,
			strict: true
		}),
		prerender: {
			// '*' = every route's entries(): all enc codes and tools; /tools/* are redirects to them
			entries: ['*', '/tools', '/tools/astro', '/tools/calc', '/tools/color', '/tools/map', '/tools/planets', '/tools/qr-code', '/tools/time', '/tools/whiteboard'],
			handleHttpError: ({ path, status }) => {
				if (status === 404 && /^\/assets\/(en\/)?\d{3}\.md$/i.test(path)) {
					return;
				}

				throw new Error(`${status} ${path}`);
			}
		}
	}
};

export default config;
