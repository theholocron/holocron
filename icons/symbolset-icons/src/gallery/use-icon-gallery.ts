import { useMemo, useState } from "react";

import { filterNames } from "./gallery.utils";

/** A set as the gallery needs it: what a generated set's entry exports. */
export interface GallerySet {
	/** The names of the set's icons. */
	names: readonly string[];
	/** The set's `<symbol>` markup. */
	sprite: string;
}

/** The icons of one set that match the search. */
export interface GallerySection {
	/** The set's id. */
	id: string;
	/** The matching names. */
	names: string[];
	/** How many icons the set has. */
	total: number;
}

/** What {@link useIconGallery} returns. */
export interface UseIconGallery {
	/** What is typed in the search box. */
	query: string;
	/** Replaces the query. */
	setQuery: (query: string) => void;
	/** The sets that have a match, with their matches. */
	sections: GallerySection[];
	/** How many icons match, over all sets. */
	matches: number;
}

/** The search state of the gallery and the icons that match it, by set. */
export function useIconGallery(sets: Record<string, GallerySet>): UseIconGallery {
	const [query, setQuery] = useState("");
	const sections = useMemo(
		() =>
			Object.entries(sets)
				.map(([id, set]) => ({ id, names: filterNames(set.names, query), total: set.names.length }))
				.filter((section) => section.names.length > 0),
		[query, sets]
	);

	return { matches: sections.reduce((sum, section) => sum + section.names.length, 0), query, sections, setQuery };
}
