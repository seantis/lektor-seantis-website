(() => {
    const figure = document.querySelector('.iron-triangle');
    if (!figure) return;

    const drawing = figure.querySelector('.triangle-drawing');
    const controls = figure.querySelector('.triangle-points');
    const caption = figure.querySelector('figcaption');

    function enable() {
        const svg = drawing.contentDocument;
        if (!svg?.getElementById('traditional-shape') || !controls.hidden) return;

        // An embedded SVG document only sees the system theme by default.
        const root = document.documentElement;
        const graphic = svg.querySelector('svg');
        const syncTheme = () => { graphic.dataset.theme = root.dataset.theme; };
        syncTheme();
        new MutationObserver(syncTheme).observe(root, { attributeFilter: ['data-theme'] });

        // One change to the brief. The traditional triangle grows, while
        // moving the agile tip sideways preserves its base and area.
        const offsets = { time: [-20, -26], cost: [20, -26], agreed: [0, 16], scope: [76, 0] };
        const corners = {};
        for (const button of controls.querySelectorAll('button')) {
            const key = button.dataset.factor;
            const icon = svg.getElementById(key);
            const [dx, dy] = offsets[key];
            const startX = icon.x.baseVal.value;
            const startY = icon.y.baseVal.value;
            const labels = svg.querySelectorAll('text.' + key);
            icon.style.setProperty('--direction', Math.atan2(dy, dx) + 'rad');
            corners[key] = { button, icon, labels, startX, startY, dx, dy };
        }
        const { time, cost, agreed, scope } = corners;
        const classic = svg.querySelectorAll('#traditional-shape polygon');
        const agile = svg.querySelectorAll('#agile-shape polygon');
        const methods = svg.querySelectorAll('.method');
        const choices = caption.querySelectorAll('[data-scenario]');
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        let expanded = false;
        let progress = 0;
        let frame;

        function describe(added) {
            if (expanded === added) return;
            expanded = added;
            graphic.classList.toggle('expanded', added);
            agreed.icon.setAttribute('href', added ? '#unlocked' : '#fixed');
            for (const { button } of Object.values(corners)) button.setAttribute('aria-pressed', added);
            for (const choice of choices) {
                const active = choice.dataset.scenario === (added ? 'request' : 'plan');
                if (choice.matches('button')) choice.setAttribute('aria-pressed', active);
                else choice.hidden = !active;
            }
        }

        function draw(t) {
            progress = t;
            for (const p of Object.values(corners)) {
                p.x = p.startX + p.dx * t;
                p.y = p.startY + p.dy * t;
                p.icon.setAttribute('x', p.x);
                p.icon.setAttribute('y', p.y);
                for (const label of p.labels) {
                    label.setAttribute('x', p.x);
                    label.setAttribute('y', p === agreed ? 283 + 9 * t : p.y - 37);
                }
                p.button.style.setProperty('--x', p.x);
                p.button.style.setProperty('--y', p.y);
            }

            // Keep each colour band at the same fraction of its edge.
            classic.forEach((layer, i) => {
                const fraction = i * 14 / 162;
                for (const [index, p] of [time, cost].entries()) {
                    const vertex = layer.points.getItem(index);
                    vertex.x = p.x + (agreed.x - p.x) * fraction;
                    vertex.y = p.y + (agreed.y - p.y) * fraction;
                }
                layer.points.getItem(2).y = agreed.y;
            });
            agile.forEach((layer, i) => {
                layer.points.getItem(1).x = scope.x;
            });

            // Move the labels and the gaps in the dashed outlines together.
            for (const label of methods) {
                label.setAttribute('transform', label.classList.contains('traditional')
                    ? `translate(158 ${123 - 13 * t})`
                    : `translate(${442 + 18 * t} 196)`);
            }
            const visibility = t > 0 ? 'visible' : 'hidden';
            svg.getElementById('traditional-plan').setAttribute('visibility', visibility);
            svg.getElementById('agile-plan').setAttribute('visibility', visibility);
        }

        function select(added) {
            cancelAnimationFrame(frame);
            describe(added);
            const from = progress;
            const to = added ? 1 : 0;
            if (from === to || reducedMotion.matches) return draw(to);
            const start = performance.now();
            function update(now) {
                const t = Math.min(1, Math.max(0, now - start) / 320);
                draw(to + (from - to) * (1 - t) ** 3);
                if (t < 1) frame = requestAnimationFrame(update);
            }
            frame = requestAnimationFrame(update);
        }

        function reveal() {
            const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
            const fits = figure.offsetHeight <= window.innerHeight - padding;
            const target = fits ? figure : caption;
            target.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        }

        for (const { button, dx, dy } of Object.values(corners)) {
            let drag;
            let moved = false;
            button.addEventListener('pointerdown', event => {
                if (event.button !== 0 || !event.isPrimary) return;
                button.setPointerCapture(event.pointerId);
                drag = {
                    id: event.pointerId, x: event.clientX, y: event.clientY,
                    scale: 600 / drawing.getBoundingClientRect().width, progress, expanded
                };
                moved = false;
            });
            button.addEventListener('pointermove', event => {
                if (event.pointerId !== drag?.id) return;
                const x = event.clientX - drag.x;
                const y = event.clientY - drag.y;
                if (!moved && Math.hypot(x, y) < 4) return;
                moved = true;
                cancelAnimationFrame(frame);
                const shift = (x * dx + y * dy) * drag.scale / (dx * dx + dy * dy);
                draw(Math.max(0, Math.min(1, drag.progress + shift)));
                describe(progress >= .5);
            });
            button.addEventListener('pointerup', event => {
                if (event.pointerId !== drag?.id) return;
                // A feature is either in the brief or out. Finish the gesture
                // at the nearer of the two plans.
                if (moved) select(expanded);
                drag = null;
            });
            button.addEventListener('lostpointercapture', () => {
                if (drag && moved) select(drag.expanded);
                drag = null;
            });
            button.addEventListener('click', event => {
                if (moved && event.detail) return;
                select(!expanded);
                reveal();
            });
            button.addEventListener('keydown', event => {
                const direction = { ArrowUp: -dy, ArrowDown: dy, ArrowLeft: -dx, ArrowRight: dx }[event.key];
                if (!direction) return;
                event.preventDefault();
                select(direction > 0);
            });
        }
        for (const button of caption.querySelectorAll('button[data-scenario]')) {
            button.addEventListener('click', () => {
                select(button.dataset.scenario === 'request');
                reveal();
            });
        }
        figure.addEventListener('keydown', event => {
            if (event.key === 'Escape') select(false);
        });
        draw(0);
        controls.hidden = false;
        caption.hidden = false;
    }

    drawing.addEventListener('load', enable);
    enable();
})();
