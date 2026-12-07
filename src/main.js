import './styles/main.css';
import { defaultLocale, getLocale } from './i18n/index.js';

const STORAGE_KEY = 'cv-lang';
const THEME_KEY = 'cv-theme';
const SECTIONS = ['hero', 'process', 'experience', 'skills', 'education', 'creative', 'contact'];

let currentLocale = defaultLocale;
let content = getLocale(defaultLocale);
let currentTheme = 'dark';
let openExperienceId = null;
let openProcessId = null;
let refreshScrollContext = () => {};

const chevronIcon =
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 5.5L7 9.5L11 5.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function getStoredLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'de' || stored === 'en') return stored;
  } catch {
    /* ignore */
  }
  return defaultLocale;
}

function setLocale(code) {
  currentLocale = code;
  content = getLocale(code);
  document.documentElement.lang = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
  updateLangToggle();
  applyStaticTranslations();
  renderDynamicContent();
  refreshScrollEffects();
  updateMeta();
  refreshScrollContext();
}

function t(path) {
  return path.split('.').reduce((obj, key) => obj?.[key], content) ?? '';
}

function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const value = t(key);
    if (value) el.textContent = value;
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    const value = t(key);
    if (value) el.setAttribute('aria-label', value);
  });

  document.querySelectorAll('[data-i18n-href]').forEach((el) => {
    const value = t(el.getAttribute('data-i18n-href'));
    if (value) el.setAttribute('href', value);
  });

  const langToggle = document.querySelector('[data-lang-toggle]');
  if (langToggle) {
    langToggle.setAttribute('aria-label', content.ui.language || 'Language');
  }

  updateThemeToggle();
}

function updateMeta() {
  document.title = content.meta.title;
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', content.meta.description);
}

function updateLangToggle() {
  document.querySelectorAll('[data-lang]').forEach((el) => {
    el.classList.toggle('is-active', el.getAttribute('data-lang') === currentLocale);
  });
}

function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* ignore */
  }
  return 'dark';
}

function updateThemeToggle() {
  const toggle = document.querySelector('[data-theme-toggle]');
  if (!toggle) return;
  const label =
    currentTheme === 'dark'
      ? content.ui.themeToLight || 'Switch to light mode'
      : content.ui.themeToDark || 'Switch to dark mode';
  toggle.setAttribute('aria-label', label);
  toggle.setAttribute('aria-pressed', String(currentTheme === 'light'));
}

function setTheme(theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  try {
    localStorage.setItem(THEME_KEY, currentTheme);
  } catch {
    /* ignore */
  }
  updateThemeToggle();
}

function initThemeToggle() {
  currentTheme = getStoredTheme();
  document.documentElement.setAttribute('data-theme', currentTheme);
  updateThemeToggle();

  document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });
}

function renderNav() {
  const navItems = [
    { id: 'process', label: content.nav.process, short: content.navShort?.process },
    { id: 'experience', label: content.nav.experience, short: content.navShort?.experience },
    { id: 'skills', label: content.nav.skills, short: content.navShort?.skills },
    { id: 'education', label: content.nav.education, short: content.navShort?.education },
    { id: 'creative', label: content.nav.creative, short: content.navShort?.creative },
    { id: 'contact', label: content.nav.contact, short: content.navShort?.contact },
  ];

  const dockList = document.getElementById('dock-nav-list');
  const dockNav = document.getElementById('dock-nav');

  if (dockList) {
    dockList.innerHTML = navItems
      .map(({ id, label, short }) => {
        const shortLabel = short || label;
        return `<li>
          <a class="dock-nav__link" href="#${id}" data-nav="${id}" aria-label="${label}">
            <span class="dock-nav__label dock-nav__label--full">${label}</span>
            <span class="dock-nav__label dock-nav__label--short" aria-hidden="true">${shortLabel}</span>
          </a>
        </li>`;
      })
      .join('');
  }

  if (dockNav) {
    dockNav.setAttribute('aria-label', content.ui.sectionNav || 'Sections');
  }
}

