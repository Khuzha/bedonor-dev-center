const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const hostnameOf = (hostHeader: string): string => {
  try {
    return new URL(`http://${hostHeader}`).hostname;
  } catch {
    return '';
  }
};

/** Blocks DNS rebinding (Host) and cross-site requests (Origin): these endpoints run commands. */
export function isLocalRequest(headers: Pick<Headers, 'get'>): boolean {
  const host = headers.get('host');
  if (!host || !LOCAL_HOSTS.has(hostnameOf(host))) return false;
  const origin = headers.get('origin');
  if (!origin) return true;
  try {
    return LOCAL_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}
