# How the solver decides

The solver reads the clause as text after every change, so it judges what the clause says, not what we meant it to say.

## 1. Read the clause

`parse.ts` finds the cited standard and edition, the grade phrase, the size range, the make phrase and the product phrase, each with its character span.
"Fe 500 grade or higher" reads as base grade Fe 500, open-ended.

## 2. Find the grades it admits

An open-ended phrase admits every IS 1786 grade whose minimum 0.2 percent proof stress is at least the base grade's.
For Fe 500 that is Fe 500, 500D, 500S, 550, 550D, 600, 650 and 700.

## 3. Decide whether the use code applies

The city comes from the IS 1893 (Part 1) Annex E name table, in English or Hindi.
The use comes from embedding the site text against labels such as school building and hospital building.
IS 13920 cl 1.1.1 makes the code mandatory for lateral load resisting RC systems in Zones III, IV and V, so an RC school in Chennai, Zone III, brings it in.

## 4. Check each admitted grade from the supplier's side

A supplier may ship the weakest bar a grade allows, so each check uses the grade's guaranteed value from Table 3, tightened by anything the clause itself adds.

| Rule | Clause | Fails when |
|---|---|---|
| Elongation at least 14.5 % | IS 13920 cl 5.3.1(a), Amd 2 | The guaranteed minimum is below 14.5 |
| Ratio at most 1.25 | cl 5.3.1(b) | The clause sets a ratio above 1.25. With no upper bound anywhere, the result is "not guaranteed" |
| Ratio at least 1.15 | cl 5.3.1(c) | The guaranteed minimum is below 1.15 |
| Grade 415, 500 or 550 only | cl 5.3.1(d) | The grade's strength is any other |
| Actual proof stress at most 20 % over the grade | cl 5.3.2 | A stated maximum exceeds the cap. With none, "not guaranteed" |

Fe 550D sits exactly on 14.5 %, and "at least" means it passes.

## 5. Name the worst case

The worst case is the admitted grade that fails the most checks, with ties broken by the higher grade.
On the sample clause, Fe 600, 650 and 700 each fail three, so Fe 700 is the worst case.

## 6. List the gaps and build the fixes

| Gap | Open while | Fix |
|---|---|---|
| Edition | The cited year is not the current edition | Cite IS 1786:2008 with Amendments 1 to 4 |
| Grade | An admitted grade fails elongation or the grade list | Name the grade at the same design strength that meets both, with a ratio floor under the cap, which is Fe 500D |
| Ratio | An admitted grade is not held to 1.15 to 1.25 | Write the range into the clause |
| Overstrength | Nothing caps the actual proof stress | Cap it at 500 × 1.20 = 600 N/mm2 |
| Ductility test | An admitted grade has an Agt minimum in IS 1786 Table 3 row (v), and the clause asks for no test, which footnote 2 leaves to the purchaser. Only the D and S grades have one, so a clause for Fe 415 alone has no such gap | Ask for the lowest minimum among the grades the clause admits and the grade the grade fix names, 5 percent on the sample, to be tested |
| Certification | The clause names no mark | Ask for the BIS Standard Mark under a licence covering the grade, per S.O. 3716(E) |

Each fix is a tracked change with a citation chip.
Rejecting one removes it, and the solver re-reads the clause.
The final text is the same whatever order the fixes land in, which a test pins.

## What "meets every written check" means

It means the clause now asks for everything these rules check.
It does not certify the steel, and the export lists the checks a person still owes.
