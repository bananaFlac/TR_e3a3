(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const menuButton = document.getElementById("menu-button");
  const navigation = document.getElementById("site-navigation");
  const backToTop = document.getElementById("back-to-top");
  const navLinks = navigation
    ? Array.from(navigation.querySelectorAll('a[href^="#"]'))
    : [];
  const menuMedia = window.matchMedia("(max-width: 1160px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function getFocusableElements() {
    if (!navigation) return [];
    return Array.from(
      navigation.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openMenu() {
    if (!menuButton || !navigation || !menuMedia.matches) return;

    navigation.classList.add("is-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "メニューを閉じる");
    document.body.classList.add("menu-open");

    const firstItem = getFocusableElements()[0];
    if (firstItem) firstItem.focus();
  }

  function closeMenu({ restoreFocus = false } = {}) {
    if (!menuButton || !navigation) return;

    navigation.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "メニューを開く");
    document.body.classList.remove("menu-open");

    if (restoreFocus) menuButton.focus();
  }

  function toggleMenu() {
    const isOpen = menuButton?.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeMenu({ restoreFocus: true });
    } else {
      openMenu();
    }
  }

  function handleMenuKeys(event) {
    if (
      !menuButton ||
      !navigation ||
      menuButton.getAttribute("aria-expanded") !== "true"
    ) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = getFocusableElements();
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function updateScrolledState() {
    const isScrolled = window.scrollY > 12;
    header?.classList.toggle("is-scrolled", isScrolled);
    backToTop?.classList.toggle("is-visible", window.scrollY > 640);
  }

  function setCurrentSection(id) {
    navLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${id}`;
      if (isCurrent) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function initSectionNavigation() {
    if (!("IntersectionObserver" in window) || !navLinks.length) return;

    const sections = navLinks
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean);

    const visibleSections = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.set(entry.target.id, entry.boundingClientRect.top);
          } else {
            visibleSections.delete(entry.target.id);
          }
        });

        const active = Array.from(visibleSections.entries()).sort(
          (a, b) => Math.abs(a[1]) - Math.abs(b[1])
        )[0];

        if (active) setCurrentSection(active[0]);
      },
      {
        rootMargin: "-18% 0px -66% 0px",
        threshold: [0, 0.1, 0.5],
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function initWaveformComparisons() {
    const comparisons = document.querySelectorAll("[data-waveform-comparison]");
    comparisons.forEach((comparison) => {
      const range = comparison.querySelector(
        "[data-waveform-comparison-range]"
      );
      const stage = comparison.querySelector(".record-comparison-stage");
      if (!(range instanceof HTMLInputElement) || !stage) return;

      const updateComparison = () => {
        const position = Number(range.value);
        stage.style.setProperty("--comparison-position", `${position}%`);
        range.setAttribute("aria-valuetext", `採用した波形を${position}%表示`);
      };

      range.addEventListener("input", updateComparison);
      range.disabled = false;
      updateComparison();
    });
  }

  menuButton?.addEventListener("click", toggleMenu);
  document.addEventListener("keydown", handleMenuKeys);

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setCurrentSection(link.getAttribute("href").slice(1));
      closeMenu();
    });
  });

  document.addEventListener("pointerdown", (event) => {
    if (
      !navigation ||
      !menuButton ||
      menuButton.getAttribute("aria-expanded") !== "true" ||
      navigation.contains(event.target) ||
      menuButton.contains(event.target)
    ) {
      return;
    }

    closeMenu();
  });

  menuMedia.addEventListener("change", (event) => {
    if (!event.matches) closeMenu();
  });

  backToTop?.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  });

  window.addEventListener("scroll", updateScrolledState, { passive: true });
  updateScrolledState();
  initSectionNavigation();
  initWaveformComparisons();
})();
