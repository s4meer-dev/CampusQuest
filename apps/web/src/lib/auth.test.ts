import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadAuth(apiUrl?: string) {
  vi.resetModules();
  if (apiUrl !== undefined) {
    vi.stubEnv('VITE_API_URL', apiUrl);
  }
  return import('./auth');
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('auth helpers', () => {
  it('builds OAuth URLs and strips trailing slashes from VITE_API_URL', async () => {
    const defaultAuth = await loadAuth();
    expect(defaultAuth.oauthLoginUrl('github')).toBe('http://localhost:3001/api/auth/github');
    expect(defaultAuth.oauthLoginUrl('google')).toBe('http://localhost:3001/api/auth/google');

    const customAuth = await loadAuth('https://api.campusquest.dev///');
    expect(customAuth.oauthLoginUrl('github')).toBe('https://api.campusquest.dev/api/auth/github');
  });

  it('fetches auth config and providers with credentials and no-store cache', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ devAuth: true }))
      .mockResolvedValueOnce(jsonResponse({ github: true, google: false }));
    vi.stubGlobal('fetch', fetchMock);

    const auth = await loadAuth('http://localhost:3001');
    await expect(auth.getAuthConfig()).resolves.toEqual({ devAuth: true });
    await expect(auth.getAuthProviders()).resolves.toEqual({ github: true, google: false });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:3001/api/auth/config',
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:3001/api/auth/providers',
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
  });

  it('returns null on 401 and returns user on 200 for getCurrentUser', async () => {
    const user = {
      id: 'u-1',
      email: 'student@iiita.ac.in',
      username: 'explorer',
      displayName: 'Explorer',
      avatarUrl: null,
      role: 'student',
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ user }))
      .mockResolvedValueOnce(new Response('Server error', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    const auth = await loadAuth('http://localhost:3001');
    await expect(auth.getCurrentUser()).resolves.toBeNull();
    await expect(auth.getCurrentUser()).resolves.toEqual(user);
    await expect(auth.getCurrentUser()).rejects.toThrow('Unable to restore session');
  });

  it('posts role on devLogin and handles logout and failed requests', async () => {
    const modUser = {
      id: 'u-2',
      email: 'mod@iiita.ac.in',
      username: 'mod',
      displayName: 'Moderator',
      avatarUrl: null,
      role: 'moderator',
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ user: modUser }))
      .mockResolvedValueOnce(jsonResponse({ success: true }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);

    const auth = await loadAuth('http://localhost:3001');
    await expect(auth.devLogin('moderator')).resolves.toEqual(modUser);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:3001/api/auth/dev-login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        body: JSON.stringify({ role: 'moderator' }),
      }),
    );

    await expect(auth.logout()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:3001/api/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );

    await expect(auth.devLogin('student')).rejects.toThrow('Authentication request failed (403)');
  });
});
