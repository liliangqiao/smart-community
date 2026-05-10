type JsonObject = Record<string, unknown>;

export interface StoredUserInfo extends JsonObject {
  id?: number;
  technicianId?: number;
  username?: string;
  fullName?: string;
  role?: string;
  phone?: string;
  status?: string;
  avatarUrl?: string;
}

function tryParseJson(value: string | null): JsonObject | null {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? (parsed as JsonObject) : null;
  } catch {
    return null;
  }
}

export function getStoredUserInfo(
  primaryValue = typeof localStorage !== 'undefined' ? localStorage.getItem('user_info') : null,
  fallbackValue = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_user') : null,
): StoredUserInfo | null {
  return (tryParseJson(primaryValue) ?? tryParseJson(fallbackValue)) as StoredUserInfo | null;
}

export function buildNoticeViewPayload(userInfo: StoredUserInfo | null): { userId: number } | null {
  const userId = userInfo?.id;
  return typeof userId === 'number' ? { userId } : null;
}

export function unwrapNoticeViewResponse<T>(payload: T & { notice?: T }): T {
  const nestedNotice = payload.notice;
  if (nestedNotice && typeof nestedNotice === 'object') {
    return nestedNotice as T;
  }
  return payload;
}

export function normalizeTechnicianSessionUser(technician: {
  id: number;
  name: string;
  phone: string;
  status?: string;
}) {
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

export function getSessionTechnicianId(userInfo: StoredUserInfo | null): number | null {
  if (!userInfo) return null;

  if (typeof userInfo.technicianId === 'number') {
    return userInfo.technicianId;
  }

  if (typeof userInfo.id === 'number') {
    return userInfo.id;
  }

  return null;
}
