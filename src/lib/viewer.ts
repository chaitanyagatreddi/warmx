import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export async function getViewer() {
  return getIdentity(await headers());
}
