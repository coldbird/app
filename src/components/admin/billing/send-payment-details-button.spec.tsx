import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockExecute = jest.fn<(action: () => Promise<unknown>) => void>();

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: jest.fn(() => ({
    execute: mockExecute,
    isPending: false,
  })),
}));

const mockAction = jest.fn<any>();

jest.mock("@/actions/billing.actions", () => ({
  sendBillingPaymentDetailsAction: (...args: unknown[]) => mockAction(...args),
}));

import { SendPaymentDetailsButton } from "./send-payment-details-button.tsx";

describe("SendPaymentDetailsButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should trigger the send action for the selected user", () => {
    render(<SendPaymentDetailsButton userId="user_1" />);

    fireEvent.click(screen.getByRole("button", { name: /send payment details/i }));

    expect(mockExecute).toHaveBeenCalledTimes(1);
    const callback = mockExecute.mock.calls[0]?.[0] as (() => Promise<unknown>);
    callback();
    expect(mockAction).toHaveBeenCalledWith("user_1");
  });
});