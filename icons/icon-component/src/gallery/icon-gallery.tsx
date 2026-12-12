import { iconHref } from "../icon/icon.utils";
import { IconFrame } from "../icon/icon-frame";
import { SpriteSheet } from "../icon/sprite-sheet";
import { type GallerySet, useIconGallery } from "./use-icon-gallery";

/** The props of {@link IconGallery}. */
export interface IconGalleryProps {
	/** The sets to list, by id. */
	sets: Record<string, GallerySet>;
}

const GRID = {
	display: "grid",
	gap: 8,
	gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))",
	listStyle: "none",
	margin: 0,
	padding: 0,
} as const;

const CELL = {
	alignItems: "center",
	border: "1px solid #8884",
	borderRadius: 6,
	display: "flex",
	flexDirection: "column",
	gap: 6,
	overflowWrap: "anywhere",
	padding: 8,
	textAlign: "center",
} as const;

/**
 * Every icon of the given sets, with a search box that filters them by name. It draws each icon from the set's sprite,
 * which it puts in the page itself. Used by the Storybook docs; it is not part of the package's API.
 *
 * Accessibility: the search box is labelled, the result count is announced as it changes, and each icon sits beside its name.
 */
export function IconGallery(props: IconGalleryProps) {
	const { sets } = props;
	const { matches, query, sections, setQuery } = useIconGallery(sets);

	return (
		<div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 960 }}>
			{Object.entries(sets).map(([id, set]) => (
				<SpriteSheet key={id} sprite={set.sprite} />
			))}
			<label>
				Search icons{" "}
				<input
					onChange={(event) => {
						setQuery(event.target.value);
					}}
					type="search"
					value={query}
				/>
			</label>
			<p aria-live="polite" role="status">
				{matches} {matches === 1 ? "icon" : "icons"}
			</p>
			{sections.map((section) => (
				<section key={section.id}>
					<h3>
						{section.id} (
						{section.names.length === section.total
							? section.total
							: `${section.names.length} of ${section.total}`}
						)
					</h3>
					<ul style={GRID}>
						{section.names.map((name) => (
							<li key={name} style={CELL}>
								<IconFrame size={32}>
									<use href={iconHref(section.id, name)} />
								</IconFrame>
								<code>{name}</code>
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}
