/**
 * Speech-to-text through whisper.3speak.tv, like snapie-io's
 * `lib/whisper/client.ts`. snapie.io gives a signed-in Hive user a short-lived
 * token (its secret key never reaches the app) and the audio goes straight to
 * the service.
 */
import { clearPointsAuthToken, getPointsAuthToken } from './pointsAuthService';

const TOKEN_URL = 'https://snapie.io/api/whisper-token';
const TRANSCRIBE_URL = 'https://whisper.3speak.tv/v1/audio/transcriptions';
const TOKEN_TIMEOUT_MS = 20_000;
/** Covers upload, queue and processing. A 45 s piece normally takes 5–15 s. */
const TRANSCRIBE_TIMEOUT_MS = 90_000;
const MAX_ATTEMPTS = 4;
const RETRY_DELAY_MS = 3000;

/** Names and jargon the model should spell correctly. */
const VOCABULARY = 'Snapie, Hive, HBD, Hive Power, 3Speak, PeakD, Ecency, Keychain, upvote, reblog';

/** An error whose message can be shown to the user. */
export class WhisperError extends Error {}

/** Thrown when the caller cancelled: nobody is waiting for the result. */
export class WhisperCancelledError extends Error {}

interface CachedToken {
  username: string;
  token: string;
  expiresAt: number;
}

interface Reply {
  status: number;
  ok: boolean;
  /** The decoded JSON body, or null if there was none or it couldn't be read. */
  body: Record<string, unknown> | null;
}

let cached: CachedToken | null = null;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : null;

/** The service's own explanation of a failure, if it gave one. */
function errorMessage(body: Record<string, unknown> | null): string | null {
  const error = body?.error;
  if (typeof error === 'string') return error;
  const message = asRecord(error)?.message;
  return typeof message === 'string' ? message : null;
}

function throwIfCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) throw new WhisperCancelledError('Cancelled');
}

/** Waits, unless cancelled first. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new WhisperCancelledError('Cancelled'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** fetch and read the JSON body, with one timeout over both. */
async function request(url: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal): Promise<Reply> {
  throwIfCancelled(signal);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const cancel = (): void => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, ok: res.ok, body: asRecord(body) };
  } catch {
    throwIfCancelled(signal);
    throw new WhisperError(
      controller.signal.aborted
        ? 'Dictation took too long. Please try again.'
        : "Couldn't reach the dictation service. Check your connection."
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

async function getToken(username: string, signal?: AbortSignal): Promise<string> {
  if (cached?.username === username && cached.expiresAt - 30 > Date.now() / 1000) return cached.token;

  for (let attempt = 0; ; attempt++) {
    const session = await getPointsAuthToken();
    throwIfCancelled(signal);
    if (!session) throw new WhisperError("Couldn't sign in to the dictation service. Please try again.");
    const { status, ok, body } = await request(
      TOKEN_URL,
      { method: 'POST', headers: { Authorization: `Bearer ${session}` } },
      TOKEN_TIMEOUT_MS,
      signal
    );
    if (ok && typeof body?.token === 'string' && body.token) {
      cached = { username, token: body.token, expiresAt: Number(body.expires_at) || 0 };
      return body.token;
    }
    // The saved Snapie session was rejected: sign in again, once.
    if (status === 401 && attempt === 0) {
      await clearPointsAuthToken();
      continue;
    }
    throw new WhisperError(errorMessage(body) ?? "Couldn't start dictation.");
  }
}

/** Fetch a token while the user talks, so the upload doesn't wait for it. */
export function warmWhisperToken(username: string): void {
  getToken(username).catch(() => {});
}

/**
 * The text spoken in an .m4a recording; '' when nothing was said. Cancelling
 * `signal` stops it, including uploads and waits between retries, and throws
 * WhisperCancelledError.
 */
export async function transcribe(username: string, uri: string, signal?: AbortSignal): Promise<string> {
  let tokenRetried = false;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const token = await getToken(username, signal);
    const form = new FormData();
    form.append('file', { uri, type: 'audio/mp4', name: 'dictation.m4a' } as unknown as Blob);
    form.append('response_format', 'json');
    form.append('prompt', VOCABULARY);

    const { status, ok, body } = await request(
      TRANSCRIBE_URL,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form },
      TRANSCRIBE_TIMEOUT_MS,
      signal
    );
    if (ok) {
      // A reply cut off or garbled on the way isn't silence: keep the error
      // visible rather than losing what was said without a word.
      if (typeof body?.text !== 'string') throw new WhisperError('Dictation failed. Please try again.');
      return body.text.trim();
    }
    if (status === 401 && !tokenRetried) {
      tokenRetried = true;
      cached = null;
      continue;
    }
    if (status === 429 || status === 503) {
      if (attempt < MAX_ATTEMPTS - 1) await sleep(RETRY_DELAY_MS * (attempt + 1), signal);
      continue;
    }
    throw new WhisperError(errorMessage(body) ?? `Dictation failed (error ${status}).`);
  }
  throw new WhisperError('Dictation is busy right now. Try again in a minute.');
}

/** Test hook: forget the cached token. */
export function resetWhisperToken(): void {
  cached = null;
}
