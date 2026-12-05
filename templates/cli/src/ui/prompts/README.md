# Prompts

Inquirer prompts

## Usage

```javascript
import { prompt } from "@/ui";

async function main() {
  const term = await prompt.search([
    { name: "alpha", value: "alpha" },
    { name: "beta", value: "beta" },
  ]);
  console.log(term);
}

main();
```

## API

### `prompt.search(source, message?)`

Searches `source` as the user types and returns the `value` of the choice picked. `message` defaults to "Search a term".

### `prompt.select(selected, message, choices)`

Returns `selected` as it is when it is not `null`; otherwise asks with a checkbox list and returns the values ticked.

### `prompt.confirm(message, callback, error?)`

Asks a yes or no question; runs `callback` on yes and `error` (a no-op by default) on no.

### `prompt.validate`

Validators for the prompts that take input; `validate.isNotEmpty` refuses an empty answer.
