const request = require('supertest');
const mongoose = require('mongoose');
const app = require('./server'); 
const User = require('./models/User');

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.connection.close();
});

describe('User Registration', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        name: 'Test User',
        email: 'testuser@example.com',
        password: 'testpass123'
      });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('user');
    expect(res.body.user).toHaveProperty('email', 'testuser@example.com');
  });

  it('should not register user with existing email', async () => {
    await User.create({ name: 'Test User', email: 'dupe@example.com', password: 'testpass123' });
    const res = await request(app)
      .post('/api/users/register')
      .send({
        name: 'Test User 2',
        email: 'dupe@example.com',
        password: 'testpass123'
      });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('message');
  });
});

test('hello world!', () => {
	assert.strictEqual(1 + 1, 2);
});