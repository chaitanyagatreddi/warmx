import { headers } from "next/headers";
import { viewerFrom } from "./access";

export async function getViewer() {
  return viewerFrom(await headers());
}
