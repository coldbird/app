/**
 * Centralized mock for next/link.
 *
 * Usage in jest.setup.ts or spec files:
 *   jest.mock("next/link", () => require("@/test-utils/mock-next-link"));
 *
 * Or import the component directly for manual use.
 */

import React from "react";

interface MockLinkProps {
  readonly children: React.ReactNode;
  readonly href: string;
  readonly className?: string;
  readonly target?: string;
  readonly rel?: string;
}

function MockLink({ children, href, ...props }: MockLinkProps): React.JSX.Element {
  return <a href={href} {...props}>{children}</a>;
}

export { MockLink as default };
