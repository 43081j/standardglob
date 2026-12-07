import picomatch from "picomatch"

import { generateTests } from "./generator.ts"

await generateTests("picomatch", (pattern, path) => picomatch.isMatch(path, pattern))
