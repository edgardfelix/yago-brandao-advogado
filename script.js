/* =========================================================
   Clínica Odontológica — script.js (JS puro, sem dependências)
   ========================================================= */
(() => {
    "use strict";

    const root = document.documentElement;
    root.classList.add("js");

    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

    /* ---------- Hidratação de cards, avaliações extras e Maps ---------- */
    function parseJsonAttr(el, attrName) {
        if (!el) return [];
        const raw = el.getAttribute(attrName);
        if (!raw || raw.trim().startsWith("{{")) return [];
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    }

    const servicesCardsEl = $("#servicesCards");
    const extraCardsSlot = $("#extraCardsSlot");
    if (servicesCardsEl && extraCardsSlot) {
        const extraCards = parseJsonAttr(servicesCardsEl, "data-extra-cards");
        extraCards.forEach((item) => {
            if (!item || (!item.titulo && !item.desc)) return;
            const idx = Number.isFinite(Number(item.index)) ? Number(item.index) : "";
            const imgSrc = item.imageSrc || (idx ? `assets/card${idx}.jpg` : "");

            const article = document.createElement("article");
            article.className = "card tilt reveal";

            if (imgSrc) {
                const media = document.createElement("div");
                media.className = "card__media";
                const img = document.createElement("img");
                img.src = imgSrc;
                img.alt = item.titulo || "Serviço";
                img.loading = "lazy";
                media.appendChild(img);
                article.appendChild(media);
            }

            const body = document.createElement("div");
            body.className = "card__body";

            const h3 = document.createElement("h3");
            h3.textContent = item.titulo || "";

            const p = document.createElement("p");
            p.textContent = item.desc || "";

            body.appendChild(h3);
            body.appendChild(p);
            article.appendChild(body);
            extraCardsSlot.appendChild(article);
        });
    }

    const reviewsGridEl = $("#reviewsGrid");
    const extraReviewsSlot = $("#extraReviewsSlot");
    if (reviewsGridEl && extraReviewsSlot) {
        const extraReviews = parseJsonAttr(reviewsGridEl, "data-extra-reviews");
        extraReviews.forEach((item) => {
            if (!item || (!item.autor && !item.texto)) return;
            const notaNum = parseFloat(String(item.nota ?? "5").replace(",", "."));
            const notaSafe = Number.isFinite(notaNum) ? Math.min(5, Math.max(0, notaNum)) : 5;

            const article = document.createElement("article");
            article.className = "review-card tilt reveal";

            const quote = document.createElement("span");
            quote.className = "review-card__quote";
            quote.setAttribute("aria-hidden", "true");
            quote.innerHTML = "&ldquo;";

            const stars = document.createElement("div");
            stars.className = "stars review-card__stars";
            stars.dataset.rating = String(notaSafe);
            stars.setAttribute("aria-label", `Avaliação ${notaSafe} de 5`);

            const text = document.createElement("p");
            text.className = "review-card__text";
            text.textContent = item.texto || "";

            const author = document.createElement("p");
            author.className = "review-card__author";
            author.textContent = item.autor || "";

            article.appendChild(quote);
            article.appendChild(stars);
            article.appendChild(text);
            article.appendChild(author);
            extraReviewsSlot.appendChild(article);
        });
    }

    const mapIframe = $(".footer__map iframe");
    if (mapIframe) {
        const src = (mapIframe.getAttribute("src") || "").trim();
        if (!src || src.startsWith("{{")) {
            const addrEl = $(".footer__info p");
            const addrText = addrEl ? addrEl.textContent.trim() : "";
            const query = addrText && !addrText.startsWith("{{") ? addrText : "Brasil";
            mapIframe.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
        }
    }

    /* ---------- Ano no rodapé ---------- */
    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Imagens ausentes: esconde o ícone quebrado ---------- */
    $$("img").forEach((img) => {
        const mark = () => img.classList.add("is-broken");
        if (img.complete && img.naturalWidth === 0 && img.getAttribute("loading") !== "lazy") mark();
        else img.addEventListener("error", mark, { once: true });
    });

    /* ---------- Divisão de texto (letras ou palavras) ---------- */
    function splitText(el, { chars = false } = {}) {
        const text = el.textContent.replace(/\s+/g, " ").trim();
        if (!text) return;
        el.setAttribute("aria-label", text);
        el.textContent = "";
        let ci = 0;
        const words = text.split(" ");
        words.forEach((word, wi) => {
            const w = document.createElement("span");
            w.className = "word";
            w.setAttribute("aria-hidden", "true");
            if (chars) {
                [...word].forEach((ch) => {
                    const c = document.createElement("span");
                    c.className = "char";
                    c.style.setProperty("--ci", ci++);
                    c.textContent = ch;
                    w.appendChild(c);
                });
                ci++; // o espaço também ocupa um tempo
            } else {
                const inner = document.createElement("span");
                inner.className = "word__in";
                inner.style.setProperty("--wi", wi);
                inner.textContent = word;
                w.appendChild(inner);
            }
            el.appendChild(w);
            if (wi < words.length - 1) el.appendChild(document.createTextNode(" "));
        });
    }

    if (!reduceMotion) {
        const title = $(".hero__title");
        if (title) splitText(title, { chars: true });
        $$(".reveal-clip").forEach((el) => splitText(el));
    }

    /* ---------- Entrada do hero (após as fontes carregarem) ---------- */
    const start = () =>
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-loaded")));

    const fontsReady =
        document.fonts && document.fonts.ready
            ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))])
            : Promise.resolve();
    fontsReady.then(start);

    /* ---------- Estrelas (suporta notas fracionadas, ex.: 4.9) ---------- */
    $$(".stars").forEach((el) => {
        let rating = parseFloat(String(el.dataset.rating).replace(",", "."));
        if (!Number.isFinite(rating)) rating = 5; // placeholder ainda não preenchido
        rating = Math.min(5, Math.max(0, rating));
        for (let i = 0; i < 5; i++) {
            const s = document.createElement("span");
            s.className = "star";
            s.style.setProperty("--fill", Math.round(Math.min(1, Math.max(0, rating - i)) * 100) + "%");
            s.style.setProperty("--si", i);
            el.appendChild(s);
        }
        if (el.hasAttribute("aria-label")) el.setAttribute("role", "img");
    });

    /* ---------- Reveal on scroll com escalonamento entre irmãos ---------- */
    const groups = new Map();
    $$(".reveal").forEach((el) => {
        const parent = el.parentElement;
        const i = groups.get(parent) || 0;
        el.style.setProperty("--i", Math.min(i, 6));
        groups.set(parent, i + 1);
    });

    function countUp(scope) {
        if (reduceMotion) return;
        $$(".trustbar__item strong", scope).forEach((el) => {
            const raw = el.textContent;
            const m = raw.match(/\d+(?:[.,]\d+)?/);
            if (!m) return; // placeholder sem número: não anima
            const numStr = m[0];
            const sep = numStr.includes(",") ? "," : ".";
            const dec = numStr.includes(sep) ? numStr.split(sep)[1].length : 0;
            const target = parseFloat(numStr.replace(",", "."));
            const pre = raw.slice(0, m.index);
            const post = raw.slice(m.index + numStr.length);
            const dur = 1600;
            const t0 = performance.now();
            const tick = (now) => {
                const p = Math.min(1, (now - t0) / dur);
                const eased = 1 - Math.pow(1 - p, 4);
                el.textContent = pre + (target * eased).toFixed(dec).replace(".", sep) + post;
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }

    const targets = $$(".reveal, .reveal-clip");
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (!e.isIntersecting) return;
                    e.target.classList.add("is-visible");
                    if (e.target.matches(".trustbar")) countUp(e.target);
                    io.unobserve(e.target);
                });
            },
            { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
        );
        targets.forEach((el) => io.observe(el));
    } else {
        targets.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---------- Topbar, progresso e parallax ---------- */
    const topbar = $("#topbar");
    const heroBg = $("#heroBg");
    const bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    const links = $$(".topbar__link");
    let lastY = window.scrollY;
    let ticking = false;

    function onScroll() {
        const y = window.scrollY;
        const max = root.scrollHeight - innerHeight;
        bar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);

        if (topbar) {
            topbar.classList.toggle("is-scrolled", y > 40);
            const delta = y - lastY;
            if (Math.abs(delta) > 4) {
                topbar.classList.toggle("is-hidden", delta > 0 && y > 240);
                lastY = y;
            }
        }

        if (!reduceMotion && heroBg && y < innerHeight * 1.2) {
            heroBg.style.setProperty("--py", (y * 0.28).toFixed(1) + "px");
        }

        if (y < 200) links.forEach((l) => l.classList.remove("is-active"));
        ticking = false;
    }

    addEventListener(
        "scroll",
        () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(onScroll);
            }
        },
        { passive: true }
    );
    onScroll();

    /* ---------- Link ativo conforme a seção ---------- */
    if ("IntersectionObserver" in window) {
        const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
        const secIO = new IntersectionObserver(
            (entries) => {
                entries.forEach((e) => {
                    if (!e.isIntersecting) return;
                    links.forEach((l) => l.classList.remove("is-active"));
                    const link = map.get(e.target.id);
                    if (link) link.classList.add("is-active");
                });
            },
            { rootMargin: "-45% 0px -50% 0px" }
        );
        map.forEach((_, id) => {
            const sec = document.getElementById(id);
            if (sec) secIO.observe(sec);
        });
    }

    /* ---------- Tilt 3D nos cards e botões magnéticos ---------- */
    if (finePointer && !reduceMotion) {
        const MAX_TILT = 7;

        $$(".tilt").forEach((el) => {
            el.addEventListener("pointermove", (e) => {
                const r = el.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width;
                const py = (e.clientY - r.top) / r.height;
                el.style.setProperty("--ry", ((px - 0.5) * 2 * MAX_TILT).toFixed(2) + "deg");
                el.style.setProperty("--rx", ((0.5 - py) * 2 * MAX_TILT).toFixed(2) + "deg");
                el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
                el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
            });
            el.addEventListener("pointerleave", () => {
                el.style.setProperty("--rx", "0deg");
                el.style.setProperty("--ry", "0deg");
            });
        });

        $$(".btn--magnetic").forEach((btn) => {
            btn.addEventListener("pointermove", (e) => {
                const r = btn.getBoundingClientRect();
                const x = (e.clientX - (r.left + r.width / 2)) * 0.25;
                const y = (e.clientY - (r.top + r.height / 2)) * 0.35;
                btn.style.setProperty("--mx", x.toFixed(1) + "px");
                btn.style.setProperty("--my", y.toFixed(1) + "px");
            });
            btn.addEventListener("pointerleave", () => {
                btn.style.setProperty("--mx", "0px");
                btn.style.setProperty("--my", "0px");
            });
        });
    }
})();