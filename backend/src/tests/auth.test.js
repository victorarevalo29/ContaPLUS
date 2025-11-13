import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';

describe('Auth endpoints', () => {
  let mongoServer;
  const credentials = {
    name: 'Test User',
    email: `user${Date.now()}@example.com`,
    password: 'StrongPass123',
    companyName: 'Test Company'
  };

  let registerResponse;
  let authToken;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.5' }
    });
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await connectDatabase(uri);
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) await mongoServer.stop();
    await mongoose.disconnect();
  });

  it('registers a new company and admin user', async () => {
    registerResponse = await request(app)
      .post('/api/auth/register')
      .send(credentials)
      .expect(201);

    expect(registerResponse.body).toHaveProperty('token');
    expect(registerResponse.body.user).toMatchObject({
      name: credentials.name,
      email: credentials.email,
      role: 'Administrador'
    });
    expect(registerResponse.body.company).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: credentials.companyName,
        vatPercentage: expect.any(Number)
      })
    );

    authToken = registerResponse.body.token;
  });

  it('logs in with existing credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: credentials.email,
        password: credentials.password,
        companyId: registerResponse.body.company.id
      })
      .expect(200);

    expect(response.body).toHaveProperty('token');
    expect(response.body.user.email).toBe(credentials.email);
    expect(response.body.company.id).toBe(registerResponse.body.company.id);

    authToken = response.body.token;
  });

  it('returns the authenticated profile with /auth/me', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);

    expect(response.body.user).toMatchObject({
      email: credentials.email,
      role: 'Administrador'
    });
    expect(response.body.company).toEqual(
      expect.objectContaining({ id: registerResponse.body.company.id })
    );
  });

  it('rejects login attempts with incorrect credentials', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({
        email: credentials.email,
        password: 'WrongPassword123',
        companyId: registerResponse.body.company.id
      })
      .expect(401);
  });
});
