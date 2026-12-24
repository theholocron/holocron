import type { ThemePack } from "@theholocron/design-tokens";
import { Button, Text, XStack, YStack } from "tamagui";

import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { resolvePack } from "../theme-prefs/theme-prefs.utils";
import { PICKER_MODES, type PickerRow } from "./theme-picker.utils";
import { useThemePicker } from "./use-theme-picker";

/** The props of {@link ThemePicker}. */
export interface ThemePickerProps {
	/**
	 * Whether the current selection may be saved. Defaults to there being room: fewer saved themes than `limit`. Pass it
	 * when some schemes do not use a place, such as the ones in season.
	 */
	canSave?: boolean;
	/** The schemes in season now, offered at the top and marked. Defaults to none. */
	inSeason?: readonly ThemePack[];
	/** The text of the button that opens the panel. Defaults to `"Theme"`. */
	label?: string;
	/** How many themes may be saved. It is shown, and `canSave` defaults from it. */
	limit: number;
	/** Called with the new preferences when the mode or the selection changes. */
	onChange: (prefs: ThemePrefs) => void;
	/** Called with the new preferences when the current selection is saved or unsaved. */
	onSave: (prefs: ThemePrefs) => void;
	/** The schemes to offer. The component holds none of its own. */
	packs: readonly ThemePack[];
	/** The current choice. */
	prefs: ThemePrefs;
	/** How many of the places are used. Defaults to the number of saved themes. */
	slotsUsed?: number;
}

interface SwatchProps {
	packs: readonly ThemePack[];
	selection: string;
}

function Swatch(props: SwatchProps) {
	const { packs, selection } = props;
	const { light } = resolvePack(selection, packs);

	return (
		<XStack aria-hidden borderRadius="xl" overflow="hidden" borderWidth={1} borderColor="borderColor">
			{[light.background, light.primary, light.accent].map((color) => (
				<YStack key={color} width={12} height={20} style={{ backgroundColor: color }} />
			))}
		</XStack>
	);
}

/**
 * A button that opens a panel to choose a colour mode (light, dark or system) and a scheme, to shuffle a new one from a
 * seed, and to save the chosen scheme. It is controlled: it shows `prefs` and reports a change through `onChange` and
 * `onSave`, and it holds no scheme data, so the app passes the `packs` it offers.
 *
 * @remarks
 * Accessibility: the button has `aria-expanded` and `aria-haspopup="dialog"`, and the panel is a labelled dialog. The
 * mode and scheme buttons are toggles with `aria-pressed`, and each swatch is decorative.
 *
 * @example
 * ```tsx
 * const { prefs, update } = useThemePrefs();
 *
 * <ThemePicker packs={ALL_THEME_PACKS} prefs={prefs} limit={2} onChange={update} onSave={update} />
 * ```
 */
export function ThemePicker(props: ThemePickerProps) {
	const { canSave, inSeason = [], label = "Theme", limit, onChange, onSave, packs, prefs, slotsUsed } = props;
	const picker = useThemePicker({
		canSave: canSave ?? prefs.saved.length < limit,
		inSeason,
		onChange,
		onSave,
		packs,
		prefs,
	});
	const { sections } = picker;
	const row = (item: PickerRow, note?: string) => (
		<Button
			key={item.selection}
			size="sm"
			variant={prefs.selection === item.selection ? "outlined" : "quiet"}
			justifyContent="flex-start"
			aria-pressed={prefs.selection === item.selection}
			onPress={() => picker.pick(item.selection)}
			icon={<Swatch packs={packs} selection={item.selection} />}
		>
			{item.label}
			{note ? ` · ${note}` : ""}
		</Button>
	);

	return (
		<YStack position="relative">
			<Button size="sm" aria-expanded={picker.open} aria-haspopup="dialog" onPress={picker.toggleOpen}>
				{label}
			</Button>
			{picker.open && (
				<YStack
					role="dialog"
					aria-label="Choose a theme"
					position="absolute"
					style={{
						top: "100%",
						right: 0,
						marginTop: 8,
						zIndex: 50,
						width: 280,
						// The list can be long (every scheme is listed): keep the panel on screen and scroll inside it.
						maxHeight: "min(80vh, 640px)",
						overflowY: "auto",
					}}
					backgroundColor="background"
					borderWidth={1}
					borderColor="borderColor"
					borderRadius="md"
					padding="md"
					gap="md"
				>
					<XStack gap={4}>
						{PICKER_MODES.map(({ label: modeLabel, value }) => (
							<Button
								key={value}
								size="xs"
								flex={1}
								variant={prefs.mode === value ? "outlined" : "quiet"}
								aria-pressed={prefs.mode === value}
								onPress={() => picker.pickMode(value)}
							>
								{modeLabel}
							</Button>
						))}
					</XStack>

					<YStack gap={4}>
						{row(sections.defaults)}
						{sections.inSeason.map((item) => row(item, "in season"))}
						{sections.unsavedShuffle && row(sections.unsavedShuffle, "not saved")}
						{sections.saved.map((item) => row(item, "saved"))}
					</YStack>

					{sections.more.length > 0 && (
						<YStack gap={4}>
							<Text fontSize={12} color="colorPress">
								More themes
							</Text>
							{sections.more.map((item) => row(item))}
						</YStack>
					)}

					<YStack gap={8} borderTopWidth={1} borderTopColor="borderColor" paddingTop="md">
						<XStack gap={8}>
							<Button size="sm" flex={1} onPress={picker.shuffle}>
								Shuffle
							</Button>
							<Button size="sm" flex={1} disabled={picker.saveDisabled} onPress={picker.toggleSave}>
								{picker.isSaved ? "Unsave" : "Save"}
							</Button>
						</XStack>
						<Text fontSize={12} color="colorPress">
							{slotsUsed ?? prefs.saved.length} of {limit} saved themes used
						</Text>
					</YStack>
				</YStack>
			)}
		</YStack>
	);
}
