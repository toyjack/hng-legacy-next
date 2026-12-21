---
name: hng-glyph-research
description: Research the historical glyph forms (字体・字形) of Chinese characters with the HNG dataset (漢字字体規範史データセット) through the hng MCP tools. Use when the user asks how a kanji/hanzi was written in manuscripts or prints of a period or region, wants to compare forms of several characters, browse a source, check variants, or cite HNG glyphs.
---

# Glyph research with HNG

HNG (Hanzi Normative Glyphs, 漢字字体規範史データセット) holds glyph images of Chinese characters cut from 63 Chinese, Japanese and Korean manuscripts and printed editions, from the 6th century onward. The `hng` MCP server (tools `hng_*`) searches it read-only and returns exactly what the website https://hng-next.kojisho.com shows.

## Choosing a tool

| Question | Tool |
|---|---|
| How was 京 written across the sources? | `hng_search_character` (char = one character; a variant finds its headword too) |
| Compare 京 and 東 (up to 20 characters) source by source | `hng_compare_characters` |
| Which sources are there, of a type or period? | `hng_list_books` (types, from, to) |
| One source's bibliography and counts | `hng_get_book` |
| Every glyph in one source, page by page | `hng_get_book_glyphs` (follow `has_more`) |
| What does this particular glyph look like? | `hng_get_glyph_image` (book id + glyph_num) |

Narrow with `types` (CM Chinese manuscripts, CP Chinese prints, JM Japanese manuscripts, JP Japanese prints, K Korean sources, X other) and `from` / `to` (years, compared with `date_order`).

For questions over the whole dataset (counts, statistics, every character of a period), do not page through the tools: use the dataset download at https://hng-next.kojisho.com/data (JSON and CSV with books, headwords and glyphs tables; field guide in the README file).

## Reading results correctly

- **Look before describing.** The data says *which* glyphs exist, not what they look like. Before you describe a form (a dot added, a stroke missing, a component changed), fetch the images with `hng_get_glyph_image` and describe what you see; say when a description is your reading of the image.
- **Dates.** `date` is the dating as written ("754-755", "9-10C", "8C初"). `date_order` is only a sort key (books are ordered by date_order, then file code); never report it as the date of a source.
- **Headwords and variants.** A query can match several headwords (as the entry itself or as a listed variant). Keep glyphs apart by their headword (`entry`, `main_id`) and say which headword a form belongs to.
- **`standard`** is true only when the bibliography explicitly marks the source 標準; false means "not marked", not "non-standard".
- **`glyphs`** is copied verbatim from the dataset and its meaning is undocumented: do not interpret it.
- **`occurrences`** is how often that form appears in that source (the site's "N例"); the occurrence card (`card_url`, in CHISE) lists them.
- **Absence.** "No glyph in HNG" means only that none of these 63 sources was recorded for the character, not that the form did not exist. Say so.

## Answering

- Arrange findings chronologically, and by region when it matters (China / Japan / Korea, manuscript / print).
- Give each claim its evidence: the source (short name and date as written) and the glyph's page or image link. Every result carries `url`, the page the user can open to check.
- Cite the data as: © 漢字字体規範史データセット保存会, Hanzi Normative Glyphs (HNG) Dataset, with the page URL and access date. The data is licensed CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); adapted data must be shared under the same license.
