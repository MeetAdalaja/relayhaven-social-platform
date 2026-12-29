import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		maxWorkers: 2,
		hookTimeout: 30000,
		testTimeout: 15000,
		environment: "node",
		include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
		setupFiles: ["./tests/setup.ts"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			include: ["src/services/**/*.ts"],
			exclude: ["src/**/*.test.ts"],
		},
	},
});
