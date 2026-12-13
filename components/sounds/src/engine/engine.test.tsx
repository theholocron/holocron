import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SoundProvider } from "../sound-provider";
import { useSound } from "../use-sound";
import { loadEngine } from "./engine";

// The optional peer is not installed: importing it fails.
vi.mock("button-sounds", () => {
	throw new Error("Cannot find module 'button-sounds'");
});

function Probe() {
	const play = useSound("ps5-snappy");
	return (
		<button onClick={play} type="button">
			Play
		</button>
	);
}

describe("loadEngine", () => {
	it("resolves to undefined when the sound library is not installed, and keeps answering", async () => {
		await expect(loadEngine()).resolves.toBeUndefined();
		await expect(loadEngine()).resolves.toBeUndefined();
	});

	it("leaves a click silent and error free when the sound library is not installed", async () => {
		render(
			<SoundProvider>
				<Probe />
			</SoundProvider>
		);

		await userEvent.click(document.querySelector("button")!);

		expect(document.querySelector("button")).toBeInTheDocument();
	});
});
