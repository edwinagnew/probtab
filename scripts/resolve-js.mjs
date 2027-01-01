// Lets node import the site's modules, whose relative imports leave out ".js" as webpack allows:
// node --import ./scripts/resolve-js.mjs <script>
import { register } from "node:module";

register("data:text/javascript," + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try { return await next(specifier, context); }
  catch (error) { if (specifier.startsWith(".")) return next(specifier + ".js", context); throw error; }
}`));
