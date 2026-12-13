import * as React from "react";

import { useEnvironment } from "../environment/index";
import type { WithChildren } from "../type";
import { type FullStorySdk, loadSdk } from "./load-sdk";

/** What the hook shares. */
export interface FullStoryContext {
	/** Whether recording is on: an org id is set, `enabled` is `true` and `consent` is `true`. */
	consented: boolean;
	/** Whether the SDK is loaded and recording has started. `identify` and `track` do nothing until it is. */
	ready: boolean;
	/**
	 * Tells FullStory who the user is. It sends the opaque `uid` and nothing else unless `properties` is passed.
	 * Before recording starts the identity is kept and sent once it does; it is never sent without consent.
	 * Never pass secrets or health or financial data.
	 */
	identify: (uid: string, properties?: Record<string, unknown>) => void;
	/** Releases the user's identity, so the rest of the session is anonymous. */
	anonymize: () => void;
	/** Records a custom event. It does nothing until recording has started; nothing is held back. */
	track: (name: string, properties?: Record<string, unknown>) => void;
}

/** Props for the FullStory {@link Provider}. */
export interface FullStoryProps extends WithChildren {
	/** The public org id (`NEXT_PUBLIC_FULLSTORY_ORG_ID`). Without it nothing is recorded. A region is part of it, as in `o-ABC123-eu1`. */
	orgId?: string;
	/** Turns FullStory on. Defaults to `false`. */
	enabled?: boolean;
	/** Whether the person consented to recording. Defaults to `false`; setting it back to `false` stops capture. */
	consent?: boolean;
	/** The recording host, for a proxy or Relay domain of your own. A FullStory domain takes the org id's region. */
	host?: string;
	/** Keeps FullStory from recording. Defaults to `true` unless the `Environment` above is `production`, and to `false` with no `Environment`. */
	devMode?: boolean;
}

const Context = React.createContext<FullStoryContext | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/FullStory";

interface Identity {
	uid: string;
	properties?: Record<string, unknown>;
}

// `Environment` is optional above this provider, so its hook throwing means "not there".
function useIsProduction(): boolean | undefined {
	try {
		return useEnvironment() === "production";
	} catch {
		return undefined;
	}
}

const sendIdentity = (sdk: FullStorySdk, identity: Identity | undefined) => {
	if (identity === undefined) {
		return;
	}
	sdk.Fullstory("setIdentity", {
		uid: identity.uid,
		...(identity.properties === undefined ? {} : { properties: identity.properties }),
	});
};

/**
 * Records sessions with FullStory once the person has consented, and shares `identify`, `anonymize` and `track`.
 * Read them with {@link useFullStory}.
 *
 * Nothing is loaded or sent until an org id is set, `enabled` is `true` and `consent` is `true`: the SDK
 * (`@fullstory/browser`, an optional peer dependency) is imported at that point. Setting `consent` back to `false`
 * releases the identity and shuts capture down. Outside production FullStory runs in its `devMode`, which does not record.
 *
 * Accessibility: it renders only its children and adds no markup, so it changes nothing for assistive technology.
 *
 * @example
 * ```tsx
 * <FullStory.Provider orgId={process.env.NEXT_PUBLIC_FULLSTORY_ORG_ID} enabled consent={hasConsented}>
 *   <App />
 * </FullStory.Provider>
 * ```
 */
export function Provider(props: FullStoryProps) {
	const { children, consent = false, enabled = false, host, orgId } = props;

	const isProduction = useIsProduction();
	const devMode = props.devMode ?? (isProduction === undefined ? false : !isProduction);
	const consented = Boolean(orgId) && enabled && consent;

	const [sdk, setSdk] = React.useState<FullStorySdk | undefined>(undefined);
	const identity = React.useRef<Identity | undefined>(undefined);

	React.useEffect(() => {
		if (!consented || orgId === undefined) {
			return;
		}

		let cancelled = false;
		let started: FullStorySdk | undefined;

		void loadSdk().then((loaded) => {
			if (cancelled || loaded === undefined) {
				return;
			}
			if (loaded.isInitialized()) {
				loaded.Fullstory("restart");
			} else {
				loaded.init({ orgId, devMode, ...(host === undefined ? {} : { host }) });
			}
			loaded.Fullstory("setIdentity", { consent: true });
			sendIdentity(loaded, identity.current);
			started = loaded;
			setSdk(loaded);
		});

		return () => {
			cancelled = true;
			setSdk(undefined);
			if (started !== undefined) {
				started.Fullstory("setIdentity", { consent: false });
				started.Fullstory("setIdentity", { anonymous: true });
				started.Fullstory("shutdown");
			}
		};
	}, [consented, devMode, host, orgId]);

	const value = React.useMemo<FullStoryContext>(
		() => ({
			consented,
			ready: sdk !== undefined,
			identify: (uid, properties) => {
				identity.current = { uid, properties };
				if (sdk !== undefined) {
					sendIdentity(sdk, identity.current);
				}
			},
			anonymize: () => {
				identity.current = undefined;
				sdk?.Fullstory("setIdentity", { anonymous: true });
			},
			track: (name, properties) => {
				sdk?.Fullstory("trackEvent", { name, properties: properties ?? {} });
			},
		}),
		[consented, sdk]
	);

	return <Context value={value}>{children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/FullStory";

/**
 * Reads FullStory's controls and state.
 *
 * @returns What the nearest `FullStory.Provider` shares.
 * @throws When called outside a `FullStory.Provider`.
 */
export function useFullStory(): FullStoryContext {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error("useFullStory must be used within FullStory.Provider!");
	}

	return context;
}
