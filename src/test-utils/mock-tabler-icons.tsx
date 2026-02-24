/**
 * Centralized mock for @tabler/icons-react.
 *
 * Uses a Proxy to auto-generate stub SVG elements for any icon imported.
 * This means you NEVER need to manually list icons — any `IconXxx` import
 * from @tabler/icons-react is automatically stubbed.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("@tabler/icons-react", () => require("@/test-utils/mock-tabler-icons"));
 */

import React from "react";

interface IconStubProps {
  readonly className?: string;
  readonly size?: number;
  readonly children?: React.ReactNode;
}

const tablerIconsMock = new Proxy(
  {} as Record<string, React.FC<IconStubProps>>,
  {
    get(_target, name: string) {
      if (name === "__esModule") return true;
      if (typeof name === "string" && name.startsWith("Icon")) {
        const IconStub: React.FC<IconStubProps> = (props) => (
          <svg data-testid={`icon-${name}`} {...props} />
        );
        IconStub.displayName = name;
        return IconStub;
      }
      return undefined;
    },
  },
);

module.exports = tablerIconsMock;
