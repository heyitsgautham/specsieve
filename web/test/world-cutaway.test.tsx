// Scene 01's drawn pieces and the scene that places them, rendered to static markup.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WorldCutaway } from "../components/WorldCutaway";
import { Building, COL_W, JOINT, JointCage, Specimen } from "../components/WorldCutawayParts";
import { SAMPLE } from "../lib/engine";

const count = (html: string, s: string) => html.split(s).length - 1;
const svg = (el: React.ReactElement) => renderToStaticMarkup(<svg>{el}</svg>);

describe("Building", () => {
  it("starts undrawn, every stroke dashed out of sight", () => {
    const html = svg(<Building t={0} />);
    expect(html).toContain('stroke-dashoffset="1"');
    expect(html).not.toContain('fill-opacity="1"');
  });

  it("stands fully drawn, solid and filled, once its windows have passed", () => {
    const html = svg(<Building t={20} />);
    expect(html).not.toContain("stroke-dasharray");
    // six columns on six footings
    expect(count(html, `width="${COL_W}"`)).toBeGreaterThanOrEqual(12);
  });
});

describe("JointCage", () => {
  it("leaves the ties and stirrups out of the joint itself", () => {
    const html = svg(<JointCage show={1} red={0} />);
    // 34 tie rows less the ones inside the joint, 44 stirrups less the ones inside the column
    const ties = count(html, 'stroke-width="0.55"');
    const stirrups = count(html, 'stroke-width="0.5"');
    expect(ties).toBeLessThan(34);
    expect(ties).toBeGreaterThan(25);
    expect(stirrups).toBeLessThan(44);
    expect(stirrups).toBeGreaterThan(38);
  });

  it("follows the right-hand column bar in red as the scene asks", () => {
    expect(svg(<JointCage show={1} red={0.4} />)).toMatch(/stroke="var\(--red\)" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/);
    expect(svg(<JointCage show={0} red={0} />)).toContain('<g opacity="0">');
  });

  it("centres on the floor-one joint", () => {
    expect(JOINT.x).toBe(536);
    expect(svg(<JointCage show={1} red={1} />)).toContain(`x1="${JOINT.x - COL_W / 2 + 4}"`);
  });
});

describe("Specimen", () => {
  const neck = (html: string) => {
    // the top edge's narrowest y, at the centre of the bar
    const ys = [...html.matchAll(/ 260 ([\d.]+) C/g)].map((m) => Number(m[1]));
    return ys[0];
  };

  it("necks as it is pulled: the waist narrows and the bar grows longer", () => {
    const rest = renderToStaticMarkup(<Specimen k={0} label={0} />);
    const pulled = renderToStaticMarkup(<Specimen k={1} label={1} />);
    expect(neck(rest)).toBe(107);
    expect(neck(pulled)).toBe(113.5);
    expect(rest).toContain("M 95 107");
    expect(pulled).toContain("M 72 107");
  });

  it("labels the elongation only once the label fades in", () => {
    expect(renderToStaticMarkup(<Specimen k={1} label={0} />)).toContain('<g opacity="0">');
    expect(renderToStaticMarkup(<Specimen k={1} label={1} />)).toMatch(/<g opacity="1">.*elongation<\/text>/);
  });
});

describe("WorldCutaway", () => {
  it("shows the city chip and the tender line by the end of the scene", () => {
    const html = renderToStaticMarkup(<WorldCutaway t={15} />);
    expect(html).toContain("Chennai");
    expect(html).toContain("Zone III");
    expect(html).toContain("Z = 0.16");
    expect(html).toContain(SAMPLE.clauseText);
  });
});
