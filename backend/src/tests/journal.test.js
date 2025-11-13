import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { JournalEntry } from '../models/journalEntry.model.js';

const buildAuthorization = (token) => ({ Authorization: `Bearer ${token}` });

describe('Journal entry endpoints', () => {
  let mongoServer;
  let authToken;
  let companyId;
  let accounts;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.5' }
    });

    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await connectDatabase(uri);

    const credentials = {
      name: 'Journal Tester',
      email: `journal${Date.now()}@example.com`,
      password: 'Journal12345',
      companyName: 'Ledger Labs'
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(credentials)
      .expect(201);

    authToken = registerResponse.body.token;
    companyId = registerResponse.body.company.id;

    const accountsResponse = await request(app)
      .get('/api/accounts')
      .set(buildAuthorization(authToken))
      .expect(200);

    accounts = accountsResponse.body;
  });

  beforeEach(async () => {
    await JournalEntry.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) await mongoServer.stop();
    await mongoose.disconnect();
  });

  const resolveAccount = (code) => {
    const account = accounts.find((item) => item.code === code);
    if (!account) {
      throw new Error(`Account with code ${code} was not bootstrapped`);
    }
    return account.id;
  };

  it('rejects creation of unbalanced journal entries', async () => {
    const payload = {
      date: new Date('2024-02-01T00:00:00.000Z').toISOString(),
      description: 'Asiento de prueba no balanceado',
      lines: [
        {
          accountId: resolveAccount('1-001'),
          description: 'Caja',
          debit: 150,
          credit: 0
        },
        {
          accountId: resolveAccount('4-001'),
          description: 'Ventas',
          debit: 0,
          credit: 100
        }
      ]
    };

    const response = await request(app)
      .post('/api/journal')
      .set(buildAuthorization(authToken))
      .send(payload)
      .expect(400);

    expect(response.body).toEqual(
      expect.objectContaining({ message: 'El asiento no está cuadrado' })
    );
    const entries = await JournalEntry.countDocuments({ companyId });
    expect(entries).toBe(0);
  });

  it('accepts balanced journal entries and persists them', async () => {
    const payload = {
      date: new Date('2024-03-01T00:00:00.000Z').toISOString(),
      description: 'Asiento balanceado',
      lines: [
        {
          accountId: resolveAccount('1-001'),
          description: 'Cobro en efectivo',
          debit: 500,
          credit: 0
        },
        {
          accountId: resolveAccount('4-001'),
          description: 'Registro de venta',
          debit: 0,
          credit: 500
        }
      ]
    };

    const response = await request(app)
      .post('/api/journal')
      .set(buildAuthorization(authToken))
      .send(payload)
      .expect(201);

    expect(response.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        posted: false
      })
    );

    const stored = await JournalEntry.findOne({
      _id: response.body.id,
      companyId
    }).lean();

    expect(stored).not.toBeNull();
    expect(stored.lines).toHaveLength(2);
    const totalDebit = stored.lines.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const totalCredit = stored.lines.reduce((sum, line) => sum + Number(line.credit || 0), 0);
    expect(totalDebit).toBeCloseTo(500);
    expect(totalCredit).toBeCloseTo(500);
  });
});
