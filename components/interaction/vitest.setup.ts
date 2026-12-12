import { setProjectAnnotations } from "@storybook/react-vite";

import * as previewAnnotations from "./.storybook/preview";

// Applies the preview's decorators (the Tamagui provider) and parameters to every story the tests run.
setProjectAnnotations([previewAnnotations]);
