const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const User = require('../src/models/User');
const { app, request, buildUser, registerUser, auth } = require('./helpers');

const fieldsWithErrors = (res) => res.body.errors.map((e) => e.field);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without the password', async () => {
    const payload = buildUser({ email: 'Alice@Example.com' });

    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ name: payload.name, email: 'alice@example.com' });
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('stores the password hashed', async () => {
    const payload = buildUser();
    await request(app).post('/api/auth/register').send(payload);

    const stored = await User.findOne({ email: payload.email }).select('+password');
    expect(stored.password).not.toBe(payload.password);
    expect(await stored.comparePassword(payload.password)).toBe(true);
  });

  it('rejects missing fields with 400 and field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(fieldsWithErrors(res)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(buildUser({ email: 'not-an-email' }));

    expect(res.status).toBe(400);
    expect(fieldsWithErrors(res)).toEqual(['email']);
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(buildUser({ password: '123' }));

    expect(res.status).toBe(400);
    expect(fieldsWithErrors(res)).toEqual(['password']);
  });

  it('rejects a duplicate email (case-insensitive) with 409', async () => {
    await registerUser({ email: 'dup@example.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .send(buildUser({ email: 'DUP@example.com' }));

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, message: 'Email already registered' });
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with valid credentials', async () => {
    const { credentials } = await registerUser();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe(credentials.email);
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('rejects a wrong password with 401', async () => {
    const { credentials } = await registerUser();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Invalid email or password' });
  });

  it('rejects an unknown email with the same 401 message', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever1' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Invalid email or password' });
  });

  it('rejects missing fields with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(fieldsWithErrors(res)).toEqual(expect.arrayContaining(['email', 'password']));
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const { token, user } = await registerUser();

    const res = await request(app).get('/api/auth/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ _id: user._id, email: user.email });
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 for a malformed token', async () => {
    const res = await request(app).get('/api/auth/me').set(auth('not.a.jwt'));

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Invalid token' });
  });

  it('returns 401 for a token signed with another secret', async () => {
    const { user } = await registerUser();
    const forged = jwt.sign({ id: user._id }, 'some-other-secret');

    const res = await request(app).get('/api/auth/me').set(auth(forged));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid token');
  });

  it('returns 401 for an expired token', async () => {
    const { user } = await registerUser();
    const expired = jwt.sign({ id: user._id }, env.JWT_SECRET, { expiresIn: -10 });

    const res = await request(app).get('/api/auth/me').set(auth(expired));

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Token expired');
  });

  it('returns 401 when the user no longer exists', async () => {
    const { token, user } = await registerUser();
    await User.findByIdAndDelete(user._id);

    const res = await request(app).get('/api/auth/me').set(auth(token));

    expect(res.status).toBe(401);
  });
});
