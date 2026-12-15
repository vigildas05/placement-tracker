const request = require('supertest');
const app = require('../src/app');

let userCounter = 0;

const buildUser = (overrides = {}) => {
  userCounter += 1;
  return {
    name: `Test User ${userCounter}`,
    email: `user${userCounter}@example.com`,
    password: 'secret123',
    ...overrides,
  };
};

// Registers a fresh user and returns { token, user, credentials }.
const registerUser = async (overrides = {}) => {
  const credentials = buildUser(overrides);
  const res = await request(app).post('/api/auth/register').send(credentials);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.data.token, user: res.body.data.user, credentials };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createApplication = async (token, overrides = {}) => {
  const res = await request(app)
    .post('/api/applications')
    .set(auth(token))
    .send({ company: 'Acme', role: 'SDE Intern', ...overrides });
  if (res.status !== 201) {
    throw new Error(`createApplication failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
};

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

module.exports = { app, request, buildUser, registerUser, auth, createApplication, daysFromNow };
