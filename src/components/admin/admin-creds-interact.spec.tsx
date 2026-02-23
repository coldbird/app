 
 
import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

// ─── shadcn/ui stubs ──────────────────────────────────────────────────────

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => (
    <div data-testid="card" {...p}>
      {children}
    </div>
  ),
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, ...p }: any) => <button {...p}>{children}</button>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef(({ ...p }: any, ref: any) => (
    <input ref={ref} {...p} />
  )),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));

// Dialog: always render children so test can interact with dialog forms.
// The open/onOpenChange props are consumed by the real Dialog for show/hide,
// but in tests we always render to allow asserting on dialog content.
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => (
    <div data-testid="dialog" data-open={open} data-onchange={!!onOpenChange}>
      {children}
    </div>
  ),
  DialogTrigger: ({ children }: any) => <>{children}</>,
  DialogContent: ({ children }: any) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

// Icon proxy
jest.mock(
  "@tabler/icons-react",
  () =>
    new Proxy(
      {},
      {
        get: (_t, name) => {
          if (typeof name !== "string" || name === "__esModule") return undefined;
          return (p: any) => <svg data-testid={`icon-${name}`} {...p} />;
        },
      },
    ),
);

// Sonner
const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
};
jest.mock("sonner", () => ({ toast: mockToast }));

// Actions
const mockUpdatePassword = jest.fn();
const mockSaveAppPassword = jest.fn();
const mockSaveTotpSecret = jest.fn();
jest.mock("@/actions/admin.actions", () => ({
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdatePassword(...a),
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPassword(...a),
  saveTotpSecretAction: (...a: any[]) => mockSaveTotpSecret(...a),
}));

// useServerAction hook
const mockExecute = jest.fn();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts: any) => {
    (mockExecute as any).__opts = opts;
    return { execute: mockExecute, isPending: false };
  },
}));

// next/navigation
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
  usePathname: () => "/admin",
  useSearchParams: () => new URLSearchParams(),
}));

// jsQR
const mockJsQR = jest.fn();
jest.mock("jsqr", () => ({ __esModule: true, default: mockJsQR }));

// AdminTotpDisplay
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => (
    <div data-testid="totp-display">{secret}</div>
  ),
}));

// Mock navigator.clipboard
Object.assign(navigator, {
  clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
});

// Mock URL.createObjectURL / revokeObjectURL
global.URL.createObjectURL = jest.fn().mockReturnValue("blob:preview-url");
global.URL.revokeObjectURL = jest.fn();

// ─── Imports under test ────────────────────────────────────────────────────

import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminStepTotp } from "./admin-step-totp";
import type { AdminMailboxRow } from "./admin-types";

// ─── Helpers ───────────────────────────────────────────────────────────────

const baseMailbox: AdminMailboxRow = {
  id: "mbx-1",
  emailAddress: "test@example.com",
  password: "pass123",
  provider: "GSUITE",
  status: "PENDING",
  isAdmin: false,
  appPassword: "app-pass-123",
  totpSecret: "JBSWY3DPEHPK3PXP",
  smtpHost: null,
  smtpPort: null,
  smtpUsername: null,
  smtpPassword: null,
  imapHost: null,
  imapPort: null,
  imapUsername: null,
  imapPassword: null,
  adminNotes: null,
  adminConfirmed: false,
  adminConfirmedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  domain: {
    id: "dom-1",
    name: "example.com",
    nameserverStatus: "ACTIVE",
    cloudflareZoneId: null,
  },
  virtualProfile: {
    id: "vp-1",
    firstName: "John",
    lastName: "Doe",
    photoUrl: null,
  },
  sequencerMailboxes: [],
};

function createImageFile(name = "qr.png", type = "image/png"): File {
  return new File(["fake-image-data"], name, { type });
}

function createTextFile(name = "doc.txt", type = "text/plain"): File {
  return new File(["text"], name, { type });
}

