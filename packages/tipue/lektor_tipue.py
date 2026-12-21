import re
from json import dumps

from bs4 import BeautifulSoup
from lektor.build_programs import BuildProgram
from lektor.context import get_ctx
from lektor.pluginsystem import Plugin
from lektor.sourceobj import VirtualSourceObject
from lektor.utils import build_url


def split_to_list(value):
    return [item.strip() for item in value.split(',') if item.strip()]


def json_url(alt):
    return f'/static/js/tipuesearch_content_{alt}.json'


def plain_text(value):
    if hasattr(value, 'html'):
        soup = BeautifulSoup(value.html, 'html.parser')
        for block in soup.select('pre, script, style'):
            block.decompose()
        value = soup.get_text(' ', strip=True)
    text = ' '.join(str(value).split())
    # Some archived articles contain broken links left as text by Markdown.
    text = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', text.replace('**', ''))
    return re.sub(r' +([.,:;!?])', r'\1', text)


class TipueSource(VirtualSourceObject):

    def __init__(self, parent, plugin):
        VirtualSourceObject.__init__(self, parent)
        self.plugin = plugin

    @property
    def path(self):
        return build_url([self.parent.path, '@tipue', 'tipuesearch'])

    @property
    def url_path(self):
        return json_url(self.alt)

    def __getattr__(self, item):
        try:
            return self.plugin.config_value('tipuesearch', item)
        except KeyError:
            raise AttributeError(item)


class TipueBuilderProgram(BuildProgram):

    def produce_artifacts(self):
        sources = []
        for page in self.get_all_children():
            sources.extend(page.iter_source_filenames())
        self.declare_artifact(
            json_url(self.source.alt),
            sources=sources
        )

    def get_all_children(self):
        models = set(split_to_list(self.source.models))
        excluded = set(split_to_list(self.source.exclude))

        def walk(parent):
            # Lektor excludes hidden and non-discoverable records here.
            for child in parent.children:
                if child.alt == 'en' and child['_source_alt'] != 'en':
                    continue
                if child['_model'] in models and child.path not in excluded:
                    yield child
                    yield from walk(child)

        return walk(self.source.parent)

    def join_fields(self, page, fields):
        return ' '.join(
            plain_text(page[field]) for field in split_to_list(fields)
            if field in page and page[field]
        )

    def entries(self, page):
        title = self.join_fields(page, self.source.title)
        if not title:
            return
        entry = {
            'title': title,
            'text': self.join_fields(page, self.source.text),
            'tags': self.join_fields(page, self.source.tags),
            'url': page.url_path,
            'section': page.parent['title'] if page.parent.path != '/' else 'Seantis',
            'date': str(page['pub_date']) if 'pub_date' in page else '',
        }
        if page['_model'] == 'portrait' or page['_template'] == 'contact.html':
            # Team, location and publications are defined in shared templates.
            html = get_ctx().env.render_template(page['_template'], this=page)
            main = BeautifulSoup(html, 'html.parser').find('main')
            if page['_template'] == 'contact.html':
                entry['tags'] = plain_text(main.get_text(' ', strip=True))
                yield entry
                return
            for heading in main.select('section h2[id]'):
                section = heading.find_parent('section')
                names = ', '.join(name.get_text(strip=True) for name in section.select('.card h3'))
                heading.extract()
                yield {
                    'title': heading.get_text(strip=True),
                    'text': names or plain_text(section.get_text(' ', strip=True)),
                    'tags': plain_text(section.get_text(' ', strip=True)) if names else '',
                    'section': title,
                    'url': f"{page.url_path}#{heading['id']}",
                    'date': '',
                }
            intro = main.select_one('.sidebar-layout .page-text')
            if intro:
                entry['text'] += ' ' + plain_text(intro.get_text(' ', strip=True))
        yield entry

    def build_artifact(self, artifact):
        get_ctx().record_dependency(__file__)
        pages = [entry for page in self.get_all_children() for entry in self.entries(page)]
        with artifact.open('wb') as f:
            f.write(dumps({'pages': pages}, ensure_ascii=False).encode('utf-8'))


class TipuePlugin(Plugin):
    name = 'lektor-tipue'

    defaults = {
        'models': 'page',
        'title': 'title',
        'text': 'body',
    }

    def config_value(self, section, key):
        default_value = self.defaults.get(key, '')
        return self.get_config().get('%s.%s' % (section, key), default_value)

    def on_setup_env(self, **extra):

        def get_search_content():
            return json_url(get_ctx().source.alt)

        self.env.jinja_env.globals['tipue_search_content'] = get_search_content

        self.env.add_build_program(TipueSource, TipueBuilderProgram)

        @self.env.generator
        def generate_results(source):
            if source.path == '/':
                yield TipueSource(source, self)
