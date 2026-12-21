// Odjemalec za ORV Face ID API (Python). Slike posreduje naprej kot multipart.
const { orvUrl, orvKey } = require('../config');

async function callOrv(path, files, fields = {}) {
  const form = new FormData();
  files.forEach((f, i) => {
    form.append('images', new Blob([f.buffer], { type: f.mimetype || 'image/jpeg' }), f.originalname || `face_${i}.jpg`);
  });
  Object.entries(fields).forEach(([k, v]) => form.append(k, typeof v === 'string' ? v : JSON.stringify(v)));

  let res;
  try {
    res = await fetch(`${orvUrl}${path}`, {
      method: 'POST',
      body: form,
      headers: orvKey ? { 'X-Internal-Key': orvKey } : {},
      signal: AbortSignal.timeout(30000),
    });
  } catch (err) {
    const e = new Error('Storitev za prepoznavo obraza ni dosegljiva.');
    e.status = 503;
    throw e;
  }
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

exports.enroll = (files) => callOrv('/api/orv/enroll', files);
exports.verify = (files, references) => callOrv('/api/orv/verify', files, { references });
exports.analyze = (files) => callOrv('/api/orv/analyze', files);
