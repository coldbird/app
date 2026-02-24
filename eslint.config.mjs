import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      // ── Strict type-safety rules ──────────────────────────────────
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "prefer-const": "error",
      "no-var": "error",
      // ── Code quality rules ────────────────────────────────────────
      "no-console": ["warn", { allow: ["info", "warn", "error"] }],
      "eqeqeq": ["error", "always"],
      "no-duplicate-imports": "error",
    },
  },
  // shadcn/ui generated files — don't lint generated code
  {
    files: ["src/components/ui/**"],
    rules: {
      "react-hooks/purity": "off",
    },
  },
  // Prisma generated files — don't lint generated code
  {
    files: ["src/prisma/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "no-console": "off",
    },
  },
  // Test files — relax rules that conflict with Jest patterns
  {
    files: ["**/*.spec.ts", "**/*.spec.tsx"],
    rules: {
      // require() is needed for dynamic mock access in test helpers
      "@typescript-eslint/no-require-imports": "off",
      // Jest mocks inherently use loose typing (jest.fn<any>(), mock state, etc.)
      "@typescript-eslint/no-explicit-any": "off",
      // Mock factories often use inline import() in requireActual casts
      "@typescript-eslint/consistent-type-imports": "off",
      // Test helpers may have display-name issues with anonymous mock components
      "react/display-name": "off",
      // Test files often have helper variables/mocks not used in every block
      "@typescript-eslint/no-unused-vars": "off",
      // Mock factories may call hooks outside component context
      "react-hooks/rules-of-hooks": "off",
      // Non-null assertions are standard in tests (screen.getByText()!, mock.calls[0]!, etc.)
      "@typescript-eslint/no-non-null-assertion": "off",
      // Test mocks use plain <img> elements, not Next.js <Image>
      "@next/next/no-img-element": "off",
      // Test mocks may use simplified ARIA
      "jsx-a11y/role-has-required-aria-props": "off",
    },
  },
  // Test utility files — same relaxations as spec files
  {
    files: ["src/test-utils/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react/display-name": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
