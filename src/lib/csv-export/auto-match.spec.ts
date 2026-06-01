import { autoMatchHeaders } from "./auto-match";

describe("auto-match", () => {
  describe("autoMatchHeaders", () => {
    it("matches exact synonym 'email' to emailAddress", () => {
      const result = autoMatchHeaders(["email"]);
      expect(result.mapping["email"].field).toBe("emailAddress");
      expect(result.mapping["email"].confidence).toBe("auto");
      expect(result.matchedCount).toBe(1);
    });

    it("matches case-insensitive synonyms", () => {
      const result = autoMatchHeaders(["EMAIL", "Password", "SMTP Host"]);
      expect(result.mapping["EMAIL"].field).toBe("emailAddress");
      expect(result.mapping["Password"].field).toBe("password");
      expect(result.mapping["SMTP Host"].field).toBe("smtpHost");
      expect(result.matchedCount).toBe(3);
    });

    it("does not double-assign the same field", () => {
      const result = autoMatchHeaders(["email", "Email Address"]);
      const fields = Object.values(result.mapping)
        .filter((m) => m.field)
        .map((m) => m.field);
      const unique = new Set(fields);
      expect(unique.size).toBe(fields.length);
    });

    it("handles Instantly-style headers with high auto-match rate", () => {
      const instantlyHeaders = [
        "email",
        "password",
        "first_name",
        "last_name",
        "smtp_host",
        "smtp_port",
        "smtp_username",
        "imap_host",
        "imap_port",
        "imap_username",
        "daily_limit",
      ];
      const result = autoMatchHeaders(instantlyHeaders);
      // At least 90% auto-matched
      expect(result.matchedCount / instantlyHeaders.length).toBeGreaterThanOrEqual(0.9);
    });

    it("handles Smartlead-style headers", () => {
      const headers = [
        "From Email",
        "From Name",
        "SMTP Host",
        "SMTP Port",
        "SMTP Username",
        "SMTP Password",
        "IMAP Host",
        "IMAP Port",
        "IMAP Username",
        "IMAP Password",
      ];
      const result = autoMatchHeaders(headers);
      expect(result.matchedCount / headers.length).toBeGreaterThanOrEqual(0.9);
    });

    it("returns 'none' for completely unrecognizable headers", () => {
      const result = autoMatchHeaders(["xyzzyplugh123"]);
      expect(result.mapping["xyzzyplugh123"].field).toBeNull();
      expect(result.mapping["xyzzyplugh123"].confidence).toBe("none");
      expect(result.ambiguousCount).toBe(1);
    });

    it("returns 'suggested' for partially matching headers", () => {
      // "send limit" is somewhat related to "daily limit" but not an exact synonym
      const result = autoMatchHeaders(["sending_limit"]);
      const entry = result.mapping["sending_limit"];
      // Should either auto-match or suggest — definitely not 'none' for this close match
      expect(entry.confidence).not.toBe("none");
    });

    it("handles empty header list", () => {
      const result = autoMatchHeaders([]);
      expect(result.matchedCount).toBe(0);
      expect(result.ambiguousCount).toBe(0);
      expect(Object.keys(result.mapping)).toHaveLength(0);
    });
  });
});
