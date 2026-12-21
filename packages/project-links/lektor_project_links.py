from bs4 import BeautifulSoup
from lektor.context import get_ctx
from lektor.imagetools import Thumbnail, get_image_info, make_image_thumbnail
from lektor.pluginsystem import Plugin


def image_variants(src, widths, jpeg_quality=None):
    """Use Lektor's thumbnail builder for both attachments and static images."""
    ctx = get_ctx()
    # The search index also renders templates, but only extracts their text.
    if ctx.record is None:
        return []
    if isinstance(src, str):
        src = ctx.pad.resolve_url_path(ctx.url_to(src, absolute=True))
    if src is None:
        return []
    filename = getattr(src, "attachment_filename", src.source_filename)
    ctx.record_dependency(filename)
    with open(filename, "rb") as image:
        fmt, width, height = get_image_info(image)
    if fmt not in ("jpeg", "png") or not width:
        return []

    # Lektor uses the URL extension for the output format. For photos, also
    # encode the full-width candidate so the browser never loads the master.
    url_path = src.url_path
    if jpeg_quality is not None:
        url_path = url_path.rsplit(".", 1)[0] + ".jpg"

    variants = []
    for target in widths:
        if target >= width and jpeg_quality is None:
            variants.append(Thumbnail(src.url_path, width, height))
        else:
            variants.append(make_image_thumbnail(
                ctx, filename, url_path, width=min(target, width),
                upscale=False, quality=jpeg_quality
            ))
        if target >= width:
            break
    return variants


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
        self.env.jinja_env.globals["image_variants"] = image_variants
        self.env.jinja_env.globals["project_links"] = project_links
        self.env.jinja_env.globals["related_posts"] = related_posts
