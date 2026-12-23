const readonly = "readonly";

const browserGlobals = Object.fromEntries([
  "window", "document", "navigator", "location", "localStorage", "sessionStorage",
  "CustomEvent", "Event", "Element", "HTMLElement", "Node", "MutationObserver",
  "IntersectionObserver", "AbortController", "FormData", "File", "Blob", "FileReader",
  "Image", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "performance",
  "history", "crypto", "URL", "URLSearchParams", "fetch", "console", "setTimeout",
  "clearTimeout", "setInterval", "clearInterval", "TextEncoder", "TextDecoder",
  "DOMParser", "HTMLFormElement", "HTMLInputElement", "HTMLSelectElement",
  "HTMLTextAreaElement", "getComputedStyle", "open", "alert"
].map((name) => [name, readonly]));

const nodeGlobals = Object.fromEntries([
  "require", "module", "exports", "__dirname", "__filename", "process", "Buffer",
  "global", "console", "fetch", "Response", "AbortSignal", "URL", "URLSearchParams",
  "setTimeout", "clearTimeout", "setInterval", "clearInterval", "setImmediate",
  "clearImmediate", "TextEncoder", "TextDecoder", "crypto"
].map((name) => [name, readonly]));

module.exports = [
  {
    ignores: ["assets/**", "node_modules/**", "coverage/**", "dist/**"]
  },
  {
    files: ["app.js", "analytics.js", "navigation.js", "contact.js", "github-leaderboard.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: browserGlobals
    },
    rules: {
      "no-undef": "error",
      "no-unreachable": "error"
    }
  },
  {
    files: ["*.js", "api/**/*.js", "scripts/**/*.js", "tests/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: nodeGlobals
    },
    rules: {
      "no-undef": "error",
      "no-unreachable": "error"
    }
  }
];
