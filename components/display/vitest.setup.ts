import { setProjectAnnotations } from "@storybook/react-vite";

import * as previewAnnotations from "./.storybook/preview";

// Applies the preview's decorators and parameters to every story the Vitest plugin runs.
setProjectAnnotations([previewAnnotations]);