function renderProcess() {
  const flow = document.getElementById('process-flow');
  const { steps } = content.process;

  flow.innerHTML = `
    <div class="process-steps">
      ${steps
        .map((step, i) => {
          const isOpen = openProcessId === step.id;
          return `
        <article class="process-step${isOpen ? ' is-open' : ''}" style="--step-index: ${i}" data-expand-id="${step.id}">
          <button
            class="process-step__header expand-trigger"
            type="button"
            aria-expanded="${isOpen}"
            aria-controls="process-details-${step.id}"
          >
            <span class="process-step__dot" aria-hidden="true"></span>
            <span class="process-step__number">${String(i + 1).padStart(2, '0')}</span>
            <h3 class="process-step__title">${step.title}</h3>
            <span class="expand-toggle" aria-hidden="true">${chevronIcon}</span>
          </button>
          <div class="expand-body" id="process-details-${step.id}">
            <div class="expand-body__inner">
              <ul class="process-step__list">
                ${step.items.map((item) => `<li>${item}</li>`).join('')}
              </ul>
            </div>
          </div>
        </article>`;
        })
        .join('')}
    </div>`;
}

function renderExperience() {
  const timeline = document.getElementById('experience-timeline');
  timeline.innerHTML = content.experience.roles
    .map((role, i) => {
      const isOpen = openExperienceId === role.id;
      return `
    <article class="exp-item${isOpen ? ' is-open' : ''}" role="listitem" style="--exp-i: ${i}" data-expand-id="${role.id}">
      <span class="exp-item__marker" aria-hidden="true"></span>
      <div class="exp-item__card">
        <button
          class="exp-item__header expand-trigger"
          type="button"
          aria-expanded="${isOpen}"
          aria-controls="exp-details-${role.id}"
        >
          <div class="exp-item__summary">
            <div class="exp-item__meta">
              <span class="exp-item__period">${role.period}</span>
              <span class="exp-item__location">${role.location}</span>
            </div>
            <h3 class="exp-item__company">${role.company}</h3>
            <p class="exp-item__title">${role.title}</p>
            ${
              role.stack.length
                ? `<div class="exp-item__stack">${role.stack.map((s) => `<span class="exp-item__tag">${s}</span>`).join('')}</div>`
                : ''
            }
          </div>
          <span class="expand-toggle" aria-hidden="true">${chevronIcon}</span>
        </button>
        <div class="expand-body" id="exp-details-${role.id}">
          <div class="expand-body__inner">
            <ul class="exp-item__details">
              ${role.bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    </article>`;
    })
    .join('');
}

function renderSkills() {
  const grid = document.getElementById('skills-grid');
  grid.innerHTML = content.skills.groups
    .map(
      (group, i) => `
    <div class="skill-group reveal" style="--reveal-i: ${i}">
      <h3 class="skill-group__name">${group.name}</h3>
      <ul class="skill-group__list">
        ${group.items.map((item) => `<li class="skill-group__item">${item}</li>`).join('')}
      </ul>
    </div>`
    )
    .join('');
}

function renderEducation() {
  const list = document.getElementById('education-list');
  list.innerHTML = content.education.items
    .map(
      (item, i) => `
    <article class="edu-item reveal" style="--reveal-i: ${i}">
      <time class="edu-item__period">${item.period}</time>
      <div class="edu-item__content">
        <h3 class="edu-item__institution">${item.institution}</h3>
        <p class="edu-item__degree">${item.degree}</p>
        ${item.description ? `<p class="edu-item__description">${item.description}</p>` : ''}
        ${
          item.areas?.length
            ? `<ul class="edu-item__areas">${item.areas.map((a) => `<li>${a}</li>`).join('')}</ul>`
            : ''
        }
      </div>
    </article>`
    )
    .join('');
}

