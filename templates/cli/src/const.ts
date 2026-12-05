import os from "node:os";
export const HOME = os.homedir();
export const OS = process.platform;
export const SYSTEM_IGNORED_FOLDERS = [
	"Applications",
	"Library",
	"Movies",
	"Music",
	"Pictures",
	"Public",
	"Users",
] as const;
type _IgnoredFolders = (typeof SYSTEM_IGNORED_FOLDERS)[number];
