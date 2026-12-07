import net from 'node:net';
import env from '../config/env.js';
import logger from '../lib/logger.js';

// Optional ClamAV hook. With CLAMAV_HOST set, every upload is streamed to
// clamd using the INSTREAM command before it is stored. Without it, this is
// a no-op and only the magic-byte checks apply.
export const scannerEnabled = Boolean(env.CLAMAV_HOST);

export function scanBuffer(buffer, { timeoutMs = 15_000 } = {}) {
  if (!scannerEnabled) return Promise.resolve({ clean: true, skipped: true });

  return new Promise((resolve, reject) => {
    const socket = net.connect(env.CLAMAV_PORT, env.CLAMAV_HOST);
    let reply = '';
    socket.setTimeout(timeoutMs);

    socket.on('connect', () => {
      socket.write('zINSTREAM\0');
      const CHUNK = 64 * 1024;
      for (let i = 0; i < buffer.length; i += CHUNK) {
        const chunk = buffer.subarray(i, i + CHUNK);
        const size = Buffer.alloc(4);
        size.writeUInt32BE(chunk.length);
        socket.write(size);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4)); // zero-length chunk ends the stream
    });
    socket.on('data', (d) => {
      reply += d.toString();
    });
    socket.on('end', () => {
      const text = reply.replace(/\0/g, '').trim();
      if (text.endsWith('OK')) return resolve({ clean: true });
      if (text.includes('FOUND'))
        return resolve({ clean: false, signature: text.split(':').pop().replace('FOUND', '').trim() });
      reject(new Error(`Unexpected clamd reply: ${text}`));
    });
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('clamd timed out'));
    });
    socket.on('error', (err) => {
      logger.error('ClamAV connection failed', { err });
      reject(err);
    });
  });
}
