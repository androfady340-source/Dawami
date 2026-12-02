import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { authenticatedDestination } from "@/lib/access";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches the leave page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/leave");

    expect(matches.at(-1)?.routeId).toContain("leave");
  });

  it("matches the company subscription page", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/billing");

    expect(matches.at(-1)?.routeId).toContain("billing");
  });

  it("matches the platform owner dashboard", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/platform-owner");

    expect(matches.at(-1)?.routeId).toContain("platform-owner");
  });

  it("routes platform owners without an active company to the owner dashboard", () => {
    expect(authenticatedDestination([], true)).toBe("platform-owner");
    expect(authenticatedDestination([{ status: "active" }], true)).toBe("app");
  });
});
