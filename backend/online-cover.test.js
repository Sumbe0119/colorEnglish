const { existsSync, writeFileSync, rmSync } = require('fs');
const { randomUUID } = require('crypto');
const { onlineCoverPath, ONLINE_COVER_URL_PREFIX: P } = require('./src/uploads/online-cover-upload.ts');
const { OnlineClassesService } = require('./src/online-classes/online-classes.service.ts');

const made = [];
function cover() {
  const url = `${P}${randomUUID()}.png`;
  const path = onlineCoverPath(url);
  writeFileSync(path, 'x');
  made.push(path);
  return { url, path };
}
function service(coverUrl, { paid = 0, shared = 0 } = {}) {
  const prisma = {
    onlineClass: {
      findUnique: async () => ({
        id: 'c', coverUrl, enrollStartsAt: new Date(1), enrollEndsAt: new Date(2),
      }),
      update: async () => ({}),
      delete: async () => ({}),
      count: async () => shared,
    },
    onlineClassEnrollment: { count: async () => paid },
  };
  const s = new OnlineClassesService(prisma, {}, {});
  s.adminGet = async () => ({});
  return s;
}
afterAll(() => made.forEach((p) => rmSync(p, { force: true })));

test('only own uuid files resolve to a path', () => {
  expect(onlineCoverPath('https://x.mn/a.png')).toBeNull();
  expect(onlineCoverPath(`${P}../covers/a.png`)).toBeNull();
  expect(onlineCoverPath(null)).toBeNull();
});
test('replacing or clearing the cover deletes the old file', async () => {
  const a = cover();
  const b = cover();
  await service(a.url).adminUpdate('c', { coverUrl: b.url });
  expect(existsSync(a.path)).toBe(false);
  expect(existsSync(b.path)).toBe(true);
  await service(b.url).adminUpdate('c', { coverUrl: null });
  expect(existsSync(b.path)).toBe(false);
});
test('unrelated update and shared cover keep the file', async () => {
  const a = cover();
  await service(a.url).adminUpdate('c', { title: 'New' });
  await service(a.url).adminUpdate('c', { coverUrl: a.url });
  await service(a.url, { shared: 1 }).adminDelete('c');
  expect(existsSync(a.path)).toBe(true);
});
test('deleting the class deletes its cover, refused delete keeps it', async () => {
  const a = cover();
  await expect(service(a.url, { paid: 1 }).adminDelete('c')).rejects.toThrow();
  expect(existsSync(a.path)).toBe(true);
  await service(a.url).adminDelete('c');
  expect(existsSync(a.path)).toBe(false);
});
