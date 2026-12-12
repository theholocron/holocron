import "@testing-library/jest-dom";

import { setProjectAnnotations } from "@storybook/nextjs-vite";
import { beforeAll } from "vitest";

import * as previewAnnotations from "./.storybook/preview";

// The stories' request handlers come from the preview (`parameters.msw`), served by `msw-storybook-addon`.
const annotations = setProjectAnnotations([previewAnnotations]);

beforeAll(async () => {
	await annotations?.beforeAll?.();
});
