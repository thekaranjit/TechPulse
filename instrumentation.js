// Starts the in-process scheduler when the Node server boots.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startScheduler } = await import('./lib/ingest');
    startScheduler();
  }
}
