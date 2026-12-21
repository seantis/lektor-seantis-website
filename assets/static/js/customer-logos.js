(() => {
    const gallery = document.querySelector('.customer-gallery');
    if (!gallery) return;

    const track = gallery.querySelector('.customer-logos');
    const logos = Array.from(track.querySelectorAll('a'));
    const tools = gallery.querySelector('.customer-tools');
    const status = tools.querySelector('[role="status"]');
    const desktop = matchMedia('(min-width: 40em)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const number = value => String(value).padStart(2, '0');

    let page = 0;
    let pageSize = 0;
    let pages = [];
    let inView = false;
    let overLogos = false;
    let timer;

    function schedule() {
        clearTimeout(timer);
        const focus = document.activeElement;
        const navigating = gallery.contains(focus) && focus.matches(':focus-visible');
        if (reducedMotion.matches || pages.length < 2 || !inView || document.hidden ||
            overLogos || navigating || track.contains(focus)) return;

        timer = setTimeout(() => move(1, true), 6000);
    }

    function select(index, automatic = false) {
        page = index;
        pages.forEach((group, i) => { group.inert = i !== page; });
        tools.querySelector('.current').textContent = number(page + 1);
        tools.style.setProperty('--progress', (page + 1) / pages.length);
        const start = page * pageSize;
        const end = Math.min(start + pageSize, logos.length);
        // Only announce manual page changes to screen readers.
        status.textContent = automatic ? '' : gallery.dataset.range
            .replaceAll('{start}', start + 1)
            .replaceAll('{end}', end)
            .replaceAll('{total}', logos.length);
        schedule();
    }

    function offset(index) {
        return pages[index].offsetLeft - pages[0].offsetLeft;
    }

    // Keep the same logo in view when switching between four and two columns.
    function render() {
        const focused = logos.indexOf(document.activeElement);
        const first = focused >= 0 ? focused : page * pageSize;
        pageSize = desktop.matches ? 8 : 4;
        page = Math.floor(first / pageSize);
        tools.hidden = logos.length <= pageSize;
        track.classList.toggle('is-paged', !tools.hidden);

        pages = [];
        if (tools.hidden) {
            clearTimeout(timer);
            track.replaceChildren(...logos);
            gallery.removeAttribute('aria-roledescription');
            status.textContent = gallery.dataset.all.replaceAll('{total}', logos.length);
        } else {
            for (let i = 0; i < logos.length; i += pageSize) {
                const group = document.createElement('div');
                group.className = 'customer-page';
                group.append(...logos.slice(i, i + pageSize));
                pages.push(group);
            }
            track.replaceChildren(...pages);
            gallery.setAttribute('aria-roledescription', gallery.dataset.carousel);
            tools.querySelector('.total').textContent = number(pages.length);
            select(page);
            track.scrollLeft = offset(page);
        }

        if (focused >= 0) logos[focused].focus({preventScroll: true});
        if (window.AOS) AOS.refresh();
    }

    function move(step, automatic = false) {
        const index = (page + step + pages.length) % pages.length;
        const wrap = Math.abs(index - page) > 1;
        const focusLogo = logos.includes(document.activeElement);
        select(index, automatic);
        track.scrollTo({
            left: offset(index),
            behavior: reducedMotion.matches || wrap ? 'instant' : 'smooth'
        });
        if (focusLogo) logos[index * pageSize].focus({preventScroll: true});
    }

    reducedMotion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    gallery.addEventListener('focusin', schedule);
    gallery.addEventListener('focusout', schedule);
    track.addEventListener('pointerenter', () => {
        overLogos = true;
        clearTimeout(timer);
    });
    track.addEventListener('pointerleave', () => {
        overLogos = false;
        schedule();
    });
    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.intersectionRatio >= 0.5;
        schedule();
    }, {threshold: 0.5});
    observer.observe(track);

    tools.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => move(Number(button.dataset.step)));
    });
    gallery.addEventListener('keydown', event => {
        if (!pages.length || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
        }
    });

    // Synchronise the counter and keyboard navigation after a swipe.
    let settle;
    track.addEventListener('scroll', () => {
        clearTimeout(settle);
        settle = setTimeout(() => {
            if (pages.length < 2) return;
            const index = Math.round(track.scrollLeft / offset(1));
            if (pages[index] && index !== page) select(index);
        }, 90);
    });

    desktop.addEventListener('change', render);
    render();
})();
