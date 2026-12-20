from bs4 import BeautifulSoup
from lektor.pluginsystem import Plugin


def anchors(field):
    # Use Lektor's rendered URLs, including resolved paths to PDF attachments.
    if field:
        yield from BeautifulSoup(field.html, "html.parser").select("a[href]")


def link_label(link):
    # Older entries use "Description: URL" in a paragraph or list item.
    label = link.get_text(" ", strip=True)
    item = link.find_parent(["li", "p"])
    if not item or len(item.find_all("a")) != 1:
        return label or link["href"]

    text = item.get_text(" ", strip=True)
    prefix, _, suffix = text.rpartition(label) if label else ("", "", text)
    if suffix or not prefix:
        return text or link["href"]
    prefix = prefix.rstrip(": ")
    if label.startswith(("http://", "https://", "www.")):
        return prefix
    return f"{prefix} · {label}"


def project_links(story):
    seen = {
        link["href"].rstrip("/")
        for field in (story["customer"], story["technology"])
        for link in anchors(field)
    }
    links = []
    for link in anchors(story["links"]):
        href = link["href"]
        key = href.rstrip("/")
        if key not in seen:
            links.append((href, link_label(link)))
            seen.add(key)
    return links


def related_posts(post):
    """Show up to three articles in editorial order from shared topics."""
    topics = post.pad.databags.get_bag("post_topics") or {}
    # Older articles have separate German and English (-en) records.
    seen = {post.path.removesuffix("-en")}
    related = []
    for paths in topics.values():
        if post.path not in paths:
            continue
        for path in paths:
            key = path.removesuffix("-en")
            if key in seen:
                continue
            article = post.pad.get(path, alt=post.alt)
            if (
                article is None
                or not article.is_discoverable
                or article["_model"] not in ("news-post", "blog-post")
                or not (article["title"] or "").strip()
            ):
                continue
            seen.add(key)
            related.append(article)
            if len(related) == 3:
                return related
    return related


class ProjectLinksPlugin(Plugin):
    name = "Project links"

    def on_setup_env(self, **extra):
        self.env.jinja_env.globals["project_links"] = project_links
        self.env.jinja_env.globals["related_posts"] = related_posts
