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

German pages keep their original URLs. For US English, add `contents+en.lr`
next to the page's `contents.lr`. Use `_slug` for the English URL under `/en/`.
Keep News and Blog in their original languages. Older articles marked with
`-en` or a `lang` override retain their language within the original archive.

Lektor inherits missing fields. Translate all visible text, including summaries,
links, and image descriptions. Set a field such as `links:` explicitly to an
empty value to omit it. Dates, images, and story priorities can be shared.
Use final English URLs in Markdown links and the original paths for attachments.
Use record paths with the `url` filter in templates.

For English pages, use `page_sidebars_en.json` and `page_metadata_en.json`.
Both use the same record paths as the German files. Match topic keys to
the English heading IDs.

Add the lead image description in the editor's **Image description** field.
`image_descriptions.json` supplies defaults for the original pages. English
pages use their own descriptions. Update both when replacing an image.

## Template translations

Edit the `msgstr` for a given key in
[`de_CH`](../translations/de_CH/LC_MESSAGES/messages.po) or
[`en_US`](../translations/en_US/LC_MESSAGES/messages.po). This includes the
homepage slides, navigation, team biographies, and messages used by JavaScript.
Lektor reads the PO files directly and tracks them as build dependencies.
Page content stays in the corresponding `.lr` files.

Use literal keys such as `{{ _('nav.about') }}` in templates. After adding
or removing keys, run these commands from the project root and fill in both
catalogs. Keep placeholders such as `%(awards)s` and `{count}` intact.
Only use `|safe` for reviewed HTML, before `|format` so link values are escaped.

```sh
pot=$(mktemp)
env/bin/pybabel extract -F babel.cfg --sort-output --add-location=file -o "$pot" .
env/bin/pybabel update -i "$pot" -d translations -w 96 --no-fuzzy-matching --ignore-pot-creation-date
```

Check the catalogs, language switches, internal links, archive exclusions,
search results, and sitemap after building.

```sh
env/bin/lektor build
env/bin/python scripts/check_translations.py "$(env/bin/lektor project-info --output-path)"
```

## Open Graph previews

Use `og_title` and `og_description` in the language's page metadata to customize a
shared link without changing its browser title or search description.

Attach `og_image.jpg` or `og_image.png` to a page for a dedicated preview.
Alternatively, set `og_image` to a site path such as `/careers/team.jpg`.
This path takes priority. Add `og_image_alt` if the preview differs from
the lead image. Otherwise, the lead image description is reused.

Without a dedicated preview, Lektor uses the page's lead image. Previews
keep their aspect ratio and are at most 1200 pixels wide. The office photo
is used when the image is missing, smaller than 600 × 300 pixels, lacks a
description or is in a format other than JPEG or PNG.
