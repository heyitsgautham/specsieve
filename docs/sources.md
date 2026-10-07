# Sources

Every value below was checked on 8 October 2026.
We link to the published documents and ship none of them.

| What | Used for | Source |
|---|---|---|
| IS 1786:2008, fourth revision, CED 54, 4 amendments, cited by IS 13920:2016 and 61 more | Catalogue record, cited-by edges | [BIS Know Your Standards](https://www.services.bis.gov.in/php/BIS_2.0/bisconnect/knowyourstandards/Indian_standards/isdetails/ODE5NQ==) |
| IS 1786 editions 1961, 1966, 1979, 1985, 2008 | Edition history | Foreword, [archive.org gov.in.is.1786.2008](https://archive.org/details/gov.in.is.1786.2008) |
| IS 1786 Amendment 1, November 2012 | Adds Fe 415S and Fe 500S | Same item, `zIS1786Amd.1:2012.pdf` |
| IS 1786 Amendment 2, July 2013 | Table 3 ratio row for the S grades | Same item, `zIS1786Amd.2:2013.pdf` |
| IS 1786 Amendment 3, March 2017, Table 3 | All 66 Table 3 entries, 11 grades | Same item, `zIS1786Amd.3:2017.pdf`, page 2 |
| IS 1786 Amendment 4, July 2019, clause 2 and clause 13.4 | Cited editions in the allied table | Same item, `zIS1786Amd.4:2019.pdf` |
| IS 1786 clause 2, "encouraged to investigate the possibility of applying the most recent editions" | Allied table caption | IS 1786:2008 text, same item |
| IS 13920:2016, cl 1.1.1 and cl 5.3 | Zones where the code is mandatory, scope of the steel rules | [archive.org gov.in.is.13920.2016](https://archive.org/details/gov.in.is.13920.2016) |
| IS 13920 Amendment 2, November 2020, cl 5.3.1(a) to (d) and cl 5.3.2 | The five steel rules | Same item, `zIS13920Amd.2:2020.pdf` |
| IS 13920:2016 catalogue record, CED 39, 2 amendments | Catalogue | [BIS Know Your Standards](https://www.services.bis.gov.in/php/BIS_2.0/bisconnect/knowyourstandards/Indian_standards/isdetails/NTcyNA==) |
| IS 1893 (Part 1):2016, Annex E | 18 towns with zone and Z | [archive.org gov.in.is.1893.1.2016](https://archive.org/details/gov.in.is.1893.1.2016) |
| IS 1893 (Part 1):2025 withdrawn on 3 March 2026, 2016 edition reinstated | Why 2016 is current | [ETV Bharat](https://www.etvbharat.com/en/opinion/a-bold-policy-reversed-the-withdrawal-of-indias-2025-seismic-code-enn26031103638) |
| IS 456:2000, 6 amendments | Catalogue | [BIS Know Your Standards](https://www.services.bis.gov.in/php/BIS_2.0/bisconnect/knowyourstandards/Indian_standards/isdetails/MTEyNDk=) |
| IS 1608 (Part 1):2022, supersedes the 2018 edition | Allied table, newer edition | [Intertek Inform](https://www.intertekinform.com/en-us/standards/is-1608-part-1-2022-1169318_saig_bis_bis_3123546/) |
| IS 1599:2023, supersedes IS 1599:2012 | Allied table, newer edition | [standards.ie](https://shop.standards.ie/en-ie/standards/is-1599-2023-191062_saig_bis_bis_3327995) |
| IS 1387:1993 | Allied table | [archive.org](https://archive.org/details/gov.in.is.1387.1993) |
| IS 2770 (Part 1):1967 | Allied table | [law.resource.org](https://law.resource.org/pub/in/bis/S03/is.2770.1.1967.pdf) |
| IS 9417:2018, IS 2502:1963, IS 13620:1993, IS 16172:2023, IS 19068:2025, IS 16651:2017, IS 383:2016, IS 1893 (Part 3):2014 | Catalogue and near misses | BIS Know Your Standards pages linked in each `data/standards/*.json` |
| Steel and Steel Products (Quality Control) Order, 2024, S.O. 3716(E), 29 August 2024, serial 11 | Certification card and fix | [Ministry of Steel](https://steel.gov.in/sites/default/files/QCO%202024_notification_Eng.pdf) |
| BIS Care shows a licence's validity and the varieties in its scope | The licence check | [BIS](https://www.services.bis.gov.in/php/BIS_2.0/BISBlog/bis-care-app/) |
| paraphrase-multilingual-MiniLM-L12-v2, 384 dimensions, Apache 2.0 | Embeddings | [Hugging Face](https://huggingface.co/sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2), ONNX build [Xenova](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2), revision `2c4055b` |

## Typed by hand

Table 3 was typed from the rendered page image of Amendment 3, not from OCR, and typed a second time in `engine/test/table3.test.ts`.
The amendment prints Fe 500S's maximum proof stress as 650.0 N/mm2 and its elongation as 16.0 percent, and both copies hold those values.
