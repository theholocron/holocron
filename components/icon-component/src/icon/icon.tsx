import type { IconProps, IconSet } from "./icon.type";
import { iconHref } from "./icon.utils";
import { IconFrame } from "./icon-frame";

/**
 * One icon, drawn from a sprite: `<svg><use href="#ss-<set>-<name>" /></svg>`. The page must hold the set's sprite,
 * once, with `<SpriteSheet>` (inline, the default) or the `spriteUrl` prop (a cached file on the same origin).
 *
 * `set` and `name` are checked against the sets the application loads: import the set's entry
 * (`@theholocron/symbolset-icons/standard`) and its names type check.
 *
 * Accessibility: the icon is `aria-hidden` unless `title`, `aria-label` or `aria-labelledby` names it.
 *
 * @example
 * ```tsx
 * <Icon set="standard" name="check" size={24} title="Saved" />;
 * ```
 */
export function Icon<S extends IconSet>(props: IconProps<S>) {
	const { name, set, spriteUrl, ...rest } = props;

	return (
		<IconFrame {...rest}>
			<use href={iconHref(set, name, spriteUrl)} />
		</IconFrame>
	);
}
