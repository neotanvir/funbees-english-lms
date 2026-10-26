import { headers } from "next/headers";

/**
 * Resolves site origin dynamically at request time using incoming request headers,
 * falling back to configured environment variables, or throwing a fatal error.
 * Prevents baking build-machine hostnames (e.g. localhost:3000) into dynamic metadata routes.
 */
export async function resolveRequestOrigin(): Promise<string> {
  let host: string | null = null;
  let proto = "https";

  try {
    const headerList = await headers();
    host = headerList.get("x-forwarded-host") || headerList.get("host");
    const forwardedProto = headerList.get("x-forwarded-proto");

    if (forwardedProto) {
      proto = forwardedProto.split(",")[0].trim();
    } else if (host) {
      proto = host.includes("localhost") || host.includes("127.0.0.1") ? "http" : "https";
    }
  } catch {
    // headers() might throw if invoked outside request context (e.g. during static build phase)
  }

  if (host) {
    return `${proto}://${host}`;
  }

  const envOrigin = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL;
  if (envOrigin && envOrigin.trim().length > 0) {
    return envOrigin.trim().replace(/\/+$/, "");
  }

  throw new Error(
    "[FATAL ORIGIN RESOLUTION ERROR] Unable to resolve site origin for dynamic metadata route. Provide incoming Host headers or configure NEXT_PUBLIC_SITE_URL / SITE_URL."
  );
}