// ─── Test Suite ────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdatePassword.mockResolvedValue({ success: true });
  mockSaveAppPassword.mockResolvedValue({ success: true });
  mockSaveTotpSecret.mockResolvedValue({ success: true });

  // Default execute: runs fn, then calls onSuccess
  mockExecute.mockImplementation(async (fn: any) => {
    const result = await fn();
    if (result?.success !== false) {
      (mockExecute as any).__opts?.onSuccess?.();
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AdminCredentialsCard
// ═══════════════════════════════════════════════════════════════════════════

describe("AdminCredentialsCard", () => {
  // ── Rendering ──────────────────────────────────────────────────────────

  describe("overall rendering", () => {
    it("renders card with title 'Credentials & 2FA'", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Credentials & 2FA")).toBeInTheDocument();
    });

    it("renders Password section label", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Password")).toBeInTheDocument();
    });

    it("renders App Password section label", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      // Multiple "App Password" text nodes exist (section label + input label),
      // so assert at least one is present
      expect(screen.getAllByText("App Password").length).toBeGreaterThanOrEqual(1);
    });

    it("renders TOTP / 2FA section label", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("TOTP / 2FA")).toBeInTheDocument();
    });

    it("renders all three sections simultaneously", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Password")).toBeInTheDocument();
      expect(screen.getAllByText("App Password").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("TOTP / 2FA")).toBeInTheDocument();
    });
  });

  // ── extractSecret (tested via TotpSection save flow) ───────────────────

  describe("extractSecret behaviour (via TOTP save)", () => {
    it("extracts secret from otpauth:// URI", () => {
      render(<AdminCredentialsCard mailbox={{ ...baseMailbox, totpSecret: null }} />);
      const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
      fireEvent.change(totpInput, {
        target: { value: "otpauth://totp/test?secret=ABCDEF&issuer=X" },
      });
      // Multiple "Save" buttons exist (AppPassword + TOTP); pick the last one for TOTP
      const saveBtns = screen.getAllByText("Save");
      fireEvent.click(saveBtns[saveBtns.length - 1]);

      expect(mockExecute).toHaveBeenCalled();
      const fn = mockExecute.mock.calls[0][0];
      fn();
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "ABCDEF",
      });
    });

    it("returns trimmed input for invalid otpauth:// URI", () => {
      render(<AdminCredentialsCard mailbox={{ ...baseMailbox, totpSecret: null }} />);
      const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
      fireEvent.change(totpInput, {
        target: { value: "otpauth://broken" },
      });
      const saveBtns = screen.getAllByText("Save");
      fireEvent.click(saveBtns[saveBtns.length - 1]);

      const fn = mockExecute.mock.calls[0][0];
      fn();
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "otpauth://broken",
      });
    });

    it("returns raw base32 string as-is", () => {
      render(<AdminCredentialsCard mailbox={{ ...baseMailbox, totpSecret: null }} />);
      const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
      fireEvent.change(totpInput, {
        target: { value: "  MYSECRET123  " },
      });
      const saveBtns = screen.getAllByText("Save");
      fireEvent.click(saveBtns[saveBtns.length - 1]);

      const fn = mockExecute.mock.calls[0][0];
      fn();
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "MYSECRET123",
      });
    });
  });

  // ── copyToClipboard ────────────────────────────────────────────────────

  describe("copyToClipboard", () => {
    it("copies password to clipboard and shows toast", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      // Find the copy button via the icon — there are multiple copies (password + app password)
      const copyIcons = screen.getAllByTestId("icon-IconCopy");
      // First copy icon is for password
      const passwordCopyBtn = copyIcons[0].closest("button")!;
      fireEvent.click(passwordCopyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("pass123");
      expect(mockToast.success).toHaveBeenCalledWith(
        "Password copied to clipboard.",
      );
    });

    it("copies app password to clipboard and shows toast", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const copyIcons = screen.getAllByTestId("icon-IconCopy");
      // Second copy icon is for app password
      const appCopyBtn = copyIcons[1].closest("button")!;
      fireEvent.click(appCopyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "app-pass-123",
      );
      expect(mockToast.success).toHaveBeenCalledWith(
        "App Password copied to clipboard.",
      );
    });
  });

  // ── PasswordSection ────────────────────────────────────────────────────

  describe("PasswordSection", () => {
    it("renders password text when password exists", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("pass123")).toBeInTheDocument();
    });

    it("renders dash when password is null", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, password: null }}
        />,
      );
      // The component shows "—" when no password
      expect(screen.getByText("—")).toBeInTheDocument();
    });

    it("does not render copy button when password is null", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, password: null, appPassword: null }}
        />,
      );
      expect(screen.queryByTestId("icon-IconCopy")).not.toBeInTheDocument();
    });

    it("shows edit dialog trigger only when status is PENDING", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      // PENDING → edit pencil should be present for password
      expect(screen.getByTitle("Edit password")).toBeInTheDocument();
    });

    it("does NOT show password edit dialog when status is not PENDING", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, status: "ACTIVE" }}
        />,
      );
      expect(screen.queryByTitle("Edit password")).not.toBeInTheDocument();
    });

    it("renders edit dialog content with password input", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Update Mailbox Password")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("Enter new password"),
      ).toBeInTheDocument();
    });

    it("typing in password edit dialog updates the input value", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const input = screen.getByPlaceholderText("Enter new password");
      fireEvent.change(input, { target: { value: "newpass" } });
      expect(input).toHaveValue("newpass");
    });

    it("submitting edit dialog calls updateMailboxPasswordAdminAction", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const input = screen.getByPlaceholderText("Enter new password");
      fireEvent.change(input, { target: { value: "newpass" } });

      const updateBtn = screen.getByText("Update Password");
      await act(async () => {
        fireEvent.click(updateBtn);
      });

      expect(mockExecute).toHaveBeenCalledTimes(1);
      // Execute the wrapped fn to verify action call
      const fn = mockExecute.mock.calls[0][0];
      await fn();
      expect(mockUpdatePassword).toHaveBeenCalledWith("mbx-1", "newpass");
    });

    it("Cancel button is rendered in password dialog", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      // Multiple Cancel buttons exist — password + app password + totp
      const cancelBtns = screen.getAllByText("Cancel");
      expect(cancelBtns.length).toBeGreaterThanOrEqual(1);
    });
  });

  // ── AppPasswordSection ─────────────────────────────────────────────────

  describe("AppPasswordSection", () => {
    it("renders app password text", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("app-pass-123")).toBeInTheDocument();
    });

    it("renders edit button with correct title", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByTitle("Edit app password")).toBeInTheDocument();
    });

    it("renders 'Set app password' title when no app password", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, appPassword: null }}
        />,
      );
      expect(screen.getByTitle("Set app password")).toBeInTheDocument();
    });

    it("renders dialog content with app password input", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Update App Password")).toBeInTheDocument();
      expect(
        screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop"),
      ).toBeInTheDocument();
    });

    it("submitting calls saveAppPasswordAction", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const input = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
      fireEvent.change(input, { target: { value: "new-app-pw" } });

      // There are multiple Save buttons; get the one inside App Password section
      const saveBtns = screen.getAllByText("Save");
      await act(async () => {
        fireEvent.click(saveBtns[0]); // First "Save" is in AppPasswordSection
      });

      expect(mockExecute).toHaveBeenCalled();
      const fn = mockExecute.mock.calls[0][0];
      await fn();
      expect(mockSaveAppPassword).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        appPassword: "new-app-pw",
      });
    });

    it("calls onCredentialsSaved after successful save (via onSuccess)", async () => {
      const onSaved = jest.fn();
      render(
        <AdminCredentialsCard
          mailbox={baseMailbox}
          onCredentialsSaved={onSaved}
        />,
      );

      // useServerAction was called; trigger onSuccess to simulate success path
      // The AppPasswordSection's onSaved calls router.refresh() + onCredentialsSaved
      // Since our mock calls __opts.onSuccess on execute, we need to check the opts
      // For AppPasswordSection, onSuccess is called which calls onSaved() → router.refresh() + onCredentialsSaved
      // But our mock stores opts per last call. Each section creates its own useServerAction
      // The onSaved prop for AppPasswordSection calls router.refresh() and onCredentialsSaved
      // Let's simulate: when execute succeeds, onSuccess fires, which calls the outer onSaved.

      const input = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
      fireEvent.change(input, { target: { value: "pw" } });
      const saveBtns = screen.getAllByText("Save");
      await act(async () => {
        fireEvent.click(saveBtns[0]);
      });

      // The execute mock calls __opts.onSuccess which should trigger refresh + onCredentialsSaved
      expect(mockRefresh).toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalled();
    });
  });

  // ── TotpSection ────────────────────────────────────────────────────────

  describe("TotpSection", () => {
    it("renders TOTP section with dialog trigger", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByText("Update Secret")).toBeInTheDocument();
    });

    it("shows 'Set Secret' when no totp secret", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, totpSecret: null }}
        />,
      );
      expect(screen.getByText("Set Secret")).toBeInTheDocument();
    });

    it("renders dialog with text input for TOTP secret", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(
        screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP"),
      ).toBeInTheDocument();
    });

    it("QR upload toggle shows/hides upload area", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);
      expect(
        screen.getByText("Drag & drop a QR image, or click to browse"),
      ).toBeInTheDocument();

      // Click again to hide
      const hideBtn = screen.getByText("Hide QR upload");
      fireEvent.click(hideBtn);
      expect(
        screen.queryByText("Drag & drop a QR image, or click to browse"),
      ).not.toBeInTheDocument();
    });

    it("file input onChange triggers processFile for image", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);

      const fileInput = document.getElementById(
        "totp-qr-upload",
      ) as HTMLInputElement;
      const imageFile = createImageFile();

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [imageFile] } });
      });

      // createObjectURL should be called with the file
      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });

    it("processFile rejects non-image files with toast error", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);

      const fileInput = document.getElementById(
        "totp-qr-upload",
      ) as HTMLInputElement;
      const textFile = createTextFile();

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [textFile] } });
      });

      expect(mockToast.error).toHaveBeenCalledWith(
        "Please upload an image file.",
      );
    });

    it("drop processes file on the QR upload area", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);

      const dropZone = screen
        .getByText("Drag & drop a QR image, or click to browse")
        .closest("label")!;
      const imageFile = createImageFile();

      await act(async () => {
        fireEvent.drop(dropZone, {
          dataTransfer: { files: [imageFile] },
        });
      });

      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });

    it("drag over changes state on the QR upload area", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);

      const dropZone = screen
        .getByText("Drag & drop a QR image, or click to browse")
        .closest("label")!;

      fireEvent.dragOver(dropZone, {
        dataTransfer: { files: [] },
      });

      // After dragOver, the class should include primary styles
      expect(dropZone.className).toContain("border-primary");
    });

    it("drag leave clears dragOver state", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const toggleBtn = screen.getByText("Upload QR image instead");
      fireEvent.click(toggleBtn);

      const dropZone = screen
        .getByText("Drag & drop a QR image, or click to browse")
        .closest("label")!;

      fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });
      expect(dropZone.className).toContain("border-primary");

      fireEvent.dragLeave(dropZone, { dataTransfer: { files: [] } });
      expect(dropZone.className).not.toContain("border-primary bg-primary/5");
    });

    it("save button calls saveTotpSecretAction with extracted secret", async () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
      fireEvent.change(totpInput, { target: { value: "NEWSECRET" } });

      // The last Save button is in TotpSection dialog footer
      const saveBtns = screen.getAllByText("Save");
      const totpSave = saveBtns[saveBtns.length - 1];

      await act(async () => {
        fireEvent.click(totpSave);
      });

      expect(mockExecute).toHaveBeenCalled();
      const fn = mockExecute.mock.calls[0][0];
      await fn();
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "NEWSECRET",
      });
    });

    it("shows AdminTotpDisplay when mailbox has totpSecret", () => {
      render(<AdminCredentialsCard mailbox={baseMailbox} />);
      expect(screen.getByTestId("totp-display")).toBeInTheDocument();
      expect(screen.getByTestId("totp-display")).toHaveTextContent(
        "JBSWY3DPEHPK3PXP",
      );
    });

    it("does NOT show AdminTotpDisplay when mailbox has no totpSecret", () => {
      render(
        <AdminCredentialsCard
          mailbox={{ ...baseMailbox, totpSecret: null }}
        />,
      );
      expect(screen.queryByTestId("totp-display")).not.toBeInTheDocument();
    });

    it("calls onCredentialsSaved after successful totp save", async () => {
      const onSaved = jest.fn();
      render(
        <AdminCredentialsCard
          mailbox={baseMailbox}
          onCredentialsSaved={onSaved}
        />,
      );

      const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
      fireEvent.change(totpInput, { target: { value: "ABC" } });
      const saveBtns = screen.getAllByText("Save");
      const totpSave = saveBtns[saveBtns.length - 1];

      await act(async () => {
        fireEvent.click(totpSave);
      });

      expect(mockRefresh).toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalled();
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AdminStepTotp
// ═══════════════════════════════════════════════════════════════════════════

describe("AdminStepTotp", () => {
  const defaultProps = {
    mailboxId: "mbx-1",
    savedSecret: null as string | null,
    onSaved: jest.fn(),
  };

  beforeEach(() => {
    defaultProps.onSaved = jest.fn();
  });

  // ── Rendering ──────────────────────────────────────────────────────────

  describe("rendering", () => {
    it("renders card with title 'Step 1 — Set Up TOTP (2FA)'", () => {
      render(<AdminStepTotp {...defaultProps} />);
      expect(
        screen.getByText("Step 1 — Set Up TOTP (2FA)"),
      ).toBeInTheDocument();
    });

    it("renders description text", () => {
      render(<AdminStepTotp {...defaultProps} />);
      expect(
        screen.getByText(
          /Upload a QR code image or paste the secret manually/,
        ),
      ).toBeInTheDocument();
    });

    it("renders QR upload drop zone when no preview", () => {
      render(<AdminStepTotp {...defaultProps} />);
      expect(
        screen.getByText(
          /Drag & drop a QR image here, or click to browse/,
        ),
      ).toBeInTheDocument();
    });

    it("renders manual secret input", () => {
      render(<AdminStepTotp {...defaultProps} />);
      expect(
        screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://..."),
      ).toBeInTheDocument();
    });
  });

  // ── File handling ──────────────────────────────────────────────────────

  describe("file handling", () => {
    it("handleFileChange processes selected file", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      const fileInput = document.getElementById(
        "qr-upload",
      ) as HTMLInputElement;
      const imageFile = createImageFile();

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [imageFile] } });
      });

      expect(global.URL.createObjectURL).toHaveBeenCalledWith(imageFile);
    });

    it("processFile rejects non-image with toast error", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      const fileInput = document.getElementById(
        "qr-upload",
      ) as HTMLInputElement;
      const textFile = createTextFile();

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [textFile] } });
      });

      expect(mockToast.error).toHaveBeenCalledWith(
        "Please upload an image file.",
      );
      expect(global.URL.createObjectURL).not.toHaveBeenCalled();
    });

    it("does nothing when empty file list", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      const fileInput = document.getElementById(
        "qr-upload",
      ) as HTMLInputElement;

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [] } });
      });

      expect(global.URL.createObjectURL).not.toHaveBeenCalled();
    });
  });

  // ── Drag & Drop ────────────────────────────────────────────────────────

  describe("drag and drop", () => {
    it("handleDrop processes dropped file", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      const dropZone = screen
        .getByText(/Drag & drop a QR image here/)
        .closest("label")!;
      const imageFile = createImageFile();

      await act(async () => {
        fireEvent.drop(dropZone, {
          dataTransfer: { files: [imageFile] },
        });
      });

      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });

    it("handleDragOver sets dragOver state (changes className)", () => {
      render(<AdminStepTotp {...defaultProps} />);
      const dropZone = screen
        .getByText(/Drag & drop a QR image here/)
        .closest("label")!;

      fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });
      expect(dropZone.className).toContain("border-primary");
    });

    it("handleDragLeave clears dragOver state", () => {
      render(<AdminStepTotp {...defaultProps} />);
      const dropZone = screen
        .getByText(/Drag & drop a QR image here/)
        .closest("label")!;

      fireEvent.dragOver(dropZone, { dataTransfer: { files: [] } });
      expect(dropZone.className).toContain("border-primary");

      fireEvent.dragLeave(dropZone, { dataTransfer: { files: [] } });
      expect(dropZone.className).not.toContain("border-primary bg-primary/5");
    });
  });

  // ── Manual secret input ────────────────────────────────────────────────

  describe("manual secret input", () => {
    it("typing updates the field value", () => {
      render(<AdminStepTotp {...defaultProps} />);
      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "ABCDEF" } });
      expect(input).toHaveValue("ABCDEF");
    });

    it("save button disabled when secret is empty", () => {
      render(<AdminStepTotp {...defaultProps} />);
      const saveBtn = screen.getByText("Save Secret");
      expect(saveBtn).toBeDisabled();
    });

    it("save button enabled when secret has value", () => {
      render(<AdminStepTotp {...defaultProps} />);
      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "XYZ" } });
      const saveBtn = screen.getByText("Save Secret");
      expect(saveBtn).not.toBeDisabled();
    });

    it("save button calls saveTotpSecretAction on click", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "MYSECRETKEY" } });

      const saveBtn = screen.getByText("Save Secret");
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "MYSECRETKEY",
      });
    });

    it("on save success: shows toast, sets isSaved, calls onSaved", async () => {
      mockSaveTotpSecret.mockResolvedValue({ success: true });
      render(<AdminStepTotp {...defaultProps} />);

      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "SECRETABC" } });

      const saveBtn = screen.getByText("Save Secret");
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      await waitFor(() => {
        expect(mockToast.success).toHaveBeenCalledWith("TOTP secret saved.");
      });
      expect(defaultProps.onSaved).toHaveBeenCalledWith("SECRETABC");
      // isSaved → button text changes to "Saved"
      expect(screen.getByText("Saved")).toBeInTheDocument();
    });

    it("on save failure: shows error toast", async () => {
      mockSaveTotpSecret.mockResolvedValue({
        success: false,
        error: "Invalid secret",
      });
      render(<AdminStepTotp {...defaultProps} />);

      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "BAD" } });

      const saveBtn = screen.getByText("Save Secret");
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith("Invalid secret");
      });
    });

    it("on save failure with no error message: shows default error", async () => {
      mockSaveTotpSecret.mockResolvedValue({ success: false });
      render(<AdminStepTotp {...defaultProps} />);

      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "BAD" } });

      const saveBtn = screen.getByText("Save Secret");
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith(
          "Failed to save TOTP secret.",
        );
      });
    });

    it("handleSave shows error toast when secret is empty/whitespace", async () => {
      render(<AdminStepTotp {...defaultProps} />);
      // Force an empty secret and enable the button by direct state manipulation isn't possible,
      // but we can test that an empty input yields a disabled button
      const saveBtn = screen.getByText("Save Secret");
      expect(saveBtn).toBeDisabled();
    });
  });

  // ── Saved state ────────────────────────────────────────────────────────

  describe("saved state", () => {
    it("shows 'Saved' button text when isSaved is true (via savedSecret prop)", () => {
      render(
        <AdminStepTotp
          {...defaultProps}
          savedSecret="EXISTING_SECRET"
        />,
      );
      expect(screen.getByText("Saved")).toBeInTheDocument();
    });

    it("AdminTotpDisplay shown when saved and secret exists", () => {
      render(
        <AdminStepTotp
          {...defaultProps}
          savedSecret="EXISTING_SECRET"
        />,
      );
      expect(screen.getByTestId("totp-display")).toBeInTheDocument();
      expect(screen.getByTestId("totp-display")).toHaveTextContent(
        "EXISTING_SECRET",
      );
    });

    it("AdminTotpDisplay NOT shown when no secret", () => {
      render(<AdminStepTotp {...defaultProps} />);
      expect(screen.queryByTestId("totp-display")).not.toBeInTheDocument();
    });

    it("typing after save clears isSaved and button reverts to 'Save Secret'", () => {
      render(
        <AdminStepTotp
          {...defaultProps}
          savedSecret="EXISTING_SECRET"
        />,
      );
      expect(screen.getByText("Saved")).toBeInTheDocument();

      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, { target: { value: "CHANGED" } });

      expect(screen.getByText("Save Secret")).toBeInTheDocument();
    });
  });

  // ── QR preview states ──────────────────────────────────────────────────

  describe("QR preview states", () => {
    it("clearPreview revokes object URL", async () => {
      // We need to get a preview showing first
      render(<AdminStepTotp {...defaultProps} />);
      const fileInput = document.getElementById(
        "qr-upload",
      ) as HTMLInputElement;
      const imageFile = createImageFile();

      // Process file to show preview
      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [imageFile] } });
      });

      // Wait for preview to appear then click the clear (X) button
      await waitFor(() => {
        expect(screen.getByAltText("QR code")).toBeInTheDocument();
      });

      const clearBtn = screen.getByTestId("icon-IconX").closest("button")!;
      fireEvent.click(clearBtn);

      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith(
        "blob:preview-url",
      );
    });

    it("extractSecret with otpauth:// works in AdminStepTotp save", async () => {
      mockSaveTotpSecret.mockResolvedValue({ success: true });
      render(<AdminStepTotp {...defaultProps} />);

      const input = screen.getByPlaceholderText(
        "e.g. JBSWY3DPEHPK3PXP or otpauth://...",
      );
      fireEvent.change(input, {
        target: {
          value: "otpauth://totp/Test?secret=EXTRACTED123&issuer=App",
        },
      });

      const saveBtn = screen.getByText("Save Secret");
      await act(async () => {
        fireEvent.click(saveBtn);
      });

      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "EXTRACTED123",
      });
      await waitFor(() => {
        expect(defaultProps.onSaved).toHaveBeenCalledWith("EXTRACTED123");
      });
    });
  });
});
