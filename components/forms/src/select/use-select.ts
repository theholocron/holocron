import * as React from "react";

import { canOfferCreate, CREATE_VALUE, filterOptions } from "./select.utils";

/** What {@link useSelect} needs from the props of `Select`. */
export interface UseSelectOptions {
	/** The options to pick from. */
	options: string[];
	/** Whether new options can be created. */
	canCreate: boolean;
	/** The option selected at first. */
	defaultValue?: string;
	/** Called with the chosen or created option. */
	onChange?: (value: string) => void;
}

/** The keys {@link useSelect} reacts to. */
export type SelectKey = "ArrowDown" | "ArrowUp" | "Enter" | "Escape";

/**
 * The state of a searchable single select: the typed text, the picked value, the options created so far, whether the
 * list is open and which entry is highlighted.
 *
 * @param settings - See {@link UseSelectOptions}.
 * @returns What to render (`search`, `items`, `showCreate`, `isOpen`, `highlighted`) and the handlers for the input and
 * the list. `entries` is `items` followed by the create entry, the order the arrow keys walk.
 */
export function useSelect({ options, canCreate, defaultValue, onChange }: UseSelectOptions) {
	const [created, setCreated] = React.useState<string[]>([]);
	const [isOpen, setIsOpen] = React.useState(false);
	const [highlighted, setHighlighted] = React.useState(-1);
	const [search, setSearch] = React.useState(defaultValue ?? "");
	const [value, setValue] = React.useState<string | null>(defaultValue ?? null);

	const data = [...options, ...created.filter((option) => !options.includes(option))];
	const items = filterOptions(data, search);
	const showCreate = canCreate && canOfferCreate(data, search);
	const entries = showCreate ? [...items, CREATE_VALUE] : items;

	const open = () => setIsOpen(true);
	const dismiss = () => {
		setIsOpen(false);
		setHighlighted(-1);
	};

	const submit = (submitted: string) => {
		const isNew = canCreate && submitted === CREATE_VALUE;
		const picked = isNew ? search : submitted;

		if (isNew) {
			setCreated((current) => [...current, picked]);
		} else {
			setSearch(picked);
		}

		setValue(picked);
		onChange?.(picked);
		dismiss();
	};

	// Moves the highlight by one entry, wrapping at both ends.
	const move = (step: 1 | -1) => {
		setIsOpen(true);
		setHighlighted((current) => {
			if (entries.length === 0) return -1;
			if (current === -1) return step === 1 ? 0 : entries.length - 1;
			return (current + step + entries.length) % entries.length;
		});
	};

	return {
		entries,
		highlighted,
		isOpen: isOpen && entries.length > 0,
		items,
		open,
		search,
		showCreate,
		submit,
		/** Closes the list and puts the picked value back in the input (the input lost focus). */
		close: () => {
			dismiss();
			setSearch(value ?? "");
		},
		/** Handles a key pressed in the input; returns `true` when the key was used and the page should not act on it. */
		press: (key: SelectKey): boolean => {
			if (key === "ArrowDown" || key === "ArrowUp") {
				move(key === "ArrowDown" ? 1 : -1);
				return true;
			}
			if (key === "Escape") {
				dismiss();
				return isOpen;
			}
			if (isOpen && highlighted >= 0 && entries[highlighted] !== undefined) {
				submit(entries[highlighted]);
				return true;
			}
			return false;
		},
		type: (text: string) => {
			setIsOpen(true);
			setHighlighted(-1);
			setSearch(text);
		},
	};
}
