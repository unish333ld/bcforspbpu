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

    const autoplayMs = 3800;
    let activeIndex = 0;
    let autoplayDirection = 1;
    const slideRatios = new Map();
    let autoplayId = 0;

    const updateButtons = () => {
        if (prevButton) {
            prevButton.disabled = activeIndex === 0;
        }

        if (nextButton) {
            nextButton.disabled = activeIndex === slides.length - 1;
        }
    };

    const setActiveSlide = (index) => {
        activeIndex = index;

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

    const scrollToSlide = (index) => {
        const nextIndex = Math.max(0, Math.min(index, slides.length - 1));
        const target = slides[nextIndex];
        if (!target) {
            return;
        }

        const left =
            target.offsetLeft -
            (scroller.clientWidth - target.clientWidth) / 2;

        scroller.scrollTo({
            left: Math.max(0, left),
            behavior: prefersReducedMotion.matches ? "auto" : "smooth",
        });
    };

    const runAutoplayStep = () => {
        if (activeIndex >= slides.length - 1) {
            autoplayDirection = -1;
        } else if (activeIndex <= 0) {
            autoplayDirection = 1;
        }

        const nextIndex = activeIndex + autoplayDirection;
        scrollToSlide(nextIndex);
    };

    const startAutoplay = () => {
        if (autoplayId || slides.length < 2) {
            return;
        }

        autoplayId = window.setInterval(runAutoplayStep, autoplayMs);
    };

    const stopAutoplay = () => {
        if (!autoplayId) {
            return;
        }

        window.clearInterval(autoplayId);
        autoplayId = 0;
    };

    if (dotsWrap) {
        slides.forEach((slide, index) => {
            const dot = document.createElement("button");
            dot.type = "button";
            dot.setAttribute("aria-label", slide.querySelector("h3")?.textContent || `Слайд ${index + 1}`);
            dot.setAttribute("aria-selected", "false");
            dot.tabIndex = -1;
            dot.addEventListener("click", () => scrollToSlide(index));
            dotsWrap.appendChild(dot);
        });
    }

    prevButton?.addEventListener("click", () => scrollToSlide(activeIndex - 1));
    nextButton?.addEventListener("click", () => scrollToSlide(activeIndex + 1));
    carousel.addEventListener("mouseenter", stopAutoplay);
    carousel.addEventListener("mouseleave", startAutoplay);
    carousel.addEventListener("focusin", stopAutoplay);
    carousel.addEventListener("focusout", startAutoplay);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopAutoplay();
        } else {
            startAutoplay();
        }
    });

    if ("IntersectionObserver" in window) {
        const slideObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const index = slides.indexOf(entry.target);
                    if (index !== -1) {
                        slideRatios.set(index, entry.isIntersecting ? entry.intersectionRatio : 0);
                    }
                });

                const nextActive = [...slideRatios.entries()].sort((left, right) => right[1] - left[1])[0];
                if (nextActive && nextActive[1] > 0.24) {
                    setActiveSlide(nextActive[0]);
                }
            },
            {
                root: scroller,
                threshold: [0.2, 0.45, 0.65, 0.85],
                rootMargin: "0px -12% 0px -12%",
            },
        );

        slides.forEach((slide) => slideObserver.observe(slide));
    } else {
        let frameId = 0;

        const syncFromScroll = () => {
            frameId = 0;
            const scrollerLeft = scroller.scrollLeft;
            const scrollerCenter = scrollerLeft + scroller.clientWidth / 2;
            let nextActive = 0;
            let smallestDelta = Number.POSITIVE_INFINITY;

            slides.forEach((slide, index) => {
                const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
                const delta = Math.abs(slideCenter - scrollerCenter);
                if (delta < smallestDelta) {
                    smallestDelta = delta;
                    nextActive = index;
                }
            });

            setActiveSlide(nextActive);
        };

        scroller.addEventListener(
            "scroll",
            () => {
                if (frameId) {
                    return;
                }

                frameId = window.requestAnimationFrame(syncFromScroll);
            },
            { passive: true },
        );
    }

    const initialIndex = Math.min(1, slides.length - 1);
    setActiveSlide(initialIndex);
    const initialSlide = slides[initialIndex];
    if (initialSlide) {
        const left =
            initialSlide.offsetLeft -
            (scroller.clientWidth - initialSlide.clientWidth) / 2;
        scroller.scrollLeft = Math.max(0, left);
    }

    startAutoplay();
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
