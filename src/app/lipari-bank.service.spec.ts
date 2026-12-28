import { HttpClient, HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { BankAccount, LipariBankService } from './lipari-bank.service';

describe('LipariBankService', () => {
  describe('Signals e richieste HTTP', () => {
    let service: LipariBankService;
    let http: HttpTestingController;
    const accounts: BankAccount[] = [
      { id: '1', balanceCents: 12550 },
      { id: '2', balanceCents: -250 },
    ];

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting()],
      });
      service = TestBed.inject(LipariBankService);
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      http.verify();
    });

    describe('stato iniziale', () => {
      // TESTA: i valori iniziali dei signal e dei computed.
      // PERCHÉ: i consumatori devono iniziare con uno stato coerente e vuoto.
      it('inizializza conti, errore e valori derivati', () => {
        expect(service.accounts()).toEqual([]);
        expect(service.error()).toBeNull();
        expect(service.totalBalanceCents()).toBe(0);
        expect(service.hasAccounts()).toBeFalse();
      });
    });

    describe('loadAccounts', () => {
      // TESTA: la richiesta GET, il risultato Observable e i signal aggiornati.
      // PERCHÉ: i conti caricati devono essere disponibili anche nei valori derivati.
      it('carica i conti e ricalcola il saldo totale', fakeAsync(() => {
        let result: readonly BankAccount[] | undefined;
        service.loadAccounts().subscribe(value => { result = value; });

        const request = http.expectOne('/api/accounts');
        expect(request.request.method).toBe('GET');
        request.flush(accounts);
        tick();

        expect(result).toEqual(accounts);
        expect(service.accounts()).toEqual(accounts);
        expect(service.totalBalanceCents()).toBe(12300);
        expect(service.hasAccounts()).toBeTrue();
        expect(service.error()).toBeNull();
      }));

      // TESTA: il ricalcolo dopo una risposta con lista vuota.
      // PERCHÉ: i dati precedenti non devono rimanere visibili dopo un nuovo caricamento.
      it('sostituisce i conti precedenti con una lista vuota', fakeAsync(() => {
        service.loadAccounts().subscribe();
        http.expectOne('/api/accounts').flush(accounts);
        tick();
        expect(service.totalBalanceCents()).toBe(12300);

        service.loadAccounts().subscribe();
        http.expectOne('/api/accounts').flush([]);
        tick();

        expect(service.accounts()).toEqual([]);
        expect(service.totalBalanceCents()).toBe(0);
        expect(service.hasAccounts()).toBeFalse();
      }));

      // TESTA: il recupero dopo un errore seguito da una risposta valida.
      // PERCHÉ: un errore superato non deve restare nello stato del servizio.
      it('cancella un errore precedente dopo un caricamento riuscito', fakeAsync(() => {
        service.loadAccounts().subscribe({ error: () => {} });
        http.expectOne('/api/accounts').flush('Errore', { status: 500, statusText: 'Server Error' });
        tick();
        expect(service.error()).toBe('Errore del server');

        service.loadAccounts().subscribe();
        http.expectOne('/api/accounts').flush(accounts);
        tick();
        expect(service.error()).toBeNull();
        expect(service.accounts()).toEqual(accounts);
      }));
    });

    describe('errori HTTP', () => {
      // TESTA: la propagazione di HTTP 404 e il relativo messaggio.
      // PERCHÉ: un endpoint non trovato non deve apparire come una risposta valida.
      it('gestisce HTTP 404', fakeAsync(() => {
        let receivedError: HttpErrorResponse | undefined;
        service.loadAccounts().subscribe({ error: error => { receivedError = error; } });
        http.expectOne('/api/accounts').flush('Non trovato', { status: 404, statusText: 'Not Found' });
        tick();
        expect(receivedError?.status).toBe(404);
        expect(service.error()).toBe('Conti non trovati');
      }));

      // TESTA: la propagazione di HTTP 500 conservando i conti caricati.
      // PERCHÉ: un errore del server non deve cancellare dati già disponibili.
      it('gestisce HTTP 500 senza cancellare i dati precedenti', fakeAsync(() => {
        service.loadAccounts().subscribe();
        http.expectOne('/api/accounts').flush(accounts);
        tick();

        let receivedError: HttpErrorResponse | undefined;
        service.loadAccounts().subscribe({ error: error => { receivedError = error; } });
        http.expectOne('/api/accounts').flush('Errore', { status: 500, statusText: 'Server Error' });
        tick();
        expect(receivedError?.status).toBe(500);
        expect(service.error()).toBe('Errore del server');
        expect(service.accounts()).toEqual(accounts);
        expect(service.totalBalanceCents()).toBe(12300);
      }));

      // TESTA: un errore di rete con stato zero.
      // PERCHÉ: la perdita di connessione deve essere distinguibile da un errore del server.
      it('gestisce la rete non disponibile', fakeAsync(() => {
        let receivedError: HttpErrorResponse | undefined;
        service.loadAccounts().subscribe({ error: error => { receivedError = error; } });
        http.expectOne('/api/accounts').error(new ProgressEvent('error'));
        tick();
        expect(receivedError?.status).toBe(0);
        expect(service.error()).toBe('Connessione non disponibile');
      }));

      // TESTA: la propagazione di uno stato HTTP diverso da quelli specifici.
      // PERCHÉ: anche gli errori inattesi devono essere segnalati al chiamante.
      it('gestisce gli altri errori HTTP', fakeAsync(() => {
        let receivedError: HttpErrorResponse | undefined;
        service.loadAccounts().subscribe({ error: error => { receivedError = error; } });
        http.expectOne('/api/accounts').flush('Vietato', { status: 403, statusText: 'Forbidden' });
        tick();
        expect(receivedError?.status).toBe(403);
        expect(service.error()).toBe('Impossibile caricare i conti');
      }));
    });

    describe('reset', () => {
      // TESTA: il ripristino dello stato e dei valori derivati dopo dati ed errore.
      // PERCHÉ: il reset non deve lasciare dati o messaggi obsoleti.
      it('azzera conti, errore e computed', fakeAsync(() => {
        service.loadAccounts().subscribe();
        http.expectOne('/api/accounts').flush(accounts);
        tick();
        service.loadAccounts().subscribe({ error: () => {} });
        http.expectOne('/api/accounts').flush('Errore', { status: 500, statusText: 'Server Error' });
        tick();

        service.reset();
        expect(service.accounts()).toEqual([]);
        expect(service.error()).toBeNull();
        expect(service.totalBalanceCents()).toBe(0);
        expect(service.hasAccounts()).toBeFalse();
      }));
    });
  });

  describe('dipendenza HttpClient mockata', () => {
    // TESTA: la delega a HttpClient usando uno spy Jasmine.
    // PERCHÉ: il servizio deve usare la dipendenza iniettata e pubblicare la risposta.
    it('richiede i conti tramite HttpClient', fakeAsync(() => {
      const httpSpy = jasmine.createSpyObj<HttpClient>('HttpClient', ['get']);
      const accounts: BankAccount[] = [{ id: 'mock', balanceCents: 100 }];
      httpSpy.get.and.returnValue(of(accounts));
      TestBed.configureTestingModule({
        providers: [{ provide: HttpClient, useValue: httpSpy }],
      });
      const service = TestBed.inject(LipariBankService);
      let result: readonly BankAccount[] | undefined;

      service.loadAccounts().subscribe(value => { result = value; });
      tick();

      expect(httpSpy.get).toHaveBeenCalledOnceWith('/api/accounts');
      expect(result).toEqual(accounts);
      expect(service.totalBalanceCents()).toBe(100);
    }));
  });
});
