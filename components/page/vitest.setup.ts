import { setProjectAnnotations } from "@storybook/react-vite";

import * as previewAnnotations from "./.storybook/preview.tsx";

// Apply the Storybook preview (the Tamagui provider, parameters) to every story the tests run.
setProjectAnnotations([previewAnnotations]);
