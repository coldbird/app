/**
 * Parser tests — BIND zone format returned by Stalwart `x:Domain/get.dnsZoneFile`.
 */

import { describe, it, expect } from "@jest/globals";
import { parseStalwartZoneFile } from "./stalwart-zone-parser";

const SAMPLE = `v1-ed25519-20260524._domainkey.coldbird.online. IN TXT "v=DKIM1; k=ed25519; p=RQTd"
v1-rsa-20260524._domainkey.coldbird.online. IN TXT (
    "v=DKIM1; k=rsa; p=MIIBIj"
    "AQAB"
)
coldbird.online. IN TXT "v=spf1 mx -all"
coldbird.online. IN MX 10 mail.coldbirds.com.
_dmarc.coldbird.online. IN TXT "v=DMARC1; p=reject"
_imaps._tcp.coldbird.online. IN SRV 0 1 993 mail.coldbirds.com.
mta-sts.coldbird.online. IN CNAME mail.coldbirds.com.
`;

describe("parseStalwartZoneFile", () => {
  it("parses single-line TXT", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const dkim1 = records.find((r) => r.name.startsWith("v1-ed25519-"));
    expect(dkim1).toEqual({
      type: "TXT",
      name: "v1-ed25519-20260524._domainkey.coldbird.online",
      content: "v=DKIM1; k=ed25519; p=RQTd",
    });
  });

  it("concatenates multi-line TXT continuations into one content string", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const dkim2 = records.find((r) => r.name.startsWith("v1-rsa-"));
    expect(dkim2).toEqual({
      type: "TXT",
      name: "v1-rsa-20260524._domainkey.coldbird.online",
      content: "v=DKIM1; k=rsa; p=MIIBIjAQAB",
    });
  });

  it("parses SPF TXT at apex", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const spf = records.find((r) => r.type === "TXT" && r.content.startsWith("v=spf1"));
    expect(spf).toEqual({
      type: "TXT",
      name: "coldbird.online",
      content: "v=spf1 mx -all",
    });
  });

  it("parses MX with priority + strips trailing dot from target", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const mx = records.find((r) => r.type === "MX");
    expect(mx).toEqual({
      type: "MX",
      name: "coldbird.online",
      content: "mail.coldbirds.com",
      priority: 10,
    });
  });

  it("parses DMARC TXT", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const dmarc = records.find((r) => r.type === "TXT" && r.content.startsWith("v=DMARC1"));
    expect(dmarc?.name).toBe("_dmarc.coldbird.online");
  });

  it("parses CNAME and strips trailing dot", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    const cname = records.find((r) => r.type === "CNAME");
    expect(cname).toEqual({
      type: "CNAME",
      name: "mta-sts.coldbird.online",
      content: "mail.coldbirds.com",
    });
  });

  it("ignores SRV records (out of scope)", () => {
    const records = parseStalwartZoneFile(SAMPLE);
    expect(records.find((r) => (r.type as string) === "SRV")).toBeUndefined();
  });

  it("returns empty array for empty input", () => {
    expect(parseStalwartZoneFile("")).toEqual([]);
  });

  it("skips blank lines and unrecognized records gracefully", () => {
    const input = `\n   \ncoldbird.online. IN MX 5 backup.coldbirds.com.\nbogus garbage line\n`;
    const records = parseStalwartZoneFile(input);
    expect(records).toEqual([
      { type: "MX", name: "coldbird.online", content: "backup.coldbirds.com", priority: 5 },
    ]);
  });
});
