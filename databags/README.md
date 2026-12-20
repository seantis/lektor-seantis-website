# Editing sidebars

`databags/page_sidebars.json` maps page paths to sidebar content. Use `role` for
the personal contact card or `topics` for section links and the shared «Kontakt»
section. Each topic key matches the `id` of a heading in the page body. Pages
without an entry keep their single column.

To suggest related News and Blog articles, add the new article path to a topic
in `databags/post_topics.json`. Use paths such as `/blog/nachvollziehbarkeit-planauflage`
without a trailing slash. Topic and article order determine priority. The sidebar
shows up to three published matches and disappears when there are none.

## Story recommendations

`related_stories.json` maps a success story's directory name to the directory
name of the story to recommend. Stories without a visible match show the link
to the full collection only.

## Images and languages

Add the lead image description in the editor's **Image description** field.
`image_descriptions.json` provides defaults for existing pages by path. Update
the description when replacing the image.

The default language is German. The site uses English for paths ending in
`-en`. Use `page_metadata.json` for exceptions by page path. Each entry
can override `lang`, the browser `title` or the search engine `description`.
These values leave the visible headline and lead unchanged.

## Open Graph previews

Use `og_title` and `og_description` in `page_metadata.json` to customise a
shared link without changing its browser title or search description.

Attach `og_image.jpg` or `og_image.png` to a page for a dedicated preview.
Alternatively, set `og_image` to a site path such as `/careers/team.jpg`.
This path takes priority. Add `og_image_alt` if the preview differs from
the lead image. Otherwise, the lead image description is reused.

Without a dedicated preview, Lektor uses the page's lead image. Previews
keep their aspect ratio and are at most 1200 pixels wide. The office photo
is used when the image is missing, smaller than 600 × 300 pixels, lacks a
description or is in a format other than JPEG or PNG.
