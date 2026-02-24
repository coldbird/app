/**
 * Centralized mock for the `@/components/shared/status-badges` module.
 *
 * Several admin and health components import StatusDot directly from
 * the status-badges subpath. This mock provides a stub.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("@/components/shared/status-badges", () => require("@/test-utils/mock-status-badges"));
 */

import React from "react";

interface StatusDotProps {
  readonly status: string;
  readonly className?: string;
}

function StatusDot({ status }: StatusDotProps): React.JSX.Element {
  return <span data-testid="status-dot">{status}</span>;
}

module.exports = { StatusDot };
