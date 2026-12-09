import { loadEnv } from 'vite';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0', '10.0.2.2']);

const parseModeArg = (argv) => {
  const index = argv.indexOf('--mode');
  if (index >= 0 && argv[index + 1]) {
    return argv[index + 1];
  }
  return '';
};

const mode = parseModeArg(process.argv.slice(2));
if (!mode) {
  console.error('Missing --mode argument for verify-env.mjs');
  process.exit(1);
}

const loaded = loadEnv(mode, process.cwd(), 'VITE_');
const rawApiUrl = (loaded.VITE_API_URL ?? process.env.VITE_API_URL ?? '').trim();

if (!rawApiUrl) {
  console.error(
    `[verify-env] Missing VITE_API_URL for mode "${mode}". Set it before building native bundles.`
  );
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(rawApiUrl);
} catch {
  console.error(`[verify-env] Invalid VITE_API_URL "${rawApiUrl}" for mode "${mode}".`);
  process.exit(1);
}

const hostname = parsedUrl.hostname.toLowerCase();
if (LOCAL_HOSTNAMES.has(hostname)) {
  console.error(
    `[verify-env] Refusing native "${mode}" build with local VITE_API_URL host "${hostname}".`
  );
  process.exit(1);
}

if (mode === 'native-production' && parsedUrl.protocol !== 'https:') {
  console.error(
    `[verify-env] Refusing native-production build without https VITE_API_URL (got "${parsedUrl.protocol}").`
  );
  process.exit(1);
}
