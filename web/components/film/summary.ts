// What window.__story.summary() reports in film mode: the story numbers on screen in each story
// view at scene second t, read from the same engine values and the same timings the views use.
import type { StoryStats } from "@specsieve/engine/types";
import { BEFORE, STATS, counts } from "@/lib/engine";
import type { SceneId } from "@/lib/scenes";
import { BUILT_AT } from "./Built";
import { FIX_AT, GRADE_FIX, STEPS } from "./FixPass";
import { HERO } from "./Hero";
import { LICENCE_AT } from "./Licence";
import { READ_AT } from "./ReadSite";
import { CHIP_AT } from "./World3D";

export function filmSummary(view: SceneId, t: number): Partial<StoryStats> {
  const c = counts(BEFORE);
  switch (view) {
    case "01-world":
      return t >= CHIP_AT ? { city: STATS.city, zone: STATS.zone, z: STATS.z } : {};
    case "02-today":
      return { citedEdition: STATS.citedEdition };
    case "03-read": {
      const out: Partial<StoryStats> = {};
      if (t >= READ_AT.pin) Object.assign(out, { city: STATS.city, zone: STATS.zone });
      if (t >= READ_AT.rule) out.elongationMin = STATS.elongationMin;
      return out;
    }
    case "04-hero": {
      const out: Partial<StoryStats> = {};
      if (t < 6.2) out.gradesInStandard = STATS.gradesInStandard;
      if (t >= 4.6) out.admittedBefore = c.admitted;
      if (t >= 9.0) out.elongationMin = STATS.elongationMin;
      if (t >= HERO.short) out.belowElongation = c.below;
      if (t >= HERO.worst) Object.assign(out, { worstGrade: BEFORE.worstCase!.grade, worstElongation: BEFORE.worstCase!.elongation });
      return out;
    }
    case "05-fix": {
      const landed = FIX_AT.filter((at) => t >= at + 0.6).length;
      const now = landed ? STEPS[landed - 1] : c;
      const out: Partial<StoryStats> = {
        elongationMin: STATS.elongationMin,
        currentEdition: STATS.currentEdition,
        admittedBefore: c.admitted,
        gapsBefore: c.gaps,
      };
      if (landed > GRADE_FIX) Object.assign(out, { admittedAfter: now.admitted, fixedGrade: STATS.fixedGrade });
      if (landed === FIX_AT.length) Object.assign(out, { gapsAfter: now.gaps, qcoYear: STATS.qcoYear });
      return out;
    }
    case "06-allied": {
      const out: Partial<StoryStats> = {};
      if (t >= LICENCE_AT.count) out.newerEditions = STATS.newerEditions;
      if (t >= LICENCE_AT.bundle) out.fixedGrade = STATS.fixedGrade;
      if (t >= LICENCE_AT.order) Object.assign(out, { qcoYear: STATS.qcoYear, qcoName: STATS.qcoName });
      return out;
    }
    case "07-built": {
      const out: Partial<StoryStats> = {};
      if (t >= BUILT_AT.counted) out.tableValuesTested = STATS.tableValuesTested;
      if (t >= BUILT_AT.cardA) Object.assign(out, { elongationMin: STATS.elongationMin, tsYsRange: STATS.tsYsRange });
      if (t >= BUILT_AT.cardB) Object.assign(out, { qcoSo: STATS.qcoSo, qcoName: STATS.qcoName });
      return out;
    }
    default:
      return {};
  }
}
