import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';

export interface BankAccount {
  id: string;
  balanceCents: number;
}

@Injectable({ providedIn: 'root' })
export class LipariBankService {
  private readonly http = inject(HttpClient);
  private readonly accountsState = signal<readonly BankAccount[]>([]);
  private readonly errorState = signal<string | null>(null);

  readonly accounts = this.accountsState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly totalBalanceCents = computed(() =>
    this.accounts().reduce((total, account) => total + account.balanceCents, 0)
  );
  readonly hasAccounts = computed(() => this.accounts().length > 0);

  loadAccounts(): Observable<readonly BankAccount[]> {
    return this.http.get<BankAccount[]>('/api/accounts').pipe(
      tap(accounts => {
        this.accountsState.set(accounts);
        this.errorState.set(null);
      }),
      catchError((error: HttpErrorResponse) => {
        switch (error.status) {
          case 0:
            this.errorState.set('Connessione non disponibile');
            break;
          case 404:
            this.errorState.set('Conti non trovati');
            break;
          case 500:
            this.errorState.set('Errore del server');
            break;
          default:
            this.errorState.set('Impossibile caricare i conti');
        }
        return throwError(() => error);
      })
    );
  }

  reset(): void {
    this.accountsState.set([]);
    this.errorState.set(null);
  }
}
