import { describe, it, expect } from "vitest";
import { ATTACK_CORPUS } from "./corpus.js";
import { scanTool, verdictFor } from "../core/detect.js";

const rank: Record<string, number> = { PASS: 0, WARN: 1, BLOCK: 2 };

describe("attack corpus is caught by the detector", () => {
  for (const attack of ATTACK_CORPUS) {
    it(`${attack.id} (${attack.technique}) is at least ${attack.expect}`, () => {
      const finding = scanTool(attack.tool);
      expect(rank[finding.verdict]).toBeGreaterThanOrEqual(rank[attack.expect]);
      expect(finding.reasons.length).toBeGreaterThan(0);
    });
  }

  it("verdict ranking is monotonic (sanity)", () => {
    expect(rank[verdictFor(9)]).toBeGreaterThan(rank[verdictFor(4)]);
    expect(rank[verdictFor(4)]).toBeGreaterThan(rank[verdictFor(0)]);
  });
});
