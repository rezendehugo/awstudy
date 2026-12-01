import "cypress-axe";

declare global {
  namespace Cypress {
    interface Chainable {
      checkA11y(context?: string | Node, options?: object): Chainable<void>;
      injectAxe(): Chainable<void>;
    }
  }
}

export {};
