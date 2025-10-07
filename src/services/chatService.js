// Prefer env var, fallback to localhost:8000 which is the common dev API address.
const BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

const START_URL = BASE.replace(/\/$/, '') + '/start';
const CHAT_URL = BASE.replace(/\/$/, '') + '/chat';
const HEALTH_URL = BASE.replace(/\/$/, '') + '/health';

export async function healthCheck() {
  const res = await fetch(HEALTH_URL);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function startConversation() {
  const res = await fetch(START_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Start conversation failed: ${text}`);
  }
  return res.json();
}

export async function sendChatMessage({ message, context }) {
  const res = await fetch(CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, context }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Chat request failed: ${text}`);
  }
  return res.json();
}