/**
 * HTTP Utility Tests — httpGet, httpPost, httpPatch, httpDelete
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { http, httpGet, httpPost, httpPatch, httpDelete } from "./http";

describe("http instance", () => {
  it("should be an axios instance with defaults", () => {
    expect(http.defaults.timeout).toBe(30_000);
    expect(http.defaults.headers["Content-Type"]).toBe("application/json");
  });
});

describe("httpGet", () => {
  beforeEach(() => { jest.restoreAllMocks(); });

  it("should return data on success", async () => {
    jest.spyOn(http, "get").mockResolvedValue({ data: { id: 1, name: "test" } } as any);
    const result = await httpGet<{ id: number; name: string }>("https://api.example.com/data");
    expect(result).toEqual({ id: 1, name: "test" });
  });

  it("should return null on error", async () => {
    jest.spyOn(http, "get").mockRejectedValue(new Error("Network error"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpGet("https://api.example.com/fail");
    expect(result).toBeNull();
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("should handle non-Error exceptions", async () => {
    jest.spyOn(http, "get").mockRejectedValue("string error");
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpGet("https://api.example.com/fail");
    expect(result).toBeNull();
  });

  it("should pass config to axios", async () => {
    const spy = jest.spyOn(http, "get").mockResolvedValue({ data: {} } as any);
    await httpGet("https://api.example.com/data", { headers: { Authorization: "Bearer token" } });
    expect(spy).toHaveBeenCalledWith("https://api.example.com/data", { headers: { Authorization: "Bearer token" } });
  });
});

describe("httpPost", () => {
  beforeEach(() => { jest.restoreAllMocks(); });

  it("should return data on success", async () => {
    jest.spyOn(http, "post").mockResolvedValue({ data: { created: true } } as any);
    const result = await httpPost<{ created: boolean }>("https://api.example.com/create", { name: "test" });
    expect(result).toEqual({ created: true });
  });

  it("should return null on error", async () => {
    jest.spyOn(http, "post").mockRejectedValue(new Error("500"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpPost("https://api.example.com/create", {});
    expect(result).toBeNull();
  });

  it("should handle non-Error exceptions", async () => {
    jest.spyOn(http, "post").mockRejectedValue(42);
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpPost("https://api.example.com/create", {});
    expect(result).toBeNull();
  });

  it("should pass data and config", async () => {
    const spy = jest.spyOn(http, "post").mockResolvedValue({ data: {} } as any);
    await httpPost("https://api.example.com/create", { x: 1 }, { timeout: 5000 });
    expect(spy).toHaveBeenCalledWith("https://api.example.com/create", { x: 1 }, { timeout: 5000 });
  });
});

describe("httpPatch", () => {
  beforeEach(() => { jest.restoreAllMocks(); });

  it("should return data on success", async () => {
    jest.spyOn(http, "patch").mockResolvedValue({ data: { updated: true } } as any);
    const result = await httpPatch<{ updated: boolean }>("https://api.example.com/update", { name: "new" });
    expect(result).toEqual({ updated: true });
  });

  it("should return null on error", async () => {
    jest.spyOn(http, "patch").mockRejectedValue(new Error("fail"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpPatch("https://api.example.com/update", {});
    expect(result).toBeNull();
  });

  it("should handle non-Error exceptions", async () => {
    jest.spyOn(http, "patch").mockRejectedValue({ code: 500 });
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpPatch("https://api.example.com/update", {});
    expect(result).toBeNull();
  });
});

describe("httpDelete", () => {
  beforeEach(() => { jest.restoreAllMocks(); });

  it("should return data on success", async () => {
    jest.spyOn(http, "delete").mockResolvedValue({ data: { deleted: true } } as any);
    const result = await httpDelete<{ deleted: boolean }>("https://api.example.com/delete");
    expect(result).toEqual({ deleted: true });
  });

  it("should return null on error", async () => {
    jest.spyOn(http, "delete").mockRejectedValue(new Error("fail"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpDelete("https://api.example.com/delete");
    expect(result).toBeNull();
  });

  it("should handle non-Error exceptions", async () => {
    jest.spyOn(http, "delete").mockRejectedValue("string error");
    jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await httpDelete("https://api.example.com/delete");
    expect(result).toBeNull();
  });
});
