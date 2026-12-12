import { Greeting, Listing, Rando } from "@theholocron/display-component";
import { AddButton } from "@theholocron/interaction-component";
import { errorMessage } from "@theholocron/misc-utils";
import { Text, Theme, YStack } from "tamagui";

import { getListingStatus } from "./listing.page.utils.ts";
import { useGreetingTime } from "./use-greeting-time.tsx";

/** A person related to a {@link ListingPageUser}, shown as "and N more" under the user. */
export interface ListingPageRelatedName {
	/** The related person's name. */
	name: {
		/** The given name. */
		first: string;
		/** The family name; may be empty. */
		last: string;
	};
}

/** One entry of the listing: what a `Rando` row displays. */
export interface ListingPageUser {
	/** Where the user is, shown above the name. */
	location?: string;
	/** The user's display name. */
	name: string;
	/** People related to the user; the row summarises them and can expand the full list. */
	relatedNames?: ListingPageRelatedName[];
}

/** The users shown when {@link ListingPageProps.users} is not given. */
export const LISTING_PAGE_DEFAULT_USERS: ListingPageUser[] = [
	{
		location: "1111 Sunset Blvd.",
		name: "Eleanor Sanchez",
		relatedNames: [
			{ name: { first: "Alice", last: "Smith" } },
			{ name: { first: "Bob", last: "Smith" } },
			{ name: { first: "Charlie", last: "Smith" } },
			{ name: { first: "Diana", last: "Smith" } },
		],
	},
	{
		location: "2222 Sunrise Ave.",
		name: "Baz Quux",
	},
];

/** The `data-testid` of the loading placeholder. */
export const LISTING_PAGE_LOADING_TEST_ID = "listing-page-loading";
/** The `data-testid` of the empty message. */
export const LISTING_PAGE_EMPTY_TEST_ID = "listing-page-empty";

/** The props of {@link ListingPage}. */
export interface ListingPageProps {
	/** The moment the greeting and its icon are for; defaults to now. */
	date?: Date;
	/** A failure to load the users. When set, an alert replaces the listing. */
	error?: Error | string;
	/** Show a placeholder instead of the listing while the users load. */
	isLoading?: boolean;
	/** The singular noun the listing counts, pluralised by the count. Defaults to `"rando"`. */
	noun?: string;
	/** Called when the add button is pressed; the button shows its loading and success states while it runs. */
	onAdd?: () => Promise<void>;
	/** Called with the error when `onAdd` rejects. */
	onAddError?: (error: Error) => void;
	/** The users to list. Defaults to {@link LISTING_PAGE_DEFAULT_USERS}; an empty list shows an empty message. */
	users?: ListingPageUser[];
	/** The name the greeting addresses. Defaults to `"Newton"`. */
	who?: string;
}

const noop = () => Promise.resolve();

/**
 * A page that greets a person and lists the users with a button to add one.
 *
 * It renders one of four states: loading (`isLoading`), failed (`error`), empty (`users` is `[]`) or populated.
 *
 * @example
 * ```tsx
 * <ListingPage who="Ada" users={users} onAdd={() => createUser()} />
 * ```
 *
 * @remarks
 * Accessibility: the failure is an `alert` region, the loading placeholder is marked `aria-busy`, and the
 * count in the listing is plain text read in order with its noun.
 *
 * @param props - See {@link ListingPageProps}.
 */
export function ListingPage(props: ListingPageProps) {
	const {
		date,
		error,
		isLoading = false,
		noun = "rando",
		onAdd = noop,
		onAddError,
		users = LISTING_PAGE_DEFAULT_USERS,
		who = "Newton",
	} = props;
	const { Icon, timeOfDay } = useGreetingTime(date);
	const status = getListingStatus({ count: users.length, error, isLoading });

	return (
		<YStack gap="md">
			<Greeting when={timeOfDay} who={who} icon={Icon} />
			<AddButton width="100%" onClick={onAdd} onError={onAddError}>
				Add a {noun}
			</AddButton>
			{status === "loading" && (
				<YStack aria-busy data-testid={LISTING_PAGE_LOADING_TEST_ID} gap="md">
					<YStack backgroundColor="backgroundPress" borderRadius="sm" height={40} />
					<YStack backgroundColor="backgroundPress" borderRadius="sm" height={40} />
				</YStack>
			)}
			{status === "error" && (
				<Theme name="dangerText">
					<YStack borderColor="color" borderRadius="sm" borderWidth={1} gap={4} padding="md" role="alert">
						<Text fontWeight="700">Unable to load</Text>
						<Text>{errorMessage(error)}</Text>
					</YStack>
				</Theme>
			)}
			{status === "empty" && (
				<Text data-testid={LISTING_PAGE_EMPTY_TEST_ID} opacity={0.6} textAlign="center">
					No {noun}s yet.
				</Text>
			)}
			{status === "ready" && <Listing data={users} noun={noun} component={Rando} />}
		</YStack>
	);
}
