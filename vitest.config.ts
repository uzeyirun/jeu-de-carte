// @ts-ignore - Ignore l'erreur si le dossier node_modules est absent
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/__tests__/**/*.test.ts"],
  },
});
