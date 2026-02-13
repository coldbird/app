import axios from "axios";
import type { AxiosInstance, AxiosRequestConfig } from "axios";

/**
 * Pre-configured Axios instance for external HTTP calls.
 * All services should import `http` instead of using raw `fetch`.
 */
export const http: AxiosInstance = axios.create({
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Typed GET helper that returns `T | null` (mirrors the old cfFetch pattern).
 */
export async function httpGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.get<T>(url, config);
    return res.data;
  } catch {
    return null;
  }
}

/**
 * Typed POST helper that returns `T | null`.
 */
export async function httpPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.post<T>(url, data, config);
    return res.data;
  } catch {
    return null;
  }
}

/**
 * Typed PATCH helper that returns `T | null`.
 */
export async function httpPatch<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.patch<T>(url, data, config);
    return res.data;
  } catch {
    return null;
  }
}

/**
 * Typed DELETE helper that returns `T | null`.
 */
export async function httpDelete<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<T | null> {
  try {
    const res = await http.delete<T>(url, config);
    return res.data;
  } catch {
    return null;
  }
}
