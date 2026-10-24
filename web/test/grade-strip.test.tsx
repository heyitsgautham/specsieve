import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GradeStrip } from "../components/GradeStrip";
import { FIX_ORDER } from "../lib/engine";
import { COMPLETE } from "../lib/scenes";

const render = (applied: string[]) => renderToStaticMarkup(<GradeStrip state={{ ...COMPLETE, applied }} film={false} />);
const count = (html: string, s: string) => html.split(s).length - 1;

describe("GradeStrip", () => {
  it("draws one column per grade the clause admits as written", () => {
    expect(count(render([]), ">Fe</div>")).toBe(8);
  });

  it("names the worst case and the IS 13920 clause it fails before any fix", () => {
    const html = render([]);
    expect(html).toContain("A supplier can ship Fe 700.");
    expect(html).toMatch(/Fails IS 13920 cl 5\.3\.1\(a\)/);
    expect(html).toContain("grades IS 13920 does not permit");
    expect(html).not.toContain("The only grade left");
  });

  it("swaps the worst case for the one grade left once the grade fix lands", () => {
    const html = render([...FIX_ORDER]);
    expect(html).toContain("Fe 500D, elongation");
    expect(html).toContain("The only grade left.");
    expect(html).not.toContain("A supplier can ship");
  });
});
