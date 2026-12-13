import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SoundProvider } from "../sound-provider";
import { useSound } from "./use-sound";

// The sound library plays real audio from a CDN; the tests only check what is asked of it.
const { press, setPath } = vi.hoisted(() => ({ press: vi.fn(), setPath: vi.fn() }));
vi.mock("button-sounds", () => ({ press, setPath }));

function Probe(props: { name?: Parameters<typeof useSound>[0] }) {
	const play = useSound(props.name);
	return (
		<button onClick={play} type="button">
			Play
		</button>
	);
}

async function click() {
	await userEvent.click(document.querySelector("button")!);
}

function reduceMotion(reduced: boolean) {
	vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
		matches: reduced,
		media: query,
	})) as never);
}

beforeEach(() => {
	press.mockReset();
	setPath.mockReset();
	reduceMotion(false);
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("useSound", () => {
	it("plays the named sound at the provider's volume", async () => {
		render(
			<SoundProvider volume={0.5}>
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();

		await vi.waitFor(() => expect(press).toHaveBeenCalledWith("ps5-snappy", { volume: 0.5 }));
		expect(setPath).not.toHaveBeenCalled();
	});

	it("plays quietly by default", async () => {
		render(
			<SoundProvider>
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();

		await vi.waitFor(() => expect(press).toHaveBeenCalledWith("ps5-snappy", { volume: 0.3 }));
	});

	it("points the library at a base URL when the provider has one", async () => {
		render(
			<SoundProvider baseUrl="/sounds/">
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();

		await vi.waitFor(() => expect(press).toHaveBeenCalledOnce());
		expect(setPath).toHaveBeenCalledWith("/sounds/");
	});

	it("is silent without a provider", async () => {
		render(<Probe name="ps5-snappy" />);
		await click();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(press).not.toHaveBeenCalled();
	});

	it("is silent when the provider is not enabled", async () => {
		render(
			<SoundProvider enabled={false}>
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(press).not.toHaveBeenCalled();
	});

	it("is silent when the user asks for reduced motion", async () => {
		reduceMotion(true);
		render(
			<SoundProvider>
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(press).not.toHaveBeenCalled();
	});

	it("is silent when no sound is named", async () => {
		render(
			<SoundProvider>
				<Probe />
			</SoundProvider>
		);
		await click();
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(press).not.toHaveBeenCalled();
	});

	it("does not throw when the library fails to play", async () => {
		press.mockImplementation(() => {
			throw new Error("audio blocked");
		});
		render(
			<SoundProvider>
				<Probe name="ps5-snappy" />
			</SoundProvider>
		);
		await click();

		await vi.waitFor(() => expect(press).toHaveBeenCalledOnce());
	});
});
