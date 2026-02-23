/**
 * Type augmentation for @testing-library/jest-dom matchers
 * when using imports from @jest/globals (Jest 30+).
 *
 * The default types at @testing-library/jest-dom/types/index.d.ts
 * only augment the legacy global `jest.Matchers`.  This reference
 * pulls in the `@jest/expect` augmentation so that
 * `expect(el).toBeInTheDocument()` type-checks correctly.
 */
/// <reference types="@testing-library/jest-dom/jest-globals" />
