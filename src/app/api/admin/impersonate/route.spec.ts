import type { NextRequest } from "next/server";
import { GET } from "./route";

jest.mock("@/actions/admin.actions", () => ({
  isAdminAuthenticated: jest.fn(),
}));
jest.mock("@/repositories/admin.repository", () => ({
  consumeImpersonationToken: jest.fn(),
}));
jest.mock("next-auth/jwt", () => ({
  encode: jest.fn(),
}));

// Mock NextResponse.redirect to avoid Web API globals requirement in Node.js Jest environment
const mockSetCookie = jest.fn();
const mockRedirect = jest.fn().mockImplementation((url: URL) => ({
  status: 307,
  headers: { get: (name: string) => (name === "location" ? url.toString() : null) },
  cookies: { set: mockSetCookie },
}));
jest.mock("next/server", () => ({
  NextResponse: { redirect: (...args: unknown[]) => mockRedirect(...args) },
}));

import { isAdminAuthenticated } from "@/actions/admin.actions";
import { consumeImpersonationToken } from "@/repositories/admin.repository";
import { encode } from "next-auth/jwt";

const mockIsAdmin = isAdminAuthenticated as jest.MockedFunction<typeof isAdminAuthenticated>;
const mockConsume = consumeImpersonationToken as jest.MockedFunction<typeof consumeImpersonationToken>;
const mockEncode = encode as jest.MockedFunction<typeof encode>;

function makeRequest(url: string): NextRequest {
  const parsed = new URL(url);
  return {
    url,
    nextUrl: { searchParams: parsed.searchParams },
  } as unknown as NextRequest;
}

describe("GET /api/admin/impersonate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSetCookie.mockClear();
    process.env.AUTH_SECRET = "test-secret";
  });

  it("redirects to /admin when not authenticated as admin", async () => {
    mockIsAdmin.mockResolvedValue(false);

    await GET(makeRequest("http://localhost/api/admin/impersonate?token=abc"));

    const redirectUrl: URL = mockRedirect.mock.calls[0][0] as URL;
    expect(redirectUrl.pathname).toBe("/admin");
    expect(mockConsume).not.toHaveBeenCalled();
  });

  it("redirects to /admin/users when token param is missing", async () => {
    mockIsAdmin.mockResolvedValue(true);

    await GET(makeRequest("http://localhost/api/admin/impersonate"));

    const redirectUrl: URL = mockRedirect.mock.calls[0][0] as URL;
    expect(redirectUrl.pathname).toBe("/admin/users");
    expect(mockConsume).not.toHaveBeenCalled();
  });

  it("redirects with error when token is invalid or expired", async () => {
    mockIsAdmin.mockResolvedValue(true);
    mockConsume.mockResolvedValue(null);

    await GET(makeRequest("http://localhost/api/admin/impersonate?token=bad"));

    const redirectUrl: URL = mockRedirect.mock.calls[0][0] as URL;
    expect(redirectUrl.searchParams.get("impersonateError")).toBe("1");
  });

  it("encodes JWT and sets session cookie on valid token", async () => {
    mockIsAdmin.mockResolvedValue(true);
    mockConsume.mockResolvedValue({ id: "user_1", email: "alice@x.com", name: "Alice" });
    mockEncode.mockResolvedValue("signed.jwt.token");

    await GET(makeRequest("http://localhost/api/admin/impersonate?token=validtoken"));

    expect(mockEncode).toHaveBeenCalledWith(
      expect.objectContaining({
        token: expect.objectContaining({ id: "user_1", sub: "user_1", email: "alice@x.com" }),
        secret: "test-secret",
      }),
    );

    const redirectUrl: URL = mockRedirect.mock.calls[0][0] as URL;
    expect(redirectUrl.pathname).toBe("/dashboard");

    expect(mockSetCookie).toHaveBeenCalledWith(
      "authjs.session-token",
      "signed.jwt.token",
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it("uses __Secure- cookie name in production", async () => {
    Object.defineProperty(process.env, "NODE_ENV", { value: "production", configurable: true });

    mockIsAdmin.mockResolvedValue(true);
    mockConsume.mockResolvedValue({ id: "user_1", email: "alice@x.com", name: "Alice" });
    mockEncode.mockResolvedValue("signed.jwt.token");

    await GET(makeRequest("http://localhost/api/admin/impersonate?token=x"));

    expect(mockEncode).toHaveBeenCalledWith(
      expect.objectContaining({ salt: "__Secure-authjs.session-token" }),
    );
    expect(mockSetCookie).toHaveBeenCalledWith(
      "__Secure-authjs.session-token",
      "signed.jwt.token",
      expect.anything(),
    );

    Object.defineProperty(process.env, "NODE_ENV", { value: "test", configurable: true });
  });
});

