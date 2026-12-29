import path from "node:path";
import stylexUnplugin from "@stylexjs/unplugin";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { fileURLToPath, URL } from "url";
import { defineConfig } from "vite";
import viteTsConfigPaths from "vite-tsconfig-paths";

const currentDir = fileURLToPath(new URL(".", import.meta.url));
const rootDir = path.resolve(currentDir, "../..");
const uiPackageDir = path.resolve(rootDir, "packages/ui/src");

const isVercel = process.env.VERCEL === "1" || process.env.NITRO_PRESET === "vercel";

const config = defineConfig({
	resolve: {
		alias: [
			{ find: "@", replacement: path.resolve(currentDir, "src") },
			{ find: "@relayhaven/ui", replacement: uiPackageDir },
			...(isVercel
				? [
						{
							find: /^@libsql\/client(?:\/web)?$/,
							replacement: path.resolve(
								rootDir,
								"apps/api/node_modules/@libsql/client/lib-esm/web.js",
							),
						},
					]
				: []),
		],
	},
	plugins: [
		devtools(),
		nitro(isVercel ? { preset: "vercel" } : {}),
		stylexUnplugin.vite({
			useCSSLayers: true,
			dev: process.env.NODE_ENV !== "production",
			unstable_moduleResolution: {
				type: "commonJS",
				rootDir,
			},
		}),
		// this is the plugin that enables path aliases
		viteTsConfigPaths({
			projects: ["./tsconfig.json"],
		}),

		tanstackStart(),
		viteReact(),
	],
});

export default config;
