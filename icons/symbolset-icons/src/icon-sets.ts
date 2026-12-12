/**
 * The icon sets that are loaded, by id, each with the union of its icon names.
 *
 * It starts empty. Importing a set's entry (`@theholocron/symbolset-icons/standard`) adds that set here through a
 * module augmentation, so a component that takes a set and a name accepts only the names of sets the application loads
 * and the types of the other sets never reach it.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- an empty interface is what a module augmentation extends
export interface IconSets {}

/** The id of a loaded set (`"standard"`). */
export type IconSet = keyof IconSets;

/** The name of an icon in the set `S`. */
export type IconName<S extends IconSet = IconSet> = IconSets[S];
