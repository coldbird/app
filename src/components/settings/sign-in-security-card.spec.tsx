import { describe, it, expect } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import { SignInSecurityCard } from "./sign-in-security-card";

describe("SignInSecurityCard", () => {
  it("should link to the Authentik account page when configured", () => {
    render(<SignInSecurityCard accountUrl="https://auth.example.com/if/user/" />);

    expect(screen.getByRole("link", { name: /manage account/i }).getAttribute("href")).toBe(
      "https://auth.example.com/if/user/",
    );
  });

  it("should omit the link when Authentik is not configured", () => {
    render(<SignInSecurityCard accountUrl={null} />);

    expect(screen.queryByRole("link")).toBeNull();
  });
});
