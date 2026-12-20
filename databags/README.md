# Editing sidebars

`databags/page_sidebars.json` maps page paths to sidebar content. Use `role` for
the personal contact card or `topics` for section links and the shared «Kontakt»
section. Each topic key matches the `id` of a heading in the page body. Pages
without an entry keep their single column.

To suggest related News and Blog articles, add the new article path to a topic
in `databags/post_topics.json`. Use paths such as `/blog/nachvollziehbarkeit-planauflage`
without a trailing slash. Topic and article order determine priority. The sidebar
shows up to three published matches and disappears when there are none.