function renderCreative() {
  const grid = document.getElementById('creative-grid');
  const footer = document.getElementById('creative-footer');
  const { items, tools, goal } = content.creative;

  grid.innerHTML = items
    .map(
      (item, i) => `
    <article class="creative-card reveal" style="--reveal-i: ${i}">
      <span class="creative-card__index">${String(i + 1).padStart(2, '0')}</span>
      <h3 class="creative-card__title">${item.title}</h3>
      <p class="creative-card__text">${item.text}</p>
    </article>`
    )
    .join('');

  footer.innerHTML = `
    <div class="creative-tools">
      ${tools.map((tool, i) => `<span class="creative-tools__tag" style="--tag-i: ${i}">${tool}</span>`).join('')}
    </div>
    <p class="creative__goal">${goal}</p>`;
}

function renderContact() {
  const container = document.getElementById('contact-links');
  const c = content.contact;
  const links = [
    { label: 'Email', value: c.email, href: `mailto:${c.email}` },
    { label: currentLocale === 'de' ? 'Telefon' : 'Phone', value: c.phone, href: `tel:${c.phone.replace(/\s/g, '')}` },
    { label: 'LinkedIn', value: 'Alexander Hobelsberger', href: `https://www.${c.linkedin}/` },
    { label: currentLocale === 'de' ? 'Standort' : 'Location', value: c.address, href: null },
  ];

  container.innerHTML = links
    .map(
      (link, i) => `
    ${link.href ? `<a class="contact-link" style="--link-i: ${i}" href="${link.href}"${link.href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>` : `<div class="contact-link" style="--link-i: ${i}">`}
      <span class="contact-link__label">${link.label}</span>
      <span class="contact-link__value">${link.value}</span>
    ${link.href ? '</a>' : '</div>'}`
    )
    .join('');
}

function renderDynamicContent() {
  renderNav();
  renderProcess();
  renderExperience();
  renderSkills();
  renderEducation();
  renderCreative();
  renderContact();
}

function initExpandables() {
  document.getElementById('process-flow')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.expand-trigger');
    if (!btn) return;
    const id = btn.closest('[data-expand-id]')?.dataset.expandId;
    if (!id) return;
    openProcessId = openProcessId === id ? null : id;
    renderProcess();
  });

  document.getElementById('experience-timeline')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.expand-trigger');
    if (!btn) return;
    const id = btn.closest('[data-expand-id]')?.dataset.expandId;
    if (!id) return;
    openExperienceId = openExperienceId === id ? null : id;
    renderExperience();
  });
}

function initLanguageToggle() {
  document.querySelector('[data-lang-toggle]')?.addEventListener('click', () => {
    setLocale(currentLocale === 'de' ? 'en' : 'de');
  });
}

