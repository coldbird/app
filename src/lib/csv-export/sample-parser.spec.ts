import { parseSampleCsv, CsvParseError } from "./sample-parser";

describe("sample-parser", () => {
  describe("parseSampleCsv", () => {
    it("parses a simple CSV with headers and rows", () => {
      const csv = "Email,Name,Password\njohn@a.com,John,pass1\njane@b.com,Jane,pass2\n";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name", "Password"]);
      expect(result.previewRows).toHaveLength(2);
      expect(result.previewRows[0]).toEqual(["john@a.com", "John", "pass1"]);
    });

    it("handles BOM at the start of the file", () => {
      const csv = "\uFEFFEmail,Name\njohn@a.com,John\n";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name"]);
    });

    it("handles CRLF line endings", () => {
      const csv = "Email,Name\r\njohn@a.com,John\r\njane@b.com,Jane\r\n";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name"]);
      expect(result.previewRows).toHaveLength(2);
    });

    it("handles CR-only line endings", () => {
      const csv = "Email,Name\rjohn@a.com,John\r";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name"]);
      expect(result.previewRows).toHaveLength(1);
    });

    it("parses quoted fields with commas inside", () => {
      const csv = 'Email,Name\n"john@a.com","Doe, John"\n';
      const result = parseSampleCsv(csv);
      expect(result.previewRows[0]).toEqual(["john@a.com", "Doe, John"]);
    });

    it("parses quoted fields with escaped double quotes", () => {
      const csv = 'Name\n"He said ""hello"""\n';
      const result = parseSampleCsv(csv);
      expect(result.previewRows[0]).toEqual(['He said "hello"']);
    });

    it("returns at most 3 preview rows", () => {
      const csv = "H\nA\nB\nC\nD\nE\n";
      const result = parseSampleCsv(csv);
      expect(result.previewRows).toHaveLength(3);
    });

    it("throws CsvParseError for empty input", () => {
      expect(() => parseSampleCsv("")).toThrow(CsvParseError);
      expect(() => parseSampleCsv("   \n  \n")).toThrow(CsvParseError);
    });

    it("throws CsvParseError for duplicate headers", () => {
      const csv = "Email,Name,Email\njohn@a.com,John,john@a.com\n";
      expect(() => parseSampleCsv(csv)).toThrow(CsvParseError);
      expect(() => parseSampleCsv(csv)).toThrow(/[Dd]uplicate/);
    });

    it("throws CsvParseError for oversized input", () => {
      const huge = "A".repeat(257 * 1024);
      expect(() => parseSampleCsv(huge)).toThrow(CsvParseError);
      expect(() => parseSampleCsv(huge)).toThrow(/too large/);
    });

    it("handles header-only CSV (no data rows)", () => {
      const csv = "Email,Name,Password\n";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name", "Password"]);
      expect(result.previewRows).toHaveLength(0);
    });

    it("trims whitespace from headers", () => {
      const csv = " Email , Name \njohn@a.com,John\n";
      const result = parseSampleCsv(csv);
      expect(result.headers).toEqual(["Email", "Name"]);
    });
  });
});
