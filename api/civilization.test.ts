import { describe, expect, it } from "vitest";
import {
  CIVILIZATION_WORLDS,
  accessibleCivilizationWorlds,
  civilizationWorldForTarget,
} from "@contracts/civilization";
import { canAccessTarget, type SessionAccess } from "@contracts/access-control";
import { MODULES } from "@contracts/modules";
import {
  DEFAULT_AUTHENTICATED_TARGET,
  navigationHash,
  parseNavigationHash,
} from "@contracts/navigation";

const owner: SessionAccess = { role: "owner", jobTitle: "Direction générale" };
const unassigned: SessionAccess = { role: "member", jobTitle: null };
const stockMember: SessionAccess = { role: "member", jobTitle: "Magasinier" };

function hasRealDestination(target: string): boolean {
  return MODULES.some(module =>
    module.target === target || module.actions?.some(action => action.target === target)
  );
}

describe("TORA Universal Living Civilization", () => {
  it("defines the six requested worlds with unique functions", () => {
    expect(CIVILIZATION_WORLDS.map(world => world.id)).toEqual([
      "nexus", "intelligence", "mesh", "connect", "studio", "trust",
    ]);
    for (const world of CIVILIZATION_WORLDS) {
      expect(world.items.length).toBeGreaterThan(0);
      expect(new Set(world.items.map(entry => entry.id)).size).toBe(world.items.length);
      for (const entry of world.items) {
        expect(hasRealDestination(entry.target), `${world.id}/${entry.id} -> ${entry.target}`).toBe(true);
      }
    }
  });

  it("makes the universal home, Studio, and Trust available without weakening existing guards", () => {
    for (const target of ["gateway", "civilization", "studio", "trust"]) {
      expect(canAccessTarget(unassigned, target)).toBe(true);
    }
    expect(canAccessTarget(unassigned, "assistant")).toBe(false);
    expect(canAccessTarget(unassigned, "backup")).toBe(false);
    expect(canAccessTarget(stockMember, "assistant")).toBe(true);
    expect(canAccessTarget(stockMember, "backup")).toBe(false);
    expect(canAccessTarget(owner, "backup")).toBe(true);
  });

  it("shows only functions the current specialty can actually open", () => {
    expect(accessibleCivilizationWorlds(owner)).toHaveLength(6);
    const limited = accessibleCivilizationWorlds(unassigned);
    expect(limited.map(world => world.id)).toEqual(["nexus", "connect", "studio", "trust"]);
    expect(limited.find(world => world.id === "nexus")?.items.map(entry => entry.target)).toEqual(["dashboard"]);
    expect(limited.find(world => world.id === "trust")?.items.map(entry => entry.target)).toEqual(["settings"]);
    expect(limited.flatMap(world => world.items).some(entry => entry.target === "backup")).toBe(false);
  });

  it("maps world destinations without changing legacy Nexus targets", () => {
    expect(civilizationWorldForTarget("dashboard")).toBe("nexus");
    expect(civilizationWorldForTarget("assistant")).toBe("intelligence");
    expect(civilizationWorldForTarget("network")).toBe("mesh");
    expect(civilizationWorldForTarget("connect")).toBe("connect");
    expect(civilizationWorldForTarget("excel:workbook")).toBe("studio");
    expect(civilizationWorldForTarget("users")).toBe("trust");
    expect(civilizationWorldForTarget("maint:home")).toBe("nexus");
  });
});

describe("universal navigation compatibility", () => {
  it("opens the blue Universal Gateway by default after authentication", () => {
    expect(DEFAULT_AUTHENTICATED_TARGET).toBe("gateway");
    expect(parseNavigationHash("").target).toBe("gateway");
    expect(parseNavigationHash("#/").target).toBe("gateway");
  });

  it("preserves direct native and legacy destinations", () => {
    expect(parseNavigationHash("#/native/dashboard").target).toBe("dashboard");
    expect(parseNavigationHash("#/native/assistant").target).toBe("assistant");
    expect(parseNavigationHash("#/legacy/view:excel").target).toBe("excel:workbook");
    expect(parseNavigationHash("#/native/maint%3Ahome").target).toBe("maint:home");
    expect(parseNavigationHash("#/native/%E0%A4%A").target).toBe("%E0%A4%A");
  });

  it("generates the same hash routes used by the workspace", () => {
    expect(navigationHash("gateway")).toBe("#/native/gateway");
    expect(navigationHash("civilization")).toBe("#/native/civilization");
    expect(navigationHash("maint:home")).toBe("#/native/maint%3Ahome");
    expect(navigationHash("view:excel")).toBe("#/native/excel%3Aworkbook");
  });
});
