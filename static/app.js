const body = document.body;
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const revealItems = [...document.querySelectorAll("[data-reveal]")];
const yearNode = document.getElementById("year");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const consentBanner = document.querySelector("[data-consent-banner]");
const consentDismiss = document.querySelector("[data-consent-dismiss]");
const CONSENT_NOTICE_KEY = "bc_privacy_notice_closed_v1";
let metricsInitialized = false;

const readStorage = (key) => {
    try {
        return window.localStorage.getItem(key);
    } catch (_error) {
        return null;
    }
};

const writeStorage = (key, value) => {
    try {
        window.localStorage.setItem(key, value);
    } catch (_error) {
        // Ignore storage errors and continue with session behavior.
    }
};

if (yearNode) {
    yearNode.textContent = String(new Date().getFullYear());
}

const updateCanonicalAndOg = () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    const canonical = document.querySelector("link[rel='canonical']");
    const ogUrl = document.querySelector("meta[property='og:url']");

    if (canonical) {
        canonical.setAttribute("href", url);
    }

    if (ogUrl) {
        ogUrl.setAttribute("content", url);
    }
};

updateCanonicalAndOg();

const injectScript = (src) => {
    if (!src || document.querySelector(`script[src="${src}"]`)) {
        return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    document.head.appendChild(script);
};

const initYandexMetrika = () => {
    const counterId = body?.dataset.ymId?.trim();
    if (!counterId) {
        return;
    }

    injectScript("https://mc.yandex.ru/metrika/tag.js");

    window.ym =
        window.ym ||
        function ymShim() {
            (window.ym.a = window.ym.a || []).push(arguments);
        };
    window.ym.l = Date.now();

    window.ym(Number(counterId), "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: false,
    });
};

const initMetrics = () => {
    if (metricsInitialized) {
        return;
    }

    metricsInitialized = true;
    initYandexMetrika();
};

initMetrics();

const noticeIsClosed = readStorage(CONSENT_NOTICE_KEY) === "1";
if (!noticeIsClosed && consentBanner) {
    consentBanner.hidden = false;
}

consentDismiss?.addEventListener("click", () => {
    if (consentBanner) {
        consentBanner.hidden = true;
    }

    writeStorage(CONSENT_NOTICE_KEY, "1");
});

document.querySelectorAll("[data-placeholder-link='true']").forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
    });
});

const closeMenu = () => {
    body.classList.remove("nav-open");
    menuToggle?.setAttribute("aria-expanded", "false");
};

if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", () => {
        const isOpen = body.classList.toggle("nav-open");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    siteNav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", (event) => {
        if (!body.classList.contains("nav-open")) {
            return;
        }

        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }

        if (!siteNav.contains(target) && !menuToggle.contains(target)) {
            closeMenu();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeMenu();
        }
    });

    const desktopQuery = window.matchMedia("(min-width: 64rem)");
    desktopQuery.addEventListener("change", (event) => {
        if (event.matches) {
            closeMenu();
        }
    });
}

document.documentElement.classList.add("reveal-ready");

if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
        (entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }

                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        },
        {
            threshold: 0.18,
            rootMargin: "0px 0px -8% 0px",
        },
    );

    revealItems.forEach((item) => revealObserver.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
}

const setupCarousel = (carousel) => {
    const scroller = carousel.querySelector("[data-scroller]");
    const slides = scroller ? [...scroller.querySelectorAll("[data-slide]")] : [];
    const prevButton = carousel.querySelector("[data-prev]");
    const nextButton = carousel.querySelector("[data-next]");
    const dotsWrap = carousel.querySelector("[data-dots]");

    if (!scroller || slides.length === 0) {
        return;
    }

    let activeIndex = 0;
    const clampIndex = (index) => Math.max(0, Math.min(index, slides.length - 1));
    const isMobileViewport = () => window.matchMedia("(max-width: 63.99rem)").matches;
    let touchStartX = 0;
    let touchStartY = 0;
    let trackingTouch = false;
    let horizontalSwipeLocked = false;

    const updateButtons = () => {
        if (prevButton) {
            prevButton.disabled = activeIndex === 0;
        }

        if (nextButton) {
            nextButton.disabled = activeIndex === slides.length - 1;
        }
    };

    const setActiveSlide = (index) => {
        activeIndex = clampIndex(index);

        slides.forEach((slide, slideIndex) => {
            const isActive = slideIndex === activeIndex;
            slide.dataset.current = isActive ? "true" : "false";
            slide.setAttribute("aria-current", String(isActive));
        });

        if (dotsWrap) {
            [...dotsWrap.children].forEach((dot, dotIndex) => {
                const isActive = dotIndex === activeIndex;
                dot.setAttribute("aria-selected", String(isActive));
                dot.tabIndex = isActive ? 0 : -1;
            });
        }

        updateButtons();
    };

    if (dotsWrap) {
        dotsWrap.innerHTML = "";
        slides.forEach((slide, index) => {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.setAttribute("aria-label", slide.querySelector("h3")?.textContent || `Слайд ${index + 1}`);
            dot.setAttribute("aria-selected", "false");
            dot.tabIndex = -1;
            dot.addEventListener("click", () => setActiveSlide(index));
            dotsWrap.appendChild(dot);
        });
    }

    scroller.addEventListener("touchstart", (event) => {
        if (!isMobileViewport()) {
            return;
        }

        if (event.touches.length !== 1) {
            trackingTouch = false;
            return;
        }

        trackingTouch = true;
        horizontalSwipeLocked = false;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
    }, { passive: true });

    scroller.addEventListener("touchmove", (event) => {
        if (!isMobileViewport()) {
            return;
        }

        if (!trackingTouch || event.touches.length !== 1) {
            return;
        }

        const moveX = event.touches[0].clientX - touchStartX;
        const moveY = event.touches[0].clientY - touchStartY;

        if (Math.abs(moveX) > Math.abs(moveY) && Math.abs(moveX) > 10) {
            horizontalSwipeLocked = true;
            event.preventDefault();
        }
    }, { passive: false });

    scroller.addEventListener("touchend", (event) => {
        if (!isMobileViewport()) {
            return;
        }

        if (!trackingTouch || event.changedTouches.length !== 1) {
            return;
        }

        trackingTouch = false;

        const endX = event.changedTouches[0].clientX;
        const endY = event.changedTouches[0].clientY;
        const deltaX = endX - touchStartX;
        const deltaY = endY - touchStartY;
        const horizontalThreshold = 44;

        if (
            !horizontalSwipeLocked ||
            Math.abs(deltaX) < horizontalThreshold ||
            Math.abs(deltaX) < Math.abs(deltaY)
        ) {
            return;
        }

        if (deltaX < 0) {
            setActiveSlide(activeIndex + 1);
        } else {
            setActiveSlide(activeIndex - 1);
        }
    });

    prevButton?.addEventListener("click", () => {
        setActiveSlide(activeIndex - 1);
    });

    nextButton?.addEventListener("click", () => {
        setActiveSlide(activeIndex + 1);
    });

    setActiveSlide(0);
};

document.querySelectorAll("[data-carousel]").forEach(setupCarousel);

document.querySelectorAll(".faq-item").forEach((item) => {
    item.addEventListener("toggle", () => {
        if (!item.open) {
            return;
        }

        document.querySelectorAll(".faq-item").forEach((otherItem) => {
            if (otherItem !== item) {
                otherItem.open = false;
            }
        });
    });
});
