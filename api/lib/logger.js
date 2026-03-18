/**
 * Structured request logging for API handlers.
 * Logs requestId, method, path, durationMs, status, and message as key=value (or JSON in production).
 */

function shortId() {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * Log a completed request. Call at end of each handler with duration and outcome.
 * @param {object} req - Vercel request (req.method, req.url)
 * @param {number} durationMs - Elapsed time in milliseconds
 * @param {number} status - HTTP status code
 * @param {string} [message] - Optional message (e.g. "ok", "error")
 */
function logRequest(req, durationMs, status, message = '') {
  const requestId = req.requestId || shortId();
  const method = req.method || 'GET';
  const path = (req.url && new URL(req.url, 'http://localhost').pathname) || req.path || '/';
  const log = {
    requestId,
    method,
    path,
    durationMs: Math.round(durationMs),
    status,
    ...(message && { message }),
  };
  const line = Object.entries(log)
    .map(([k, v]) => `${k}=${typeof v === 'string' && v.includes(' ') ? `"${v}"` : v}`)
    .join(' ');
  console.log(line);
}

/**
 * Attach a requestId to the request. Call at the start of each handler.
 * @param {object} req - Vercel request
 * @returns {string} requestId
 */
function attachRequestId(req) {
  const requestId = (req.headers && (req.headers['x-request-id'] || req.headers['x-vercel-id'])) || shortId();
  req.requestId = requestId;
  return requestId;
}

module.exports = { logRequest, attachRequestId };
