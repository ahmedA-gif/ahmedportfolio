const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const easeOut = 'cubic-bezier(.2,.7,.18,1)';

function setupReveals() {
    if (!motion.matches || !('IntersectionObserver' in window) || typeof document.body.animate !== 'function') return;
    const active = new Set();
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.unobserve(entry.target);
            const animation = entry.target.animate([
                { transform: 'translateY(18px)', opacity: 0.72 },
                { transform: 'translateY(0)', opacity: 1 },
            ], { duration: 510, easing: easeOut });
            active.add(animation);
            animation.finished.then(() => active.delete(animation), () => active.delete(animation));
        }
    }, { threshold: 0.12 });
    document.querySelectorAll('[data-reveal], .scroll-reveal').forEach(element => observer.observe(element));
    motion.addEventListener('change', () => {
        observer.disconnect();
        active.forEach(animation => animation.cancel());
    }, { once: true });
}

function setupChat() {
    const dialog = document.getElementById('portfolio-chat');
    const toggle = document.getElementById('chat-toggle');
    if (!dialog || !toggle || typeof dialog.showModal !== 'function') return;

    const form = dialog.querySelector('.chat-form');
    const input = form.elements.question;
    const messages = dialog.querySelector('.chat-messages');
    const quickQuestions = [...dialog.querySelectorAll('[data-question]')];
    const submit = form.querySelector('button');
    let tokenRequest;
    function getChatToken() {
        const inlineToken = form.elements.csrfmiddlewaretoken?.value;
        if (inlineToken) return inlineToken;
        if (!tokenRequest) {
            tokenRequest = fetch(dialog.dataset.tokenUrl, {cache:'no-store'})
                .then(response => response.json()).then(data => data.token)
                .catch(error => { tokenRequest = null; throw error; });
        }
        return tokenRequest;
    }
    let history = [];
    let pending = false;

    function addMessage(text, user = false, links = []) {
        const message = document.createElement('div');
        message.className = user ? 'chat-message chat-message-user' : 'chat-message';
        message.textContent = text;
        for (const link of links) {
            if (typeof link.url !== 'string' || !link.url.startsWith('/') || link.url.startsWith('//')) continue;
            const anchor = document.createElement('a');
            anchor.href = link.url;
            anchor.textContent = link.label;
            message.append(anchor);
        }
        messages.append(message);
        messages.scrollTop = messages.scrollHeight;
        return message;
    }

    async function ask(question, agent, label) {
        question = question.trim();
        if (!question || pending) return;

        pending = true;
        submit.disabled = true;
        quickQuestions.forEach(button => { button.disabled = true; });
        input.value = '';
        addMessage(label || question, true);
        const status = addMessage(agent ? 'NVIDIA · Generating a project example…' : 'Looking through Ahmed’s portfolio…');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), agent ? 35000 : 16000);
        let reply = 'The AI assistant is temporarily unavailable. Please try again shortly.';
        let links = [];
        let responseReceived = false;

        try {
            const response = await fetch(dialog.dataset.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': await getChatToken() },
                body: JSON.stringify({ question, history, agent }),
                signal: controller.signal,
            });
            const payload = await response.json();
            if (response.ok && typeof payload.reply === 'string' && Array.isArray(payload.links)) {
                reply = payload.reply;
                responseReceived = true;
                links = payload.links;
                if (!agent) history = [...history, question].slice(-4);
            } else if (payload.error) {
                reply = payload.error;
            }
        } catch {
            // The fallback message also covers aborted or non-JSON responses.
        } finally {
            clearTimeout(timeout);
            status.remove();
            const answer = addMessage(reply, false, links);
            if (motion.matches && responseReceived) {
                const node = answer.firstChild;
                const characters = Array.from(reply);
                const start = performance.now();
                const duration = Math.min(2500, characters.length * 12);
                answer.classList.add('typing');
                answer.setAttribute('aria-label', reply);
                function type(now) {
                    const follow = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 32;
                    const progress = motion.matches && dialog.open ? Math.min(1, (now - start) / duration) : 1;
                    node.data = characters.slice(0, Math.ceil(progress * characters.length)).join('');
                    if (progress < 1) requestAnimationFrame(type);
                    else answer.classList.remove('typing');
                    if (follow) messages.scrollTop = messages.scrollHeight;
                }
                type(start);
            }
            pending = false;
            submit.disabled = false;
            quickQuestions.forEach(button => { button.disabled = false; });
        }
    }

    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        dialog.showModal();
        Promise.resolve(getChatToken()).catch(() => {});
        toggle.setAttribute('aria-expanded', 'true');
        dialog.querySelector('.chat-close').focus();
    });
    dialog.querySelector('.chat-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
    });
    const project = document.querySelector('#agent-project');
    for (const button of document.querySelectorAll('[data-agent]')) {
        button.addEventListener('click', () => {
            toggle.click();
            ask(project.value, button.dataset.agent, button.textContent + ' · ' + project.selectedOptions[0].text);
        });
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        ask(input.value);
    });
    quickQuestions.forEach(button => button.addEventListener('click', () => {
        input.focus();
        ask(button.dataset.question);
    }));
}

setupReveals();
setupChat();

for (const card of document.querySelectorAll('.case-card, .cinema-services article, .contact-card, .service-card, .lab-dock a')) {
    let frame;
    let bounds;
    card.addEventListener('pointerenter', () => {
        bounds = card.getBoundingClientRect();
    });
    card.addEventListener('pointermove', event => {
        if (!bounds || event.pointerType !== 'mouse' || !motion.matches) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const x = (event.clientX - bounds.left) / bounds.width;
            const y = (event.clientY - bounds.top) / bounds.height;
            card.style.setProperty('--spot', `${x * 100}% ${y * 100}%`);
            card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-5px)`;
        });
    });
    card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        card.style.removeProperty('transform');
    });
}

// Lift lettering nearest the pointer without changing the accessible text.
for (const title of document.querySelectorAll('.case-body h3, .cinema-services h3, .archive-title, .lab-dock strong, .lab-panel h2, .footer-title a:first-child, .site-nav-links a, .cinema-section-heading h2, .lab-intro h1')) {
    const area = title.closest('.case-card,article,.lab-dock a,.lab-panel,.site-nav-links a') || title;
    let letters = [];
    let frame;
    area.addEventListener('pointerenter', event => {
        if (!motion.matches || event.pointerType !== 'mouse' || letters.length) return;
        const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        for (const node of nodes) {
            const parts = node.data.split(/(\s+)/).map(word => {
                if (!word.trim()) return word;
                const wrap = document.createElement('span');
                wrap.style.whiteSpace = 'nowrap';
                for (const char of word) {
                    const span = document.createElement('span');
                    span.className = 'kinetic';
                    span.textContent = char;
                    letters.push(span);
                    wrap.append(span);
                }
                return wrap;
            });
            node.replaceWith(...parts);
        }
    });
    area.addEventListener('pointermove', event => {
        if (!motion.matches || !letters.length) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            const rect = title.getBoundingClientRect();
            const centers = letters.map(letter => letter.getBoundingClientRect().left);
            letters.forEach((letter,index) => {
                const strength = Math.max(0,1-Math.abs(centers[index]-event.clientX)/Math.max(60,rect.width*.32));
                letter.style.translate = '0 '+(-.24*strength)+'em';
                letter.style.color = strength>.45 ? 'var(--ember)' : '';
                letter.style.fontWeight = String(700+Math.round(strength*100));
            });
        });
    });
    area.addEventListener('pointerleave', () => {
        cancelAnimationFrame(frame);
        letters.forEach(letter => letter.removeAttribute('style'));
    });
}
