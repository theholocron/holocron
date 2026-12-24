import { hideBin } from "yargs/helpers";

import { run } from "./run";

await run(hideBin(process.argv));