function initDockNav() {
  const dock = document.getElementById('dock-nav');
  if (!dock) return;

  requestAnimationFrame(() => {
    dock.classList.add('is-visible');
  });

  const THRESHOLD = 14;
  const TOP_REVEAL = 48;
  const HOLD_MS = 2800;
  const ORIENTATION_LOCK_MS = 550;
  const mobileUiMq = window.matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)');
  let lastY = window.scrollY;
  let holdUntil = 0;
  let orientationLockUntil = 0;
  let ticking = false;
  let orientationTimer;
  let lastW = window.innerWidth;
  let lastH = window.innerHeight;

  const isMobileUi = () => mobileUiMq.matches;

  const showDock = (y) => {
    const wasHidden = dock.classList.contains('is-scroll-hidden');
    dock.classList.remove('is-scroll-hidden');
    if (wasHidden) holdUntil = Date.now() + HOLD_MS;
    lastY = y;
  };

  const lockDuringOrientation = () => {
    if (!isMobileUi()) return;
    orientationLockUntil = Date.now() + ORIENTATION_LOCK_MS;
    dock.classList.remove('is-scroll-hidden');
    lastY = window.scrollY;
    clearTimeout(orientationTimer);
    orientationTimer = setTimeout(() => {
      lastY = window.scrollY;
      orientationLockUntil = 0;
    }, ORIENTATION_LOCK_MS);
  };

  const onViewportChange = () => {
    if (!isMobileUi()) {
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const orientationFlipped = (w > h) !== (lastW > lastH);
    const majorBothAxes = Math.abs(w - lastW) > 60 && Math.abs(h - lastH) > 100;
    lastW = w;
    lastH = h;

    // Ignore URL-bar chrome resizes; only react to real orientation / major viewport swaps
    if (orientationFlipped || majorBothAxes) {
      lockDuringOrientation();
    }
  };

  const syncScrollHide = () => {
    const y = window.scrollY;

    // Mobile orientation: ignore scroll deltas until the viewport settles
    if (isMobileUi() && Date.now() < orientationLockUntil) {
      lastY = y;
      return;
    }

    if (y <= TOP_REVEAL) {
      showDock(y);
      return;
    }

    const delta = y - lastY;

    if (delta > THRESHOLD) {
      if (Date.now() < holdUntil) {
        lastY = y;
        return;
      }
      dock.classList.add('is-scroll-hidden');
      lastY = y;
    } else if (delta < -THRESHOLD) {
      showDock(y);
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        syncScrollHide();
        ticking = false;
      });
    },
    { passive: true }
  );

  window.addEventListener('orientationchange', lockDuringOrientation);
  window.addEventListener('resize', onViewportChange);
  window.visualViewport?.addEventListener('resize', onViewportChange);
}

function initNavHighlight() {
  const links = () => document.querySelectorAll('[data-nav]');
  const sections = SECTIONS.filter((id) => id !== 'hero').map((id) => document.getElementById(id));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          links().forEach((link) => {
            const active = link.getAttribute('data-nav') === id;
            link.classList.toggle('is-active', active);
            if (active) {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        }
      });
    },
    { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
  );

  sections.forEach((section) => {
    if (section) observer.observe(section);
  });
}

let sectionObserver;

function initSectionScroll() {
  if (sectionObserver) sectionObserver.disconnect();

  sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const section = entry.target;
        section.classList.add('is-in-view');
        section.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
        sectionObserver.unobserve(section);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );

  document.querySelectorAll('.section-scroll').forEach((section) => {
    section.classList.remove('is-in-view');
    sectionObserver.observe(section);

    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.88 && rect.bottom > 0) {
      section.classList.add('is-in-view');
      section.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      sectionObserver.unobserve(section);
    }
  });
}

function initHeroReveal() {
  const hero = document.getElementById('hero');
  requestAnimationFrame(() => {
    hero?.classList.add('is-loaded');
  });
}

function refreshScrollEffects() {
  initSectionScroll();
  observeReveal();
}

let revealObserver;

function observeReveal() {
  if (revealObserver) revealObserver.disconnect();

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -5% 0px' }
  );

  document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
    const section = el.closest('.section-scroll');
    if (section?.classList.contains('is-in-view')) {
      el.classList.add('is-visible');
      return;
    }
    revealObserver.observe(el);
  });
}

