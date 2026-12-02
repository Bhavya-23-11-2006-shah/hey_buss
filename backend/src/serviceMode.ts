type ServiceEnvironment = {
  NODE_ENV?: string;
  SERVICE_MODE?: string;
};

/** Demo fixtures require explicit opt-in and never represent live transit. */
export function isSampleServiceMode(env: ServiceEnvironment = process.env): boolean {
  return env.SERVICE_MODE === 'demo';
}

export function getServiceModeStatus(env: ServiceEnvironment = process.env) {
  return isSampleServiceMode(env)
    ? { mode: 'sample' as const, transitAvailable: false, bookingAvailable: false, alertsAvailable: false }
    : { mode: 'unavailable' as const, transitAvailable: false, bookingAvailable: false, alertsAvailable: false };
}
