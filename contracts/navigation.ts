import type { ViewState } from "./session";
import { normalizeNativeTarget } from "./modules";

export const DEFAULT_AUTHENTICATED_TARGET = "gateway";

export function parseNavigationHash(hash: string): ViewState {
  const parts = hash
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(part => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
  if (["legacy", "records", "native"].includes(parts[0]) && parts[1])
    return { kind: "native", target: normalizeNativeTarget(parts[1]) };
  if (!parts.length) return { kind: "native", target: DEFAULT_AUTHENTICATED_TARGET };
  return { kind: "native", target: "dashboard" };
}

export function navigationHash(target: string): string {
  return `#/native/${encodeURIComponent(normalizeNativeTarget(target))}`;
}
