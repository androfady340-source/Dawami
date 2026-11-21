import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !path.includes(`${join("src", "test")}`) ? [path] : [];
  });
}

// DAWAMI must not offer Lovable sign-in or depend on Lovable's managed login flow.
describe("Sign-in providers", () => {
  it("does not depend on the Lovable sign-in package", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(Object.keys(deps)).not.toContain("@lovable.dev/cloud-auth-js");
  });

  it("never calls the Lovable OAuth helper from app code", () => {
    const offenders = sourceFiles(join(root, "src")).filter((file) => {
      const code = readFileSync(file, "utf8");
      return (
        code.includes("@/integrations/lovable") || code.includes("lovable.auth.signInWithOAuth")
      );
    });
    expect(offenders).toEqual([]);
  });
});
