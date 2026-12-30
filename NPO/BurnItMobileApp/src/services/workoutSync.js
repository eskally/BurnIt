// Pošiljanje vadb: HTTP (zanesljivo) + MQTT (za sprotni prenos). Če ni povezave,
// vadbo shranimo v čakalno vrsto in jo pošljemo kasneje. clientId prepreči podvajanje.
import { api } from '../lib/api';
import { store } from '../lib/storage';
import { connectMQTT, publishMQTT } from './mqttService';
import { secure } from '../lib/storage';

const QUEUE_KEY = 'burnit_pending_workouts';

const removeFromQueue = async (ids) => {
  // vrsto vsakic preberemo znova, ker se je medtem lahko dodala nova vadba
  const queue = await store.getJSON(QUEUE_KEY, []);
  await store.setJSON(QUEUE_KEY, queue.filter((w) => !ids.includes(w.clientId)));
};

export async function saveWorkout(workout, userId) {
  // 0) najprej na telefon, da se vadba ne izgubi, ce se aplikacija med posiljanjem zapre
  const queue = await store.getJSON(QUEUE_KEY, []);
  await store.setJSON(QUEUE_KEY, [...queue.filter((w) => w.clientId !== workout.clientId), workout]);
  // 1) MQTT – poslušalec ga posreduje backendu
  try {
    const token = await secure.get('burnit_token');
    if (await connectMQTT(userId)) publishMQTT('burnit/workout/data', { token, ...workout });
  } catch {
    /* MQTT ni obvezen */
  }
  // 2) HTTP – ko strežnik vadbo potrdi, jo odstranimo iz vrste
  try {
    const res = await api.post('/api/workouts', workout);
    await removeFromQueue([workout.clientId]);
    return { saved: true, workout: res.workout };
  } catch (e) {
    return { saved: false, queued: true, error: e.message };
  }
}

export async function flushQueue() {
  const queue = await store.getJSON(QUEUE_KEY, []);
  if (!queue.length) return 0;
  const sent = [];
  for (const w of queue) {
    try { await api.post('/api/workouts', w); sent.push(w.clientId); } catch { /* ostane v vrsti */ }
  }
  await removeFromQueue(sent);
  return sent.length;
}

export const pendingCount = async () => (await store.getJSON(QUEUE_KEY, [])).length;
