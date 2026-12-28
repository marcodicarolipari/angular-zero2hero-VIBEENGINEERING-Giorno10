# AngularVe10

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.27.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

The example `LipariBankService` loads accounts from `GET /api/accounts`; it is not
connected to a real banking backend. Balances are expressed as integer cents.
Its Jasmine suite uses Angular's HTTP testing backend and can be run with branch
coverage in headless Chrome:

```bash
ng test --watch=false --browsers=ChromeHeadless --include=src/app/lipari-bank.service.spec.ts --code-coverage
```

The coverage report is written under `coverage/`. Check the service's branch
coverage specifically; the target for this example is at least 90%.

### Mocking authentication

`src/testing/mocks/auth-service.mock.ts` provides a fresh Jasmine spy for each
test. `createAuthServiceMock()` defaults to an authenticated client;
`mockAuthenticatedAdmin()`, `mockUnauthenticated()` and `mockSessionExpired()`
create alternative scenarios. Unauthenticated and expired sessions return HTTP
401 from `getCurrentUser()`; an expired session retains an expired token.
`login()` returns a successful example response in all scenarios, while
`logout()` is a spy without storage or navigation side effects. Override any
spy with `.and.returnValue(...)` when a test needs different behavior.

The application does not yet define `AuthService`, `User`, or `LoginResponse`.
The mock's models are examples: replace them with the actual application types
when those exist. Once the service is available, provide its real injection
token in a test (adjust the import path):

```typescript
import { TestBed } from '@angular/core/testing';
import { AuthService } from './path-to-auth-service';
import { createAuthServiceMock } from './path-to-auth-service.mock';

const authMock = createAuthServiceMock();
TestBed.configureTestingModule({
  providers: [{ provide: AuthService, useValue: authMock }],
});
```

Create a new mock in `beforeEach` for test isolation. The mock does not access
HTTP, localStorage, or the router.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
