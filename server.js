// Entry point for hosts that expect server.js in the project root (Hostinger).
// CommonJS on purpose: some process managers load the entry file with require(),
// which cannot load ES modules on Node 18. The real server (ES modules, built by
// `npm run build` into server-dist/) is loaded with a dynamic import().
import('./server-dist/server/index.js').catch((err) => {
  console.error('ProjectX failed to start:', err);
  process.exit(1);
});
