import { setProjectAnnotations } from "@storybook/react-vite";

import * as previewAnnotations from "./.storybook/preview";

// Applies the Storybook preview (the Tamagui provider and the parameters) to every story the tests run.
setProjectAnnotations([previewAnnotations]);
