

import './commands'
import 'cypress-axe';

//  Node globals en el browser
if (typeof globalThis.process === "undefined") {
  globalThis.process = { env: {} };
}

// Lighthouse commands después del polyfill
require("@cypress-audit/lighthouse/commands");


