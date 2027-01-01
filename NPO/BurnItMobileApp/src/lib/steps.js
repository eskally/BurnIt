// Pri zaklenjenem telefonu iPhone korake sporoci sele ob odklepu, vse naenkrat.
// Zato jih po koncu vadbe preberemo iz zgodovine telefona in zapisemo k pravim tockam.

const SAMPLE_MS = 15000;
const MAX_SAMPLES = 240;

/**
 * segments: [{ from, to }] v ms – deli vadbe brez premorov
 * getSteps(from, to): stevilo korakov med dvema casoma
 * Vrne { route, steps }, kjer ima vsaka tocka korake od zacetka vadbe.
 */
export async function fillSteps(route, segments, getSteps) {
  const samples = []; // { t, steps } – skupno stevilo korakov ob casu t
  let base = 0;
  for (const { from, to } of segments) {
    const every = Math.max(SAMPLE_MS, (to - from) / MAX_SAMPLES);
    const times = [];
    for (let t = from + every; t < to; t += every) times.push(t);
    times.push(to);

    samples.push({ t: from, steps: base });
    let last = 0;
    for (let i = 0; i < times.length; i += 10) {
      const group = times.slice(i, i + 10);
      const counts = await Promise.all(group.map((t) => getSteps(from, t)));
      counts.forEach((n, j) => {
        last = Math.max(last, n);
        samples.push({ t: group[j], steps: base + last });
      });
    }
    base += last;
  }

  let i = 0;
  const filled = route.map((p) => {
    const t = Date.parse(p.timestamp);
    while (i < samples.length - 2 && samples[i + 1].t <= t) i += 1;
    const a = samples[i];
    const b = samples[i + 1];
    const share = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
    return { ...p, steps: Math.round(a.steps + (b.steps - a.steps) * share) };
  });
  return { route: filled, steps: base };
}
