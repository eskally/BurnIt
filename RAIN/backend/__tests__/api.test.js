// Integracijski testi API-ja (potrebuje MongoDB; ORV je simuliran)
process.env.JWT_SECRET = 'test-secret';
process.env.REQUIRE_FACE_2FA = 'true';
const MONGO = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/BurnItTest';

jest.mock('../services/orvClient', () => ({
  enroll: jest.fn(async () => ({ status: 200, body: { success: true, message: 'ok', embeddings: [[1, 0], [0.9, 0.1], [0.95, 0.05]], consistency: 0.9 } })),
  verify: jest.fn(async () => ({ status: 200, body: { success: true, score: 0.8, code: 'ok' } })),
  analyze: jest.fn(),
}));

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const orv = require('../services/orvClient');

const img = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);

beforeAll(async () => {
  await mongoose.connect(MONGO);
  await mongoose.connection.db.dropDatabase();
});
afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.connection.close();
});

let mobileToken;

describe('registracija in prijava', () => {
  it('registrira uporabnika (mobile dobi žeton)', async () => {
    const res = await request(app).post('/api/users/register').send({ name: 'Ana', email: 'ana@test.si', password: 'geslo123', client: 'mobile' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.faceEnrolled).toBe(false);
    mobileToken = res.body.token;
  });

  it('zavrne podvojen email', async () => {
    const res = await request(app).post('/api/users/register').send({ name: 'Ana', email: 'ANA@test.si', password: 'geslo123' });
    expect(res.status).toBe(400);
  });

  it('spletna prijava brez Face ID vrne FACE_NOT_ENROLLED', async () => {
    const res = await request(app).post('/api/users/login').send({ email: 'ana@test.si', password: 'geslo123' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FACE_NOT_ENROLLED');
  });

  it('napačno geslo', async () => {
    const res = await request(app).post('/api/users/login').send({ email: 'ana@test.si', password: 'narobe' });
    expect(res.status).toBe(401);
  });
});

describe('Face ID 2FA tok', () => {
  it('vpiše Face ID', async () => {
    const res = await request(app).post('/api/face/enroll').set('Authorization', `Bearer ${mobileToken}`)
      .attach('images', img, 'a.jpg').attach('images', img, 'b.jpg').attach('images', img, 'c.jpg');
    expect(res.status).toBe(200);
    const status = await request(app).get('/api/face/status').set('Authorization', `Bearer ${mobileToken}`);
    expect(status.body).toMatchObject({ enrolled: true, samples: 3 });
  });

  it('spletna prijava → potrditev z obrazom → žeton', async () => {
    const login = await request(app).post('/api/users/login').send({ email: 'ana@test.si', password: 'geslo123' });
    expect(login.status).toBe(202);
    expect(login.body.token).toBeUndefined();
    const { sessionToken, pollSecret } = login.body;

    const wrongSecret = await request(app).get(`/api/2fa/status?token=${sessionToken}&secret=x`);
    expect(wrongSecret.status).toBe(404);

    const pending = await request(app).get('/api/2fa/pending').set('Authorization', `Bearer ${mobileToken}`);
    expect(pending.body.pending).toBe(true);
    expect(pending.body.sessionToken).toBe(sessionToken);

    const verify = await request(app).post('/api/face/verify').set('Authorization', `Bearer ${mobileToken}`)
      .field('sessionToken', sessionToken).attach('images', img, 'f.jpg').attach('images', img, 't.jpg');
    expect(verify.status).toBe(200);
    expect(orv.verify).toHaveBeenCalled();

    const st = await request(app).get(`/api/2fa/status?token=${sessionToken}&secret=${pollSecret}`);
    expect(st.body.status).toBe('verified');
    expect(st.body.token).toBeTruthy();

    // žeton se izda samo enkrat
    const again = await request(app).get(`/api/2fa/status?token=${sessionToken}&secret=${pollSecret}`);
    expect(again.body.token).toBeUndefined();
  });

  it('neuspešno ujemanje obraza ne potrdi seje; zavrnitev deluje', async () => {
    orv.verify.mockResolvedValueOnce({ status: 403, body: { success: false, message: 'Ne ujema', code: 'no_match', score: 0.2 } });
    const login = await request(app).post('/api/users/login').send({ email: 'ana@test.si', password: 'geslo123' });
    const { sessionToken, pollSecret } = login.body;
    const verify = await request(app).post('/api/face/verify').set('Authorization', `Bearer ${mobileToken}`)
      .field('sessionToken', sessionToken).attach('images', img, 'f.jpg').attach('images', img, 't.jpg');
    expect(verify.status).toBe(403);
    expect(verify.body.attemptsLeft).toBe(4);
    await request(app).post('/api/2fa/reject').set('Authorization', `Bearer ${mobileToken}`).send({ sessionToken });
    const st = await request(app).get(`/api/2fa/status?token=${sessionToken}&secret=${pollSecret}`);
    expect(st.body.status).toBe('rejected');
  });
});

describe('vadbe in statistika', () => {
  it('shrani vadbo idempotentno (clientId)', async () => {
    const w = { clientId: 'abc-1', type: 'run', duration: 1800, distance: 5.2, steps: 6000, calories: 400, route: [{ lat: 46.55, lon: 15.64 }] };
    const a = await request(app).post('/api/workouts').set('Authorization', `Bearer ${mobileToken}`).send(w);
    const b = await request(app).post('/api/workouts').set('Authorization', `Bearer ${mobileToken}`).send(w);
    expect(a.status).toBe(201);
    expect(b.body.duplicate).toBe(true);
    const list = await request(app).get('/api/workouts').set('Authorization', `Bearer ${mobileToken}`);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].pace).toBeCloseTo(30 / 5.2, 2);
  });

  it('shrani korake pri GPS točkah', async () => {
    const route = [{ lat: 46.55, lon: 15.64, steps: 0 }, { lat: 46.551, lon: 15.641, steps: 12 }, { lat: 46.552, lon: 15.642 }];
    const res = await request(app).post('/api/workouts').set('Authorization', `Bearer ${mobileToken}`).send({ clientId: 'koraki-1', route });
    expect(res.status).toBe(201);
    expect(res.body.workout.route.map((p) => p.steps)).toEqual([0, 12, undefined]);
    await request(app).delete(`/api/workouts/${res.body.workout._id}`).set('Authorization', `Bearer ${mobileToken}`);
  });

  it('vrne statistiko', async () => {
    const res = await request(app).get('/api/workouts/stats?days=7').set('Authorization', `Bearer ${mobileToken}`);
    expect(res.status).toBe(200);
    expect(res.body.daily).toHaveLength(7);
    expect(res.body.totals.distance).toBeCloseTo(5.2);
    expect(res.body.streak.current).toBe(1);
    expect(res.body.records.fastestPace.value).toBeCloseTo(30 / 5.2, 2);
  });
});
