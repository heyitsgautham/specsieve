import { describe, expect, it } from "vitest";
import config from "../next.config";
import { SECURITY_HEADERS } from "../lib/security-headers";

describe("next.config headers", () => {
  it("sets the security headers on every path", async () => {
    const rules = await config.headers!();
    expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }]);
  });

  it("forbids framing and MIME sniffing and drops the powered-by banner", () => {
    const h = Object.fromEntries(SECURITY_HEADERS.map(({ key, value }) => [key, value]));
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Permissions-Policy"]).toContain("camera=()");
    expect(config.poweredByHeader).toBe(false);
  });
});
