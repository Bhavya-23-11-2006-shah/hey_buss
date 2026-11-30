type ServiceEnvironment = {
  NODE_ENV?: string;
  SERVICE_MODE?: string;
};

/** Sample transit fixtures are never available in a production runtime. */
export function isSampleServiceMode(env: ServiceEnvironment = process.env): boolean {
  return env.NODE_ENV !== 'production' && env.SERVICE_MODE === 'demo';
}

export function getServiceModeStatus(env: ServiceEnvironment = process.env) {
  return isSampleServiceMode(env)
    ? { mode: 'sample' as const, transitAvailable: false, bookingAvailable: false, alertsAvailable: false }
    : { mode: 'unavailable' as const, transitAvailable: false, bookingAvailable: false, alertsAvailable: false };
}
