import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

export type AuthRole = 'admin' | 'client' | 'guest';

// Example models: replace these with the application's models when available.
export interface User {
  id: string;
  email: string;
  role: AuthRole;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface AuthServiceContract {
  isAuthenticated(): boolean;
  getToken(): string | null;
  getCurrentUser(): Observable<User>;
  login(email: string, password: string): Observable<LoginResponse>;
  logout(): void;
  getRole(): AuthRole;
}

export type AuthServiceMock = jasmine.SpyObj<AuthServiceContract>;

function createSpy(): AuthServiceMock {
  return jasmine.createSpyObj<AuthServiceContract>('AuthService', [
    'isAuthenticated',
    'getToken',
    'getCurrentUser',
    'login',
    'logout',
    'getRole',
  ]);
}

function createMock(role: 'client' | 'admin'): AuthServiceMock {
  const mock = createSpy();
  const user: User = { id: 'user-1', email: 'user@example.test', role };
  const token = 'test-token';

  mock.isAuthenticated.and.returnValue(true);
  mock.getToken.and.returnValue(token);
  mock.getRole.and.returnValue(role);
  mock.getCurrentUser.and.returnValue(of(user));
  mock.login.and.returnValue(of({ token, user }));
  return mock;
}

export function createAuthServiceMock(): AuthServiceMock {
  return createMock('client');
}

export function mockAuthenticatedAdmin(): AuthServiceMock {
  return createMock('admin');
}

export function mockUnauthenticated(): AuthServiceMock {
  const mock = createAuthServiceMock();
  mock.isAuthenticated.and.returnValue(false);
  mock.getToken.and.returnValue(null);
  mock.getRole.and.returnValue('guest');
  mock.getCurrentUser.and.returnValue(throwError(() =>
    new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' })
  ));
  return mock;
}

export function mockSessionExpired(): AuthServiceMock {
  const mock = mockUnauthenticated();
  mock.getToken.and.returnValue('expired-test-token');
  return mock;
}
