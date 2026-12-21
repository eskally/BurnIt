// Pošiljanje vadb: HTTP (zanesljivo) + MQTT (za sprotni prenos). Če ni povezave,
// vadbo shranimo v čakalno vrsto in jo pošljemo kasneje. clientId prepreči podvajanje.
import { api } from '../lib/api';
import { store } from '../lib/storage';
import { connectMQTT, publishMQTT } from './mqttService';
import { secure } from '../lib/storage';

const QUEUE_KEY = 'burnit_pending_workouts';

export async function saveWorkout(workout, userId) {
  // 1) MQTT – poslušalec ga posreduje backendu
  try {
    const token = await secure.get('burnit_token');
    if (await connectMQTT(userId)) publishMQTT('burnit/workout/data', { token, ...workout });
  } catch {
    /* MQTT ni obvezen */
  }
  // 2) HTTP – zagotovi, da je vadba zagotovo shranjena
  try {
    const res = await api.post('/api/workouts', workout);
    return { saved: true, workout: res.workout };
  } catch (e) {
    const queue = await store.getJSON(QUEUE_KEY, []);
    await store.setJSON(QUEUE_KEY, [...queue.filter((w) => w.clientId !== workout.clientId), workout]);
    return { saved: false, queued: true, error: e.message };
  }
}

export async function flushQueue() {
  const queue = await store.getJSON(QUEUE_KEY, []);
  if (!queue.length) return 0;
  const left = [];
  for (const w of queue) {
    try { await api.post('/api/workouts', w); } catch { left.push(w); }
  }
  await store.setJSON(QUEUE_KEY, left);
  return queue.length - left.length;
}

export const pendingCount = async () => (await store.getJSON(QUEUE_KEY, [])).length;
