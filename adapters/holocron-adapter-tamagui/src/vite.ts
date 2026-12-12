/**
 * The compile-time constants Tamagui reads from `process.env` (the platform, the runtime, the CSS options). A browser
 * has no `process`, so every Vite config that bundles Tamagui (a dev app, Storybook, the browser tests) spreads this
 * into its `define`. `process.env.NODE_ENV` stays Vite's own.
 */
export const tamaguiDefine: Readonly<Record<string, string>> = {
	"process.env.TAMAGUI_TARGET": JSON.stringify("web"),
	"process.env.TEST_NATIVE_PLATFORM": "undefined",
	"process.env.TAMAGUI_DYNAMIC_COLOR_IOS": "undefined",
	"process.env.TAMAGUI_RUNTIME": "undefined",
	"process.env.TAMAGUI_ENVIRONMENT": "undefined",
	"process.env.TAMAGUI_DID_OUTPUT_CSS": "undefined",
	"process.env.TAMAGUI_DOES_SSR_CSS": "undefined",
	"process.env.TAMAGUI_CSS_LAYER": "undefined",
	"process.env.TAMAGUI_CSS_VARIABLE_PREFIX": "undefined",
	"process.env.TAMAGUI_TOKEN_PREFIX": "undefined",
	"process.env.TAMAGUI_DISABLE_NO_THEME_WARNING": "undefined",
	"process.env.TAMAGUI_ENABLE_STYLE_TOKEN_PROVENANCE": "undefined",
	"process.env.TAMAGUI_MEMOIZE_STYLED_HOC": "undefined",
	"process.env.TAMAGUI_INSERT_SELECTOR_TRIES": "undefined",
	"process.env.TAMAGUI_STYLE_INSERTION_WARNING_LIMIT": "undefined",
	"process.env.TAMAGUI_BAIL_AFTER_SCANNING_X_CSS_RULES": "undefined",
	"process.env.IS_STATIC": "undefined",
	"process.env.DEBUG": "undefined",
};
