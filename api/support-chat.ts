import type { IncomingMessage, ServerResponse } from 'http';
import { streamSupportChatResponse } from '../server/openrouterSupport';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(data: unknown): void;
}

async function parseJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (req.body.length > 131072) return null;
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }

  return await new Promise((resolve) => {
    let settled = false;
    let raw = '';

    const finish = (value: unknown) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      raw += chunk.toString('utf8');
      if (raw.length > 131072) {
        req.destroy();
        finish(null);
      }
    });
    req.on('end', () => {
      if (!raw) {
        finish(null);
        return;
      }
      try {
        finish(JSON.parse(raw));
      } catch {
        finish(null);
      }
    });
    req.on('error', () => finish(null));
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const body = await parseJsonBody(req);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const originUrl =
    (typeof req.headers.origin === 'string' && req.headers.origin) ||
    (typeof host === 'string' ? `${proto}://${host}` : undefined);

  await streamSupportChatResponse(body, res, originUrl);
}