function initScrollAssistant() {
  const assistant = document.getElementById('scroll-assistant');
  const progress = assistant.querySelector('.scroll-assistant__progress');
  const dot = assistant.querySelector('.scroll-assistant__dot');
  const stack = document.getElementById('scroll-assistant-stack');
  const sectionEls = SECTIONS.map((id) => document.getElementById(id)).filter(Boolean);

  let currentSectionIndex = 0;
  let idleTimer;
  let scrollingTimer;
  let contextTimer;
  let ready = false;
  let stackItems = [];

  function getScrollProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    return docHeight > 0 ? scrollTop / docHeight : 0;
  }

  function getActiveSectionIndex() {
    const viewportMid = window.scrollY + window.innerHeight * 0.35;
    let active = 0;
    sectionEls.forEach((el, i) => {
      if (el.offsetTop <= viewportMid) active = i;
    });
    return active;
  }

  function getSectionProgress() {
    const y = window.scrollY + window.innerHeight * 0.35;
    let index = 0;
    sectionEls.forEach((el, i) => {
      if (el.offsetTop <= y) index = i;
    });
    if (index >= sectionEls.length - 1) return sectionEls.length - 1;
    const currentTop = sectionEls[index].offsetTop;
    const nextTop = sectionEls[index + 1].offsetTop;
    const t = (y - currentTop) / Math.max(nextTop - currentTop, 1);
    return index + Math.min(Math.max(t, 0), 1);
  }

  function getSectionLabel(id) {
    if (id === 'hero') return content.ui.scrollStart || 'Start';
    return content.nav?.[id] || id;
  }

  function renderStack() {
    if (!stack) return;
    stack.innerHTML = SECTIONS.map(
      (id, i) =>
        `<span class="scroll-assistant__stack-item" data-index="${i}">${getSectionLabel(id)}</span>`
    ).join('');
    stackItems = [...stack.querySelectorAll('.scroll-assistant__stack-item')];
    updateStack();
  }

  function updateStack() {
    if (!stackItems.length) return;
    const progressIndex = getSectionProgress();
    const itemStride = 20;

    stackItems.forEach((el, i) => {
      const distance = i - progressIndex;
      const abs = Math.abs(distance);
      const visible = abs < 2.35;
      const opacity = visible ? Math.max(0, 1 - abs * 0.42) : 0;
      const scale = Math.max(0.78, 1 - abs * 0.1);
      const gray = Math.min(1, abs * 0.55);
      const y = distance * itemStride;

      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(0, calc(-50% + ${y}px), 0) scale(${scale})`;
      el.style.filter = `grayscale(${gray})`;
      el.classList.toggle('is-current', abs < 0.4);

      if (abs < 0.4) {
        el.style.color = '';
      } else if (abs < 1.15) {
        el.style.color = 'var(--stack-soft)';
      } else {
        el.style.color = 'var(--stack-muted)';
      }
    });
  }

  function markIdle() {
    clearTimeout(idleTimer);
    assistant.classList.remove('is-idle');
    idleTimer = setTimeout(() => {
      if (getActiveSectionIndex() < sectionEls.length - 1) {
        assistant.classList.add('is-idle');
      }
    }, 4000);
  }

  function markScrolling() {
    assistant.classList.add('is-scrolling');
    assistant.classList.add('is-context-visible');
    assistant.classList.remove('is-idle');
    clearTimeout(scrollingTimer);
    clearTimeout(contextTimer);
    scrollingTimer = setTimeout(() => {
      assistant.classList.remove('is-scrolling');
    }, 180);
    contextTimer = setTimeout(() => {
      assistant.classList.remove('is-context-visible');
    }, 1200);
  }

  function onScroll() {
    progress.style.height = `${getScrollProgress() * 100}%`;
    if (ready) markScrolling();

    const newIndex = getActiveSectionIndex();
    if (newIndex !== currentSectionIndex) {
      currentSectionIndex = newIndex;
      assistant.classList.add('is-section-change');
      setTimeout(() => assistant.classList.remove('is-section-change'), 600);
    }
    updateStack();
    markIdle();
  }

  dot.addEventListener('click', () => {
    const nextIndex = Math.min(currentSectionIndex + 1, sectionEls.length - 1);
    sectionEls[nextIndex]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  refreshScrollContext = () => {
    renderStack();
  };
  renderStack();
  onScroll();
  ready = true;
  markIdle();
}

function init() {
  currentLocale = getStoredLocale();
  content = getLocale(currentLocale);
  document.documentElement.lang = currentLocale;

  updateLangToggle();
  applyStaticTranslations();
  renderDynamicContent();
  updateMeta();

  initLanguageToggle();
  initThemeToggle();
  initExpandables();
  initDockNav();
  initNavHighlight();
  initScrollAssistant();
  initHeroReveal();
  refreshScrollEffects();
}

init();
