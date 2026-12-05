import "server-only";
import { connection } from "next/server";

/** Request-time clock (cacheComponents requires opting out of prerendering first). */
export async function requestNow(): Promise<Date> {
  await connection();
  return new Date();
}
