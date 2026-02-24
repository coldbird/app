/**
 * Reply Validators Tests — composeEmailSchema attachment size validation
 */

import { describe, it, expect } from "@jest/globals";
import { composeEmailSchema } from "./reply";

describe("composeEmailSchema — attachment size validation", () => {
  it("rejects attachment exceeding 5 MB", () => {
    // base64 ratio is ~4/3, so ~7.2M chars exceeds 5 MB decoded
    const hugeContent = "A".repeat(7_200_000);

    expect(() =>
      composeEmailSchema.parse({
        mailboxId: "mb1",
        to: "test@test.com",
        subject: "Test",
        htmlBody: "<p>test</p>",
        attachments: [
          {
            filename: "big.pdf",
            contentType: "application/pdf",
            content: hugeContent,
          },
        ],
      }),
    ).toThrow();
  });

  it("accepts attachment under 5 MB", () => {
    const result = composeEmailSchema.parse({
      mailboxId: "mb1",
      to: "test@test.com",
      subject: "Test",
      htmlBody: "<p>test</p>",
      attachments: [
        {
          filename: "small.txt",
          contentType: "text/plain",
          content: "aGVsbG8=",
        },
      ],
    });

    expect(result).toBeDefined();
  });
});
