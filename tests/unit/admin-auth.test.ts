import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { hash } from "bcryptjs";

// Capture the config lib/auth.ts hands to NextAuth, so the credentials
// provider's authorize() can be called directly.
const captured = vi.hoisted(() => ({ config: null as any }));
vi.mock("next-auth", () => ({
  default: (config: unknown) => {
    captured.config = config;
    return { handlers: {}, auth: vi.fn(), signIn: vi.fn(), signOut: vi.fn() };
  },
}));
vi.mock("next-auth/providers/credentials", () => ({ default: (options: unknown) => options }));

const findUnique = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique } } }));

await import("@/lib/auth");

const PASSWORD = "Correct-Horse-9";
let passwordHash: string;

function authorize(email: string, password: string) {
  return captured.config.providers[0].authorize({ email, password });
}

beforeAll(async () => {
  passwordHash = await hash(PASSWORD, 4);
});

beforeEach(() => findUnique.mockReset());

describe("admin-only sign-in", () => {
  it("sends sign-in to /admin/login", () => {
    expect(captured.config.pages.signIn).toBe("/admin/login");
    expect(captured.config.providers).toHaveLength(1);
  });

  it("lets an admin in with the right password", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@x.test", name: "Admin", image: null, role: "admin", passwordHash });
    await expect(authorize("a@x.test", PASSWORD)).resolves.toMatchObject({ id: "u1", role: "admin" });
  });

  it("refuses an admin with the wrong password", async () => {
    findUnique.mockResolvedValue({ id: "u1", email: "a@x.test", role: "admin", passwordHash });
    await expect(authorize("a@x.test", "wrong-password")).resolves.toBeNull();
  });

  it("refuses a customer even with the right password", async () => {
    findUnique.mockResolvedValue({ id: "u2", email: "c@x.test", role: "customer", passwordHash });
    await expect(authorize("c@x.test", PASSWORD)).resolves.toBeNull();
  });

  it("refuses an unknown email", async () => {
    findUnique.mockResolvedValue(null);
    await expect(authorize("nobody@x.test", PASSWORD)).resolves.toBeNull();
  });
});
