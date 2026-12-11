export const logSecurityEvent = (event, details = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    event,
    ...details,
  };
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[SECURITY AUDIT] ${JSON.stringify(entry)}`);
  }
};
