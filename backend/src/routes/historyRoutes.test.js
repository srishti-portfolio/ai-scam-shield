import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp, signUp } from '../../test/fakes.js';

describe('/api/history', () => {
  let context;
  let asha;
  let ravi;

  const as = (token) => ({ Authorization: `Bearer ${token}` });

  beforeEach(async () => {
    context = buildTestApp();
    asha = await signUp(request(context.app));
    ravi = await signUp(request(context.app), { name: 'Ravi', email: 'ravi@example.com' });

    await context.history.add({ userId: asha.user.id, kind: 'email', input: 'e1', result: {} });
    await context.history.add({
      userId: asha.user.id,
      kind: 'assistant',
      input: 'q1',
      result: { answer: 'a' },
    });
    await context.history.add({ userId: ravi.user.id, kind: 'link', input: 'l1', result: {} });
  });

  it('lists only the signed-in user’s entries, newest first', async () => {
    const response = await request(context.app).get('/api/history').set(as(asha.token));
    expect(response.status).toBe(200);
    expect(response.body.items.map((entry) => entry.input)).toEqual(['q1', 'e1']);
    expect(response.body.hasMore).toBe(false);
  });

  it('filters by kind and pages results', async () => {
    const filtered = await request(context.app).get('/api/history?kind=email').set(as(asha.token));
    expect(filtered.body.items.map((entry) => entry.kind)).toEqual(['email']);

    const paged = await request(context.app).get('/api/history?limit=1').set(as(asha.token));
    expect(paged.body).toMatchObject({ hasMore: true });
    expect(paged.body.items).toHaveLength(1);
  });

  it('rejects an invalid filter', async () => {
    expect(
      (await request(context.app).get('/api/history?kind=all').set(as(asha.token))).status,
    ).toBe(400);
  });

  it('deletes one of the user’s own entries', async () => {
    const id = context.history.entries.find((entry) => entry.input === 'e1').id;
    expect(
      (await request(context.app).delete(`/api/history/${id}`).set(as(asha.token))).status,
    ).toBe(204);
    expect(context.history.entries.some((entry) => entry.id === id)).toBe(false);
  });

  it('cannot delete another user’s entry', async () => {
    const ravisEntry = context.history.entries.find((entry) => entry.input === 'l1').id;
    const response = await request(context.app)
      .delete(`/api/history/${ravisEntry}`)
      .set(as(asha.token));
    expect(response.status).toBe(404);
    expect(context.history.entries.some((entry) => entry.id === ravisEntry)).toBe(true);
  });

  it('rejects a malformed id', async () => {
    expect((await request(context.app).delete('/api/history/123').set(as(asha.token))).status).toBe(
      400,
    );
  });

  it('clears only the user’s own history', async () => {
    expect((await request(context.app).delete('/api/history').set(as(asha.token))).status).toBe(
      204,
    );
    expect(context.history.entries.map((entry) => entry.input)).toEqual(['l1']);
  });

  it('requires authentication', async () => {
    expect((await request(context.app).get('/api/history')).status).toBe(401);
  });
});
