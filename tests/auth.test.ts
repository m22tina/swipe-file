import { describe, expect, it, beforeAll } from "vitest";
import {
  checkPassword,
  createSessionToken,
  verifySessionToken,
  loginAllowed,
  recordFailedLogin,
  internalKey,
  verifyInternalKey,
} from "@/lib/auth";

beforeAll(() => {
  process.env.APP_PASSWORD = "correct horse battery";
});

describe("auth", () => {
  it("checks the password", () => {
    expect(checkPassword("correct horse battery")).toBe(true);
    expect(checkPassword("wrong")).toBe(false);
    expect(checkPassword("")).toBe(false);
  });

  it("signs and verifies sessions", () => {
    const token = createSessionToken();
    expect(verifySessionToken(token)).toBe(true);
    expect(verifySessionToken(token.replace(/.$/, "x"))).toBe(false);
    expect(verifySessionToken("9999999999999.forged")).toBe(false);
    expect(verifySessionToken(createSessionToken(0))).toBe(false); // expired
  });

  it("signs everyone out when the password changes", () => {
    const token = createSessionToken();
    process.env.APP_PASSWORD = "a different password";
    expect(verifySessionToken(token)).toBe(false);
    process.env.APP_PASSWORD = "correct horse battery";
  });

  it("rate-limits failed logins", () => {
    const id = "1.2.3.4";
    for (let i = 0; i < 8; i++) recordFailedLogin(id);
    expect(loginAllowed(id)).toBe(false);
    expect(loginAllowed("5.6.7.8")).toBe(true);
  });

  it("guards the background collector", () => {
    expect(verifyInternalKey(internalKey())).toBe(true);
    expect(verifyInternalKey("nope")).toBe(false);
    expect(verifyInternalKey(null)).toBe(false);
  });
});
