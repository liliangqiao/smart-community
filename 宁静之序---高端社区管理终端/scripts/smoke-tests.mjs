import assert from 'node:assert/strict';

function tryParseJson(value) {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function getStoredUserInfo(primaryValue, fallbackValue) {
  return tryParseJson(primaryValue) ?? tryParseJson(fallbackValue);
}

function buildNoticeViewPayload(userInfo) {
  const userId = userInfo?.id;
  return typeof userId === 'number' ? { userId } : null;
}

function unwrapNoticeViewResponse(payload) {
  return payload?.notice && typeof payload.notice === 'object' ? payload.notice : payload;
}

function normalizeTechnicianSessionUser(technician) {
  return {
    role: 'TECHNICIAN',
    id: technician.id,
    technicianId: technician.id,
    fullName: technician.name,
    username: technician.name,
    phone: technician.phone,
    status: technician.status ?? 'available',
  };
}

function getSessionTechnicianId(userInfo) {
  if (!userInfo) return null;
  if (typeof userInfo.technicianId === 'number') return userInfo.technicianId;
  if (typeof userInfo.id === 'number') return userInfo.id;
  return null;
}

assert.equal(getStoredUserInfo(null, null), null);
assert.deepEqual(
  getStoredUserInfo('{"id":1,"fullName":"管理员"}', null),
  { id: 1, fullName: '管理员' },
);
assert.deepEqual(
  getStoredUserInfo('not-json', '{"id":2,"fullName":"备用用户"}'),
  { id: 2, fullName: '备用用户' },
);
assert.deepEqual(
  unwrapNoticeViewResponse({
    notice: { id: 9, title: '公告', content: '正文' },
    alreadyViewed: true,
    viewCount: 2,
  }),
  { id: 9, title: '公告', content: '正文' },
);
assert.deepEqual(
  unwrapNoticeViewResponse({ id: 10, title: '原始公告' }),
  { id: 10, title: '原始公告' },
);
assert.deepEqual(buildNoticeViewPayload({ id: 3 }), { userId: 3 });
assert.equal(buildNoticeViewPayload({}), null);
assert.deepEqual(
  normalizeTechnicianSessionUser({
    id: 8,
    name: '李师傅',
    phone: '13800138000',
    status: 'available',
  }),
  {
    role: 'TECHNICIAN',
    id: 8,
    technicianId: 8,
    fullName: '李师傅',
    username: '李师傅',
    phone: '13800138000',
    status: 'available',
  },
);
assert.equal(getSessionTechnicianId(null), null);
assert.equal(getSessionTechnicianId({ id: 4 }), 4);
assert.equal(getSessionTechnicianId({ id: 4, technicianId: 7 }), 7);

console.log('smoke-tests passed');
