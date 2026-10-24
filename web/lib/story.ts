// What window.__story.summary() reports: the story numbers on screen in the current scene,
// read from the same solver state the components render, so the recorder can check them.
import type { StoryStats } from "@specsieve/engine/types";
import { BEFORE, STATS, counts, solveSample } from "./engine";
import { direct, type SceneId } from "./scenes";

export function summary(view: SceneId | "app", t: number): Partial<StoryStats> {
  switch (view) {
    case "01-world":
      return t >= 1.0 ? { city: STATS.city, zone: STATS.zone, z: STATS.z } : {};
    case "02-today":
      return { citedEdition: STATS.citedEdition };
    case "03-read": {
      const s = direct(view, t)!;
      return s.editionChip > 0
        ? { citedEdition: STATS.citedEdition, currentEdition: STATS.currentEdition, amendmentCount: STATS.amendmentCount, zone: STATS.zone, z: STATS.z }
        : { zone: STATS.zone, z: STATS.z };
    }
    case "04-hero": {
      const s = direct(view, t)!;
      const c = counts(BEFORE);
      const out: Partial<StoryStats> = {};
      if (s.showAdmitted) out.admittedBefore = c.admitted;
      if (s.line > 0) out.elongationMin = STATS.elongationMin;
      if (s.showBelow) out.belowElongation = Math.min(s.red, c.below);
      if (s.showGaps) out.gapsBefore = c.gaps;
      if (s.hatch > 0) out.notPermittedGrades = c.notPermitted;
      if (s.worst > 0) {
        out.worstGrade = BEFORE.worstCase!.grade;
        out.worstElongation = BEFORE.worstCase!.elongation;
      }
      return out;
    }
    case "05-fix": {
      const s = direct(view, t)!;
      const c = counts(solveSample(s.applied));
      const after = solveSample(s.applied);
      const out: Partial<StoryStats> = { admittedBefore: STATS.admittedBefore, gapsBefore: STATS.gapsBefore };
      out.admittedAfter = c.admitted;
      out.gapsAfter = c.gaps;
      if (s.applied.includes("fix-grade")) out.fixedGrade = after.admitted[0];
      if (after.requirements.tsYsRange) out.tsYsRange = after.requirements.tsYsRange;
      if (after.requirements.proofStressCap) out.overstrengthCap = after.requirements.proofStressCap;
      if (after.requirements.agtTested) out.agtMin = after.requirements.agtTested;
      return out;
    }
    case "06-allied": {
      const s = direct(view, t)!;
      const out: Partial<StoryStats> = {};
      if (s.amber) out.newerEditions = STATS.newerEditions;
      if (s.cert > 0) {
        out.qcoSo = STATS.qcoSo;
        out.qcoYear = STATS.qcoYear;
        out.qcoName = STATS.qcoName;
      }
      return out;
    }
    case "07-built":
      return { tableValuesTested: STATS.tableValuesTested, qcoSo: STATS.qcoSo };
    default:
      return {};
  }
}
