import { httpGet } from "@/lib/http";

interface IpInfoResponse {
  readonly ip: string;
  readonly city: string;
  readonly region: string;
  readonly country: string;
  readonly timezone: string;
  readonly loc?: string;
  readonly org?: string;
  readonly postal?: string;
}

export interface GeoData {
  readonly country: string;
  readonly state: string;
  readonly city: string;
  readonly timezone: string;
  readonly ip: string;
}

/**
 * Fetch geolocation data for an IP address via ipinfo.io.
 */
export async function getGeoFromIp(ip: string): Promise<GeoData | null> {
  const token = process.env.IPINFO_TOKEN;
  if (!token) {
    console.error("IPINFO_TOKEN not configured.");
    return null;
  }

  const data = await httpGet<IpInfoResponse>(
    `https://ipinfo.io/${ip}/json?token=${token}`,
  );

  if (!data) return null;

  return {
    country: data.country ?? "",
    state: data.region ?? "",
    city: data.city ?? "",
    timezone: data.timezone ?? "",
    ip: data.ip ?? ip,
  };
}
