(() => {
    const query = new URLSearchParams(location.search).get('q')?.trim();
    if (!query) return;

    const languageLink = document.querySelector('.language-switch a');
    if (languageLink) languageLink.search = new URLSearchParams({q: query});

    const main = document.querySelector('main[data-index]');
    const messages = JSON.parse(main.dataset.messages);
    const format = (message, values) => message.replace(/\{(\w+)\}/g, (_, key) => values[key]);
    const help = document.getElementById('search-help');
    const status = document.querySelector('.page-intro .lead');
    const template = document.getElementById('search-result');
    const pager = main.querySelector('.slider-pagination');

    document.getElementById('tipue_search_input').value = query;
    document.title = format(messages.title, {query});
    document.querySelector('.page-intro h1').textContent = format(messages.heading, {query});
    status.setAttribute('role', 'status');
    status.textContent = messages.loading;
    help.hidden = true;

    const normalize = value => value.toLowerCase().normalize('NFD')
        .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const phrase = normalize(query);
    const terms = phrase.split(' ');

    function score(page) {
        const title = normalize(page.title);
        if (title === phrase) return 100;

        // Prefer pages and named sections to dated posts with similar titles.
        const tags = normalize(page.tags);
        const body = normalize(page.text);
        const matches = field => terms.every(term => field.includes(term));
        const text = ` ${title} ${tags} ${body} `;
        if (!matches(text)) return 0;
        // Keep partial body matches as a fallback. For example, searching for
        // Pilatus should not include every page mentioning Pilatusstrasse.
        if (!matches(title) && !terms.every(term => text.includes(` ${term} `))) return 1;
        if (page.url.endsWith('#team') && body.includes(phrase)) return 55;
        let points = matches(title) ? 40 : matches(tags) ? 25 : 10;
        if (text.includes(` ${phrase} `)) points += 5;
        if (!page.date) points += 8;
        if (title.includes(phrase)) points += 3;
        if (page.url.includes('#') && matches(title)) points += 5;
        return points;
    }

    function excerpt(text) {
        if (text.length <= 175) return text;
        const position = text.toLowerCase().indexOf(terms[0]);
        const start = position > 120 ? text.lastIndexOf(' ', position - 45) + 1 : 0;
        const part = text.slice(start, start + 175);
        return (start ? '… ' : '') + (start + 175 < text.length
            ? part.replace(/,?\s+\S*$/, '') + ' …' : part);
    }

    function render(matches, page = 1) {
        const size = 7;
        const pages = Math.ceil(matches.length / size);
        const start = (page - 1) * size;
        main.querySelectorAll('.post-entry').forEach(link => link.remove());
        for (const [index, item] of matches.slice(start, start + size).entries()) {
            const link = template.content.firstElementChild.cloneNode(true);
            link.href = item.url;
            link.querySelector('.search-section').textContent = item.section;
            const heading = link.querySelector('h2');
            heading.id = `result-${start + index}`;
            heading.textContent = item.title;
            link.setAttribute('aria-labelledby', heading.id);
            if (item.text) link.querySelector('p').textContent = excerpt(item.text);
            else link.querySelector('p').remove();
            pager.before(link);
        }

        pager.hidden = pages < 2;
        if (pager.hidden) return;
        const number = value => String(value).padStart(2, '0');
        pager.querySelector('.current').textContent = number(page);
        pager.querySelector('.total').textContent = number(pages);
        pager.querySelector('.slider-progress').style.setProperty('--progress', page / pages);
        pager.querySelector('[aria-current]').textContent = format(messages.page, {page, pages});
        for (const button of pager.querySelectorAll('[data-step]')) {
            const next = page + Number(button.dataset.step);
            button.disabled = next < 1 || next > pages;
            button.onclick = () => {
                render(matches, next);
                const first = main.querySelector('.post-entry');
                first.focus({ preventScroll: true });
                first.scrollIntoView({ block: 'start' });
            };
        }
    }

    async function searchIndex() {
        if (!phrase) return [];
        const response = await fetch(main.dataset.index);
        if (!response.ok) throw new Error(response.status);
        const { pages } = await response.json();
        const matches = pages.filter(page => /^\/(?![\\/])/.test(page.url))
            .map(page => ({ ...page, score: score(page) }))
            .filter(page => page.score)
            .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date));
        return matches[0]?.score > 1 ? matches.filter(page => page.score > 1) : matches;
    }

    searchIndex().then(matches => {
        if (matches.length) {
            const count = matches.length;
            status.textContent = format(count === 1 ? messages.one : messages.other, {count});
            render(matches);
        } else {
            status.textContent = messages.empty;
            help.hidden = false;
        }
    }).catch(() => {
        status.textContent = messages.unavailable;
        help.hidden = false;
    });
})();
