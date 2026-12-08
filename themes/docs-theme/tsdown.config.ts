import { library } from "@theholocron/tsdown-config/presets/library";

export default library({
	entry: ["src/index.ts", "src/content.ts", "src/loader.ts"],
	// The stylesheet is an export (`./styles.css`) that tsdown does not build; copy it before the exports check runs.
	onSuccess: "cp src/styles.css dist/",
});
