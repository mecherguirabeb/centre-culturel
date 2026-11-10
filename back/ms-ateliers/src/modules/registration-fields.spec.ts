import { describe, expect, it } from 'vitest';
import { EventService } from './event/event.service.js';
import { WorkshopService } from './workshop/workshop.service.js';

describe('registration payload fields', () => {
  it('stores workshop registration fields from the inscription form', async () => {
    const service = new WorkshopService();

    const result = await service.register(1, {
      lastName: 'Ben Ali',
      firstName: 'Sara',
      phone: '+216 99 111 222',
      parentName: 'Karim Ben Ali',
      address: 'Jarzouna',
      age: 8,
      email: 'sara@example.com',
    });

    expect(result.registration).toMatchObject({
      lastName: 'Ben Ali',
      firstName: 'Sara',
      phone: '+216 99 111 222',
      parentName: 'Karim Ben Ali',
      address: 'Jarzouna',
      age: 8,
      email: 'sara@example.com',
    });
  });

  it('stores event registration fields from the inscription form', async () => {
    const service = new EventService();

    const result = await service.register(1, {
      lastName: 'Trabelsi',
      firstName: 'Nour',
      phone: '+216 55 123 456',
      parentName: 'Hassen Trabelsi',
      address: 'Sousse',
      age: 12,
      email: 'nour@example.com',
      placeCount: 2,
    });

    expect(result.registration).toMatchObject({
      lastName: 'Trabelsi',
      firstName: 'Nour',
      phone: '+216 55 123 456',
      parentName: 'Hassen Trabelsi',
      address: 'Sousse',
      age: 12,
      email: 'nour@example.com',
      placeCount: 2,
    });
  });
});
