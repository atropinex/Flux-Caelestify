// Fails if the Spicetify extension and the app disagree about the bridge build or port.
// fluxBridge.js cannot import TypeScript, so it repeats the two values from src/shared/bridge.ts.
import { readFileSync } from 'node:fs';

const shared = readFileSync(new URL('../src/shared/bridge.ts', import.meta.url), 'utf8');
const extension = readFileSync(new URL('../spicetify/fluxBridge.js', import.meta.url), 'utf8');

const read = (text, pattern, label) => {
  const match = text.match(pattern);
  if (!match) {
    console.error(`check:bridge - could not find ${label}`);
    process.exit(1);
  }
  return match[1];
};

const appBuild = read(shared, /BRIDGE_BUILD = '([^']+)'/, 'BRIDGE_BUILD in src/shared/bridge.ts');
const extBuild = read(extension, /const BRIDGE_BUILD = '([^']+)'/, 'BRIDGE_BUILD in fluxBridge.js');
const appPort = read(shared, /BRIDGE_PORT = (\d+)/, 'BRIDGE_PORT in src/shared/bridge.ts');
const extPort = read(extension, /const PORT = (\d+)/, 'PORT in fluxBridge.js');

if (appBuild !== extBuild || appPort !== extPort) {
  console.error(`check:bridge - mismatch: app build ${appBuild} / port ${appPort}, extension build ${extBuild} / port ${extPort}`);
  process.exit(1);
}
console.log(`check:bridge - ok (build ${appBuild}, port ${appPort})`);
