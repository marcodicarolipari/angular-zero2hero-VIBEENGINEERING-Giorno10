import { HttpErrorResponse } from '@angular/common/http';
import { AuthServiceMock, createAuthServiceMock, mockAuthenticatedAdmin, mockSessionExpired, mockUnauthenticated } from './auth-service.mock';

describe('AuthService mock', () => {
  // TESTA: i valori di default e tutti gli spy disponibili.
  // PERCHÉ: ogni test deve poter usare uno scenario client completo e isolato.
  it('crea uno spy autenticato come client', () => {
    const mock = createAuthServiceMock();
    expect(mock.isAuthenticated()).toBeTrue();
    expect(mock.getToken()).toBe('test-token');
    expect(mock.getRole()).toBe('client');
    mock.getCurrentUser().subscribe(user => expect(user.role).toBe('client'));
    mock.login('user@example.test', 'password').subscribe(response => {
      expect(response.token).toBe('test-token');
      expect(response.user.role).toBe('client');
    });
    expect(mock.login).toHaveBeenCalledOnceWith('user@example.test', 'password');
    mock.logout();
    expect(mock.logout).toHaveBeenCalledTimes(1);
  });

  // TESTA: lo scenario amministratore.
  // PERCHÉ: i test delle autorizzazioni devono ricevere dati e ruolo coerenti.
  it('crea uno spy amministratore', () => {
    const mock = mockAuthenticatedAdmin();
    expect(mock.isAuthenticated()).toBeTrue();
    expect(mock.getToken()).toBe('test-token');
    expect(mock.getRole()).toBe('admin');
    mock.getCurrentUser().subscribe(user => expect(user.role).toBe('admin'));
    mock.login('admin@example.test', 'password').subscribe(response =>
      expect(response.user.role).toBe('admin')
    );
  });

  function expectUnauthorized(mock: AuthServiceMock): void {
    let receivedError: HttpErrorResponse | undefined;
    mock.getCurrentUser().subscribe({ error: error => { receivedError = error; } });
    expect(receivedError?.status).toBe(401);
    expect(mock.isAuthenticated()).toBeFalse();
    expect(mock.getRole()).toBe('guest');
  }

  // TESTA: l'assenza di autenticazione e token.
  // PERCHÉ: le schermate protette devono poter gestire un utente anonimo.
  it('crea uno spy non autenticato', () => {
    const mock = mockUnauthenticated();
    expectUnauthorized(mock);
    expect(mock.getToken()).toBeNull();
    mock.login('user@example.test', 'password').subscribe(response =>
      expect(response.user.role).toBe('client')
    );
  });

  // TESTA: una sessione scaduta con token non più valido.
  // PERCHÉ: i test devono distinguere una sessione scaduta da un token assente.
  it('crea uno spy con sessione scaduta', () => {
    const mock = mockSessionExpired();
    expectUnauthorized(mock);
    expect(mock.getToken()).toBe('expired-test-token');
  });

  // TESTA: la separazione fra istanze e la sostituzione delle risposte degli spy.
  // PERCHÉ: le personalizzazioni di un test non devono propagarsi agli altri.
  it('isola le istanze e consente di personalizzarle', () => {
    const first = createAuthServiceMock();
    const second = createAuthServiceMock();
    first.getRole.and.returnValue('guest');
    expect(first.getRole()).toBe('guest');
    expect(second.getRole()).toBe('client');
    expect(second.getRole).toHaveBeenCalledTimes(1);
  });
});
