import { type Icon, IconCat, IconDog, type IconProps } from "@tabler/icons-react";
import { Text, XStack } from "tamagui";

const iconMap = {
	cat: IconCat,
	dog: IconDog,
};

/** The props of {@link PetIcon}: every Tabler icon prop and the kind of pet. */
export interface PetIconProps extends IconProps {
	/** The kind of pet to draw. */
	type: keyof typeof iconMap;
}

/**
 * The icon of a kind of pet: a cat or a dog. It renders nothing for a kind it does not know.
 *
 * Accessibility: the icon is an SVG with no text; name the pet in text beside it, as {@link Pet} does.
 *
 * @example
 * ```tsx
 * <PetIcon type="cat" size={24} />;
 * ```
 */
export function PetIcon(props: PetIconProps) {
	const { type, ...rest } = props;
	// A caller that is not type checked can pass a kind that is not in the map.
	const PetIconComponent = iconMap[type] as Icon | undefined;

	if (!PetIconComponent) {
		return null;
	}

	return <PetIconComponent {...rest} />;
}

/** The props of {@link Pet}. */
export interface PetProps extends PetIconProps {
	/** The pet's name, shown beside its icon. */
	name: string;
}

/**
 * A pet's icon and name on one line.
 *
 * Accessibility: the icon is decorative and the name beside it is plain text, so the kind of pet is not announced.
 * Say it in text when it matters.
 *
 * @example
 * ```tsx
 * <Pet type="dog" name="Max" />;
 * ```
 */
export function Pet(props: PetProps) {
	const { type, name } = props;

	return (
		<XStack alignItems="center" gap={5}>
			<PetIcon size={16} type={type} />
			<Text fontSize={12}>{name}</Text>
		</XStack>
	);
}
