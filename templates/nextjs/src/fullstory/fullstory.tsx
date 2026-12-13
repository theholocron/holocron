"use client";

import * as React from "react";

import { getConsent, subscribeConsent } from "./consent";

/** Props for {@link FullStory}. Each one defaults to the matching environment variable. */
export interface FullStoryProps {
	/** The public org id (`NEXT_PUBLIC_FULLSTORY_ORG_ID`); a region is part of it, as in `o-ABC123-eu1`. Without it nothing is recorded. */
	orgId?: string;
	/** A proxy or Relay domain of your own (`NEXT_PUBLIC_FULLSTORY_HOST`). */
	host?: string;
	/** FullStory's `devMode`, which does not record. It is on unless `NEXT_PUBLIC_ENVIRONMENT` is `production`. */
	devMode?: boolean;
}

/**
 * Records sessions with FullStory, and only when an org id is set and the person has consented (see `setConsent`).
 * The SDK is loaded on that first consent, so nobody who has not consented downloads it. Revoking consent stops
 * capture. It renders nothing.
 *
 * It sends no user identity. To identify a signed-in user, call `FullStory("setIdentity", { uid })` from
 * `@fullstory/browser` with the opaque id only; never send secrets or health or financial data.
 */
export function FullStory(props: FullStoryProps) {
	const {
		orgId = process.env.NEXT_PUBLIC_FULLSTORY_ORG_ID,
		host = process.env.NEXT_PUBLIC_FULLSTORY_HOST,
		devMode = process.env.NEXT_PUBLIC_ENVIRONMENT !== "production",
	} = props;
	const consent = React.useSyncExternalStore(subscribeConsent, getConsent, () => false);

	React.useEffect(() => {
		if (!orgId || !consent) {
			return;
		}

		let cancelled = false;
		let stop: (() => void) | undefined;

		void import("@fullstory/browser").then(({ Fullstory, init, isInitialized }) => {
			if (cancelled) {
				return;
			}
			if (isInitialized()) {
				Fullstory("restart");
			} else {
				init({ orgId, devMode, ...(host ? { host } : {}) });
			}
			Fullstory("setIdentity", { consent: true });
			stop = () => {
				Fullstory("setIdentity", { consent: false });
				Fullstory("setIdentity", { anonymous: true });
				Fullstory("shutdown");
			};
		});

		return () => {
			cancelled = true;
			stop?.();
		};
	}, [consent, devMode, host, orgId]);

	return null;
}
