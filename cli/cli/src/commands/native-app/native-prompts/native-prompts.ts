import { confirm, select } from "@inquirer/prompts";

import type { NativeDevice } from "../../../plugin/index.js";

/** Asks a yes or no on the terminal; the default is no, because the question is about a real device or folder. */
export const askYesNo = (question: string): Promise<boolean> => confirm({ message: question, default: false });

/** Asks which of several devices, on the terminal. */
export function pickDevice(devices: readonly NativeDevice[]): Promise<NativeDevice | undefined> {
	return select<NativeDevice>({
		message: "Which device?",
		choices: devices.map((device) => ({
			name: `${device.name} (${device.kind}${device.osVersion ? `, ${device.osVersion}` : ""})`,
			value: device,
		})),
	});
}
