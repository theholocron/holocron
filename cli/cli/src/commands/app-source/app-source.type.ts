/**
 * How an app reaches its deployment project (`deployment` option `source`): `files` builds the app and uploads a staged
 * bare function (Sentinel, the default), `git` asks the provider to build the commit from the linked repository (a Next
 * app that Vercel builds itself).
 */
export type AppSource = "files" | "git";
