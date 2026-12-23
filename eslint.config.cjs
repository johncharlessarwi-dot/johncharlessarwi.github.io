const globals = require("globals");

module.exports = [
  {
    ignores: ["node_modules/**", "playwright-report/**", "test-results/**"],
  },
  {
    files: [
      "api/**/*.js",
      "scripts/**/*.js",
      "tests/**/*.js",
      "playwright/**/*.spec.cjs",
      "playwright.config.cjs",
      "navigation.js",
      "analytics.js",
      "app.js",
      "home-updates.js",
      "github-leaderboard.js",
    ],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      eqeqeq: ["error", "always"],
      "no-constant-condition": "error",
      "no-duplicate-imports": "error",
      "no-unreachable": "error",
      "no-undef": "error",
    },
  },
];
