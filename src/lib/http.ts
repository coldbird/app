import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";

/**
 * Pre-configured Axios instance for external HTTP calls.
 * All services should import `http` instead of using raw `fetch`.
 */
export const http: AxiosInstance = axios.create({
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Typed GET helper that returns `T | null`.
 * Logs error context to aid debugging — never silently swallows failures.
 */
export async function httpGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.get<T>(url, config);
    return res.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[httpGet] ${url} failed:`, message);
    return null;
  }
}

/**
 * Typed POST helper that returns `T | null`.
 * Logs error context to aid debugging — never silently swallows failures.
 */
export async function httpPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.post<T>(url, data, config);
    return res.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[httpPost] ${url} failed:`, message);
    return null;
  }
}

/**
 * Typed PATCH helper that returns `T | null`.
 * Logs error context to aid debugging — never silently swallows failures.
 */
export async function httpPatch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.patch<T>(url, data, config);
    return res.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[httpPatch] ${url} failed:`, message);
    return null;
  }
}

/**
 * Typed PUT helper that returns `T | null`.
 * Logs error context to aid debugging — never silently swallows failures.
 */
export async function httpPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.put<T>(url, data, config);
    return res.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[httpPut] ${url} failed:`, message);
    return null;
  }
}

/**
 * Typed DELETE helper that returns `T | null`.
 * Logs error context to aid debugging — never silently swallows failures.
 */
export async function httpDelete<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.delete<T>(url, config);
    return res.data;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[httpDelete] ${url} failed:`, message);
    return null;
  }
}
