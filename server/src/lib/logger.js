// Small structured logger. One JSON object per line in production (easy to
// ship to Loki/Datadog/CloudWatch), readable lines in development.
const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

const env = process.env.NODE_ENV;
const isProd = env === 'production';
const silent = env === 'test';
const threshold = LEVELS[process.env.LOG_LEVEL] ?? (isProd ? LEVELS.info : LEVELS.debug);

// Anything that smells like a credential never makes it into a log line.
const SENSITIVE = /pass(word)?|token|secret|authorization|cookie|code|otp|key/i;

function redact(value, depth = 0) {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, ...(isProd ? {} : { stack: value.stack }) };
  }
  if (!value || typeof value !== 'object' || depth > 4) return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, SENSITIVE.test(k) ? '[redacted]' : redact(v, depth + 1)]),
  );
}

function write(level, msg, meta) {
  if (silent || LEVELS[level] > threshold) return;
  const out = level === 'error' || level === 'warn' ? process.stderr : process.stdout;
  const fields = meta === undefined ? undefined : redact(meta instanceof Error ? { err: meta } : meta);

  if (isProd) {
    out.write(`${JSON.stringify({ level, time: new Date().toISOString(), msg, ...fields })}\n`);
    return;
  }
  const extra = fields ? ` ${JSON.stringify(fields)}` : '';
  out.write(`${new Date().toISOString().slice(11, 19)} ${level.toUpperCase().padEnd(5)} ${msg}${extra}\n`);
}

export default {
  error: (msg, meta) => write('error', msg, meta),
  warn: (msg, meta) => write('warn', msg, meta),
  info: (msg, meta) => write('info', msg, meta),
  debug: (msg, meta) => write('debug', msg, meta),
};
