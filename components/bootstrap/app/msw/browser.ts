"use client";

import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";

/** The Mock Service Worker instance that answers the demo application's requests in the browser. */
export const worker = setupWorker(...handlers);
