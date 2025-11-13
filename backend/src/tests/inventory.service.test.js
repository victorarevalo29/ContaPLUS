import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { calculateKardex } from '../services/inventory.service.js';
import { InventoryItem } from '../models/inventoryItem.model.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';

describe('calculateKardex service', () => {
  let mongoServer;
  let companyId;

  const baseDate = new Date('2024-01-01T00:00:00.000Z');
  const fixtureMovements = [
    {
      date: baseDate,
      type: 'purchase',
      reference: 'PO-1',
      quantityIn: 10,
      quantityOut: 0,
      unitCost: 5,
      balanceQty: 10,
      balanceCost: 50
    },
    {
      date: new Date('2024-01-02T00:00:00.000Z'),
      type: 'purchase',
      reference: 'PO-2',
      quantityIn: 5,
      quantityOut: 0,
      unitCost: 6,
      balanceQty: 15,
      balanceCost: 80
    },
    {
      date: new Date('2024-01-03T00:00:00.000Z'),
      type: 'sale',
      reference: 'SO-1',
      quantityIn: 0,
      quantityOut: 8,
      unitCost: 0,
      balanceQty: 7,
      balanceCost: 0
    },
    {
      date: new Date('2024-01-04T00:00:00.000Z'),
      type: 'sale',
      reference: 'SO-2',
      quantityIn: 0,
      quantityOut: 3,
      unitCost: 0,
      balanceQty: 4,
      balanceCost: 0
    },
    {
      date: new Date('2024-01-05T00:00:00.000Z'),
      type: 'adjustment',
      reference: 'RT-1',
      quantityIn: 2,
      quantityOut: 0,
      unitCost: 5,
      balanceQty: 6,
      balanceCost: 30
    },
    {
      date: new Date('2024-01-06T00:00:00.000Z'),
      type: 'sale',
      reference: 'SO-3',
      quantityIn: 0,
      quantityOut: 8,
      unitCost: 0,
      balanceQty: -2,
      balanceCost: 0
    }
  ];

  const createItem = async () => {
    const item = await InventoryItem.create({
      companyId,
      sku: 'SKU-1',
      name: 'Producto de prueba',
      unit: 'UND',
      cost: 0,
      price: 0,
      stockQty: 0,
      kardexMovements: fixtureMovements
    });
    return item;
  };

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.5' }
    });

    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await connectDatabase(uri);
    companyId = new mongoose.Types.ObjectId();
  });

  afterEach(async () => {
    await InventoryItem.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) await mongoServer.stop();
    await mongoose.disconnect();
  });

  it('calculates FIFO (PEPS) running quantities and valuations', async () => {
    const item = await createItem();
    const movements = await calculateKardex({
      companyId,
      itemId: item._id,
      method: 'PEPS'
    });

    expect(movements).toHaveLength(6);
    expect(movements[2].runningQty).toBeCloseTo(7, 4);
    expect(movements[2].runningValuation).toBeCloseTo(40, 4);
    expect(movements[5].runningQty).toBeCloseTo(-2, 4);
    expect(movements[5].runningValuation).toBeCloseTo(-10, 4);
    expect(movements[5]).toHaveProperty('warning', 'Saldo negativo');
    expect(movements[5].unitCost).toBeCloseTo(5.5, 4);
  });

  it('calculates LIFO (UEPS) running quantities and valuations', async () => {
    const item = await createItem();
    const movements = await calculateKardex({
      companyId,
      itemId: item._id,
      method: 'UEPS'
    });

    expect(movements).toHaveLength(6);
    expect(movements[2].runningQty).toBeCloseTo(7, 4);
    expect(movements[2].runningValuation).toBeCloseTo(35, 4);
    expect(movements[5].runningQty).toBeCloseTo(-2, 4);
    expect(movements[5].runningValuation).toBeCloseTo(-10, 4);
    expect(movements[5]).toHaveProperty('warning', 'Saldo negativo');
    expect(movements[5].unitCost).toBeCloseTo(5, 4);
  });

  it('calculates weighted average (PROMEDIO) running quantities and valuations', async () => {
    const item = await createItem();
    const movements = await calculateKardex({
      companyId,
      itemId: item._id,
      method: 'PROMEDIO'
    });

    expect(movements).toHaveLength(6);
    expect(movements[2].runningQty).toBeCloseTo(7, 4);
    expect(movements[2].runningValuation).toBeCloseTo(37.3333, 3);
    expect(movements[4].runningQty).toBeCloseTo(6, 4);
    expect(movements[4].runningValuation).toBeCloseTo(31.3333, 3);
    expect(movements[5].runningQty).toBeCloseTo(-2, 4);
    expect(movements[5].runningValuation).toBeCloseTo(-10.4444, 3);
    expect(movements[5]).toHaveProperty('warning', 'Saldo negativo');
    expect(movements[5].unitCost).toBeCloseTo(5.2222, 3);
  });
});
