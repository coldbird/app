import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ImpersonateButton } from "./impersonate-button";
import { generateImpersonationTokenAction } from "@/actions/admin.actions";

jest.mock("@/actions/admin.actions", () => ({
  generateImpersonationTokenAction: jest.fn(),
}));

const mockAction = generateImpersonationTokenAction as jest.MockedFunction<
  typeof generateImpersonationTokenAction
>;

describe("ImpersonateButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.open = jest.fn();
  });

  it("renders the button with default label", () => {
    render(<ImpersonateButton userId="user_1" />);
    expect(screen.getByRole("button", { name: /login as/i })).toBeInTheDocument();
  });

  it("opens impersonate URL in a new tab on success", async () => {
    mockAction.mockResolvedValue({ success: true, data: { token: "abc123" } });

    render(<ImpersonateButton userId="user_1" />);
    fireEvent.click(screen.getByRole("button", { name: /login as/i }));

    await waitFor(() =>
      expect(window.open).toHaveBeenCalledWith(
        "/api/admin/impersonate?token=abc123",
        "_blank",
      ),
    );
  });

  it("does not open a tab when action fails", async () => {
    mockAction.mockResolvedValue({ success: false, error: "Unauthorized." });

    render(<ImpersonateButton userId="user_1" />);
    fireEvent.click(screen.getByRole("button", { name: /login as/i }));

    await waitFor(() => expect(mockAction).toHaveBeenCalled());
    expect(window.open).not.toHaveBeenCalled();
  });

  it("disables the button while loading", async () => {
    let resolveAction: (v: any) => void;
    mockAction.mockReturnValue(new Promise((res) => { resolveAction = res; }));

    render(<ImpersonateButton userId="user_1" />);
    const btn = screen.getByRole("button", { name: /login as/i });
    fireEvent.click(btn);

    await waitFor(() => expect(btn).toBeDisabled());
    resolveAction!({ success: true, data: { token: "x" } });
    await waitFor(() => expect(btn).not.toBeDisabled());
  });
});
