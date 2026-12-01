const jwt = require('jsonwebtoken');
const { app, request, registerStudent } = require('./helpers');
const User = require('../src/models/User');

describe('Phase 1 – Health & Auth API', () => {
  test('GET /api/v1/health reports active MongoDB connection', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.db.connected).toBe(true);
    expect(res.body.data.db.state).toBe('connected');
  });

  test('POST /api/v1/auth/register creates student role and ignores role escalation attempt', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Sharma',
      email: 'alice@example.com',
      password: 'Password123',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
    expect(dbUser).toBeTruthy();
    expect(dbUser.role).toBe('student');
    expect(dbUser.passwordHash).not.toBe('Password123');
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);
  });

  test('POST /api/v1/auth/register rejects duplicate email (409) and weak password (422)', async () => {
    await registerStudent({ email: 'dup@example.com' });

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Another',
      email: 'DUP@example.com',
      password: 'Password123',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);

    const weakRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Weak',
      email: 'weak@example.com',
      password: 'onlyletters',
    });
    expect(weakRes.status).toBe(422);
    expect(weakRes.body.errors.some((e) => e.field === 'password')).toBe(true);
  });

  test('POST /api/v1/auth/login succeeds with valid credentials and returns generic error on failure', async () => {
    await registerStudent({ email: 'bob@example.com', password: 'BobPass123' });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'BobPass123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badPass = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword1',
    });
    expect(badPass.status).toBe(401);
    expect(badPass.body.message).toBe('Invalid credentials');

    const badEmail = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'WrongPassword1',
    });
    expect(badEmail.status).toBe(401);
    expect(badEmail.body.message).toBe('Invalid credentials');
  });

  test('GET /api/v1/auth/me enforces JWT authentication, rejects invalid/expired tokens, and honors logout invalidation', async () => {
    const noToken = await request(app).get('/api/v1/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', role: 'student', tv: 0 },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expRes.status).toBe(401);

    const { token } = await registerStudent({ email: 'me@example.com' });
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('me@example.com');

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  test('PUT /api/v1/auth/change-password updates password and invalidates previous token', async () => {
    const { token, credentials } = await registerStudent({
      email: 'pw@example.com',
      password: 'OldPassword1',
    });

    const wrongCur = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'Wrong1234', newPassword: 'NewPassword2' });
    expect(wrongCur.status).toBe(401);

    const changeRes = await request(app)
      .put('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: credentials.password, newPassword: 'NewPassword2' });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.data.token).toBeTruthy();

    const oldTokenCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(oldTokenCheck.status).toBe(401);

    const loginNew = await request(app).post('/api/v1/auth/login').send({
      email: 'pw@example.com',
      password: 'NewPassword2',
    });
    expect(loginNew.status).toBe(200);
  });
});
