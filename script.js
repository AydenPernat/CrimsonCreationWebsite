const menuButton = document.getElementById('menu-toggle');
const menuIcon = document.getElementById('bar');
const nav = document.getElementById('navbar');
const header = document.querySelector('.site-header');

// Start at the top center; introduce the opposite streak after half a lap.
const selectedNavOrbits = [];
if (nav) {
    const mobileOrbit = window.matchMedia('(max-width: 820px)');
    const reducedOrbitMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    nav.querySelectorAll('a.active').forEach(link => {
        const svgNamespace = 'http://www.w3.org/2000/svg';
        const orbit = document.createElementNS(svgNamespace, 'svg');
        orbit.classList.add('nav-selected-orbit');
        orbit.setAttribute('aria-hidden', 'true');
        orbit.setAttribute('focusable', 'false');
        const trails = [];
        for (let streak = 0; streak < 2; streak++) {
            for (let index = 0; index < 40; index++) {
                const part = document.createElementNS(svgNamespace, 'path');
                part.dataset.streak = String(streak);
                part.setAttribute('stroke-opacity', String((1 - index / 39) ** 1.8));
                part.style.opacity = '0';
                orbit.append(part);
                trails.push({ part, streak, index, shown: false });
            }
        }
        link.append(orbit);
        let length = 0;
        let frame = null;
        let startedAt = null;
        const isVisible = () => !document.hidden && length > 0 && (!mobileOrbit.matches || nav.classList.contains('active'));
        const paint = elapsed => {
            // Keep these small selection indicators moving, with a gentler pace when reduced motion is requested.
            const duration = (mobileOrbit.matches ? 3200 : 2800) * (reducedOrbitMotion.matches ? 1.125 : 1);
            const tailFraction = mobileOrbit.matches ? .009 : .006;
            trails.forEach(trail => {
                const { part, streak, index } = trail;
                const headProgress = elapsed / duration - streak * .5;
                const visible = headProgress >= index * tailFraction;
                if (visible !== trail.shown) {
                    part.style.opacity = visible ? '1' : '0';
                    trail.shown = visible;
                }
                if (!visible) return;
                const position = Math.max(0, headProgress) % 1;
                // Actual SVG lengths and plain numbers avoid Safari's CSS calc/pathLength animation differences.
                part.style.strokeDashoffset = `${(index * tailFraction - position) * length}px`;
            });
        };
        const tick = now => {
            frame = null;
            if (!isVisible()) { sync(); return; }
            if (startedAt === null) startedAt = now;
            // Paint on every available display frame; stop when the menu is closed.
            paint(now - startedAt);
            frame = requestAnimationFrame(tick);
        };
        const sync = () => {
            if (!isVisible()) {
                if (frame !== null) cancelAnimationFrame(frame);
                frame = null;
                startedAt = null;
                trails.forEach(trail => { trail.part.style.opacity = '0'; trail.shown = false; });
                return;
            }
            if (frame === null) frame = requestAnimationFrame(tick);
        };
        const resizeOrbit = () => {
            const width = link.clientWidth;
            const height = link.clientHeight;
            if (width < 3 || height < 3) { length = 0; sync(); return; }
            const radius = Math.max(0, Math.min(width, height) / 2 - 1);
            orbit.setAttribute('viewBox', `0 0 ${width} ${height}`);
            const right = width - 1;
            const bottom = height - 1;
            const route = `M ${width / 2} 1 H ${right - radius} A ${radius} ${radius} 0 0 1 ${right} ${1 + radius} V ${bottom - radius} A ${radius} ${radius} 0 0 1 ${right - radius} ${bottom} H ${1 + radius} A ${radius} ${radius} 0 0 1 1 ${bottom - radius} V ${1 + radius} A ${radius} ${radius} 0 0 1 ${1 + radius} 1 Z`;
            trails.forEach(({ part }) => part.setAttribute('d', route));
            length = trails[0].part.getTotalLength();
            trails.forEach(({ part }) => { part.style.strokeDasharray = `${length * .012} ${length * .988}`; });
            sync();
        };
        selectedNavOrbits.push({ sync });
        resizeOrbit();
        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeOrbit).observe(link);
        else window.addEventListener('resize', resizeOrbit, { passive: true });
        mobileOrbit.addEventListener('change', resizeOrbit);
        reducedOrbitMotion.addEventListener('change', sync);
        document.addEventListener('visibilitychange', sync);
    });
}
// Keep internal navigation readable while preserving the separate page files.
const cleanPagePaths = {
    '/index.html': '/',
    '/services.html': '/services',
    '/projects.html': '/projects',
    '/project.html': '/project',
    '/about.html': '/about',
    '/contact.html': '/contact',
    '/portal.html': '/portal',
    '/unsubscribe.html': '/unsubscribe',
    '/success.html': '/success'
};

document.querySelectorAll('a[href]').forEach(link => {
    const target = new URL(link.href, window.location.href);
    const cleanPath = target.origin === window.location.origin ? cleanPagePaths[target.pathname] : null;
    if (cleanPath) link.href = `${cleanPath}${target.search}${target.hash}`;
});

function showSiteDialog({ title, message, confirmLabel = 'Continue', cancelLabel = 'Cancel', tone = 'danger' }) {
    return new Promise(resolve => {
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;
        const restoreScroll = () => {
            if (window.scrollX === scrollX && window.scrollY === scrollY) return;
            const previousBehavior = document.documentElement.style.scrollBehavior;
            document.documentElement.style.scrollBehavior = 'auto';
            window.scrollTo(scrollX, scrollY);
            document.documentElement.style.scrollBehavior = previousBehavior;
        };
        const dialog = document.createElement('dialog');
        dialog.className = `site-dialog site-dialog-${tone}`;
        dialog.tabIndex = -1;
        dialog.autofocus = true;

        const card = document.createElement('div');
        card.className = 'site-dialog-card';
        const icon = document.createElement('span');
        icon.className = 'site-dialog-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = tone === 'newsletter' ? '✉' : tone === 'info' ? 'i' : '!';
        const heading = document.createElement('h2');
        heading.id = 'site-dialog-title';
        heading.textContent = title;
        const description = document.createElement('p');
        description.id = 'site-dialog-description';
        description.textContent = message;
        const actions = document.createElement('div');
        actions.className = 'site-dialog-actions';

        if (cancelLabel) {
            const cancelButton = document.createElement('button');
            cancelButton.type = 'button';
            cancelButton.className = 'btn btn-secondary';
            cancelButton.textContent = cancelLabel;
            cancelButton.addEventListener('click', () => dialog.close('cancel'));
            actions.append(cancelButton);
        }

        const confirmButton = document.createElement('button');
        confirmButton.type = 'button';
        confirmButton.className = 'btn btn-primary';
        confirmButton.textContent = confirmLabel;
        confirmButton.addEventListener('click', () => dialog.close('confirm'));
        actions.append(confirmButton);
        card.append(icon, heading, description, actions);
        dialog.append(card);
        dialog.setAttribute('aria-labelledby', heading.id);
        dialog.setAttribute('aria-describedby', description.id);
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            dialog.close('cancel');
        });
        dialog.addEventListener('click', event => {
            if (event.target === dialog) dialog.close('cancel');
        });
        dialog.addEventListener('close', () => {
            const confirmed = dialog.returnValue === 'confirm';
            dialog.remove();
            restoreScroll();
            resolve(confirmed);
        }, { once: true });
        document.body.append(dialog);
        dialog.showModal();
        (cancelLabel ? actions.firstElementChild : confirmButton).focus({ preventScroll: true });
        restoreScroll();
    });
}

function setMenuState(isOpen) {
    if (!menuButton || !menuIcon || !nav) return;

    const wasOpen = nav.classList.contains('active');
    nav.classList.toggle('active', isOpen);
    menuButton.classList.toggle('is-open', isOpen);
    menuButton.classList.toggle('is-closing', !isOpen && wasOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    menuIcon.classList.toggle('fa-bars', !isOpen);
    menuIcon.classList.toggle('fa-xmark', isOpen);
    selectedNavOrbits.forEach(orbit => orbit.sync());

    if (!isOpen && wasOpen) {
        window.setTimeout(() => menuButton.classList.remove('is-closing'), 350);
    }
}

if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
        setMenuState(!nav.classList.contains('active'));
    });

    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenuState(false));
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            const focusWasInMenu = nav.classList.contains('active') && nav.contains(document.activeElement);
            setMenuState(false);
            if (focusWasInMenu) menuButton.focus({ preventScroll: true });
        }
    });
    document.addEventListener('click', event => {
        if (nav.classList.contains('active') && !nav.contains(event.target) && !menuButton.contains(event.target)) setMenuState(false);
    });
    window.matchMedia('(max-width: 820px)').addEventListener('change', () => setMenuState(false));
}

document.querySelectorAll('.site-nav a.active').forEach(link => link.setAttribute('aria-current', 'page'));

// Let keyboard users move between tab choices without tabbing through every button.
document.querySelectorAll('[role="tablist"]').forEach(tablist => {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const selectTab = selected => tabs.forEach(tab => { tab.tabIndex = tab === selected ? 0 : -1; });
    selectTab(tabs.find(tab => tab.getAttribute('aria-selected') === 'true') || tabs[0]);
    tabs.forEach(tab => tab.addEventListener('click', () => selectTab(tab)));
    tablist.addEventListener('keydown', event => {
        const index = tabs.indexOf(event.target);
        if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        const next = tabs[nextIndex];
        next.click();
        next.focus({ preventScroll: true });
    });
});

if (header) {
    const updateHeader = () => {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
    };

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
}

const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
    });
}, {
    threshold: 0,
    rootMargin: document.body.classList.contains('about-page') ? '0px 0px -12% 0px' : '0px 0px -8% 0px'
});

const phoneHeroPanel = window.matchMedia('(max-width: 560px)').matches
    ? document.querySelector('.hero-panel.reveal-on-scroll')
    : null;
const phoneHeroRevealObserver = phoneHeroPanel
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            entry.target.classList.toggle('is-visible', entry.isIntersecting);
        });
    }, { threshold: 0, rootMargin: '0px 0px -35% 0px' })
    : null;

document.querySelectorAll('.reveal-on-scroll').forEach((element, index) => {
    element.style.setProperty('--reveal-delay', `${Math.min(index * 35, 140)}ms`);
    (element === phoneHeroPanel ? phoneHeroRevealObserver : revealObserver).observe(element);
});

const counterAnimationFrames = new WeakMap();
const counterAnimationTargets = new WeakMap();

function animateCounter(counter, target) {
    const previousFrame = counterAnimationFrames.get(counter);
    if (previousFrame !== undefined) {
        if (counterAnimationTargets.get(counter) === target) return;
        cancelAnimationFrame(previousFrame);
    }

    const startValue = Number(counter.textContent || 0);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || startValue === target) {
        counter.textContent = target;
        counterAnimationFrames.delete(counter);
        counterAnimationTargets.delete(counter);
        return;
    }

    const startTime = performance.now();
    const duration = target <= 10 ? 2350 : 5400;

    const animateFrame = currentTime => {
        const progress = Math.max(0, Math.min((currentTime - startTime) / duration, 1));
        const shiftedProgress = progress + 0.2 * progress * (1 - progress);
        const easedProgress = shiftedProgress * shiftedProgress * shiftedProgress *
            (shiftedProgress * (shiftedProgress * 6 - 15) + 10);
        const currentValue = startValue + easedProgress * (target - startValue);
        counter.textContent = target >= startValue
            ? Math.floor(currentValue)
            : Math.ceil(currentValue);

        if (progress < 1) {
            counterAnimationFrames.set(counter, requestAnimationFrame(animateFrame));
        } else {
            counter.textContent = target;
            counterAnimationFrames.delete(counter);
            counterAnimationTargets.delete(counter);
        }
    };

    counterAnimationTargets.set(counter, target);
    counterAnimationFrames.set(counter, requestAnimationFrame(animateFrame));
}

function websiteCountOverride() {
    //return 7000; // Change this number for a manual count. Comment out this line to use the server count.
    return null;
}

function displayedWebsiteCount(serverCount) {
    return Math.max(0, Math.floor(Number(websiteCountOverride() ?? serverCount) || 0));
}

document.querySelectorAll('[data-counter]:not([data-counter-key="websites"])').forEach(counter => {
    animateCounter(counter, Number(counter.dataset.counter || 0));
});

let websiteCounterReady = false;
let websiteCountResolved = websiteCountOverride() !== null;
let websitePageLoadedAt = null;
let websiteCounterTimer;
const scheduleWebsiteCounters = () => {
    if (websitePageLoadedAt === null || websiteCounterReady || !websiteCountResolved) return;

    const counter = document.querySelector('[data-counter-key="websites"]');
    if (!counter) return;

    window.clearTimeout(websiteCounterTimer);
    const count = displayedWebsiteCount(counter.dataset.counter);
    const wait = count < 5 ? 50: count < 10 ? 200 : 500;
    const elapsedSinceLoad = performance.now() - websitePageLoadedAt;
    websiteCounterTimer = window.setTimeout(() => {
        websiteCounterReady = true;
        document.querySelectorAll('[data-counter-key="websites"]').forEach(element => {
            animateCounter(element, displayedWebsiteCount(element.dataset.counter));
        });
    }, Math.max(0, wait - elapsedSinceLoad));
};
const startWebsiteCounters = () => {
    websitePageLoadedAt = performance.now();
    scheduleWebsiteCounters();
};

if (document.readyState === 'complete') startWebsiteCounters();
else window.addEventListener('load', startWebsiteCounters, { once: true });

const cursorGlow = document.querySelector('.cursor-glow') || document.body.appendChild(Object.assign(document.createElement('div'), {
    className: 'cursor-glow',
    ariaHidden: 'true'
}));

if (cursorGlow) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touchTrail = document.body.appendChild(Object.assign(document.createElement('canvas'), {
        className: 'touch-trail-canvas',
        ariaHidden: 'true'
    }));
    const trailContext = touchTrail.getContext('2d');
    let trailPoint = null;
    let trailFadeTimer;
    let activeTouchId = null;

    const resizeTouchTrail = () => {
        const scale = window.devicePixelRatio || 1;
        // Mobile browser bars resize the viewport during a swipe. Keep the ink.
        const previous = document.createElement('canvas');
        previous.width = touchTrail.width;
        previous.height = touchTrail.height;
        previous.getContext('2d').drawImage(touchTrail, 0, 0);
        touchTrail.width = Math.floor(window.innerWidth * scale);
        touchTrail.height = Math.floor(window.innerHeight * scale);
        touchTrail.style.width = `${window.innerWidth}px`;
        touchTrail.style.height = `${window.innerHeight}px`;
        trailContext.drawImage(previous, 0, 0);
        trailContext.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const clearTouchTrail = () => trailContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const startTouchTrail = (x, y) => {
        window.clearTimeout(trailFadeTimer);
        touchTrail.classList.remove('is-fading');
        clearTouchTrail();
        trailPoint = { x, y };
        drawTouchBloom(x, y);
    };
    const drawTouchBloom = (x, y) => {
        const radius = 110;
        const bloom = trailContext.createRadialGradient(x, y, 0, x, y, radius);
        bloom.addColorStop(0, 'rgba(255, 53, 80, 0.34)');
        bloom.addColorStop(0.42, 'rgba(225, 6, 27, 0.13)');
        bloom.addColorStop(1, 'rgba(225, 6, 27, 0)');
        trailContext.beginPath();
        trailContext.arc(x, y, radius, 0, Math.PI * 2);
        trailContext.fillStyle = bloom;
        trailContext.fill();
    };
    const extendTouchTrail = (x, y) => {
        if (!trailPoint) return;
        const distance = Math.hypot(x - trailPoint.x, y - trailPoint.y);
        const steps = Math.max(1, Math.ceil(distance / 28));
        for (let step = 1; step <= steps; step += 1) {
            const progress = step / steps;
            drawTouchBloom(
                trailPoint.x + (x - trailPoint.x) * progress,
                trailPoint.y + (y - trailPoint.y) * progress
            );
        }
        trailPoint = { x, y };
    };
    const finishTouchTrail = () => {
        trailPoint = null;
        touchTrail.classList.add('is-fading');
        trailFadeTimer = window.setTimeout(() => {
            clearTouchTrail();
            touchTrail.classList.remove('is-fading');
        }, reduceMotion ? 100 : 500);
    };
    const getActiveTouch = touches => Array.from(touches || []).find(touch => touch.identifier === activeTouchId);
    const showTrailAtPoint = (x, y) => {
        cursorGlow.classList.add('is-touching');
        cursorGlow.style.setProperty('--cursor-x', `${x}px`);
        cursorGlow.style.setProperty('--cursor-y', `${y}px`);
        if (!trailPoint) startTouchTrail(x, y);
        else extendTouchTrail(x, y);
    };
    const handleTouchStart = event => {
        if (activeTouchId !== null) return;
        const touch = event.changedTouches[0];
        if (!touch) return;
        activeTouchId = touch.identifier;
        showTrailAtPoint(touch.clientX, touch.clientY);
    };
    const handleTouchMove = event => {
        const touch = getActiveTouch(event.touches);
        if (!touch) return;
        showTrailAtPoint(touch.clientX, touch.clientY);
    };
    const finishGesture = () => {
        cursorGlow.classList.remove('is-touching');
        finishTouchTrail();
    };
    const handleTouchEnd = event => {
        const touch = getActiveTouch(event.changedTouches);
        if (!touch) return;
        // Include the release position even for swipes with very few move events.
        if (event.type !== 'touchcancel') showTrailAtPoint(touch.clientX, touch.clientY);
        activeTouchId = null;
        finishGesture();
    };
    const handlePointerDown = event => {
        if (event.pointerType !== 'touch') return;
        showTrailAtPoint(event.clientX, event.clientY);
    };
    const handlePointerMove = event => {
        if (event.pointerType !== 'touch') return;
        showTrailAtPoint(event.clientX, event.clientY);
    };
    const handlePointerEnd = event => {
        if (event.pointerType !== 'touch') return;
        finishGesture();
    };

    resizeTouchTrail();
    window.addEventListener('resize', resizeTouchTrail, { passive: true });
    // Touch events keep tracking native scroll gestures after pointercancel.
    // Never let both event families start/end the same trail.
    const gestureOptions = { passive: true, capture: true };
    if ('ontouchstart' in window) {
        window.addEventListener('touchstart', handleTouchStart, gestureOptions);
        window.addEventListener('touchmove', handleTouchMove, gestureOptions);
        window.addEventListener('touchend', handleTouchEnd, gestureOptions);
        window.addEventListener('touchcancel', handleTouchEnd, gestureOptions);
    } else {
        window.addEventListener('pointerdown', handlePointerDown, gestureOptions);
        window.addEventListener('pointermove', handlePointerMove, gestureOptions);
        window.addEventListener('pointerup', handlePointerEnd, gestureOptions);
        window.addEventListener('pointercancel', handlePointerEnd, gestureOptions);
    }
    window.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        cursorGlow.style.setProperty('--cursor-x', `${event.clientX}px`);
        cursorGlow.style.setProperty('--cursor-y', `${event.clientY}px`);
    }, { passive: true });

    const desktopBloom = window.matchMedia('(min-width: 821px) and (hover: hover) and (pointer: fine)');
    const bloomMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let bloomClickAnimation;
    window.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || !desktopBloom.matches || bloomMotion.matches) return;
        cursorGlow.style.setProperty('--cursor-x', `${event.clientX}px`);
        cursorGlow.style.setProperty('--cursor-y', `${event.clientY}px`);
        bloomClickAnimation?.cancel();
        // Resize the gradient so its center and mouse tracking stay stable.
        bloomClickAnimation = cursorGlow.animate([
            { backgroundSize: '100% 100%', offset: 0 },
            { backgroundSize: '88% 88%', offset: .24 },
            { backgroundSize: '104% 104%', offset: .65 },
            { backgroundSize: '100% 100%', offset: 1 }
        ], { duration: 430, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    }, { passive: true });
    const stopBloomClick = () => bloomClickAnimation?.cancel();
    desktopBloom.addEventListener('change', stopBloomClick);
    bloomMotion.addEventListener('change', stopBloomClick);
}

const guidanceCopy = document.getElementById('guidance-copy');
const guidanceTabs = [...document.querySelectorAll('[data-guidance]')];
const guidanceFields = [...document.querySelectorAll('[data-guidance-field], .guidance-field')];

if (guidanceCopy && guidanceTabs.length > 0 && guidanceFields.length > 0) {
    guidanceTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            guidanceTabs.forEach(otherTab => {
                const isActive = otherTab === tab;
                otherTab.classList.toggle('is-active', isActive);
                otherTab.setAttribute('aria-selected', String(isActive));
            });

            guidanceFields.forEach(field => {
                field.hidden = field.id !== `guidance-${tab.dataset.guidance}`;
            });

            const activeField = document.getElementById(`guidance-${tab.dataset.guidance}`);
            const activeLabel = guidanceCopy.querySelector('.guidance-label');
            if (activeLabel && activeField) {
                activeLabel.textContent = tab.textContent.trim();
                activeLabel.setAttribute('for', activeField.id);
                activeField.focus();
            }
        });
    });
}

const portalForm = document.getElementById('portal-form');
const portalStatus = document.getElementById('portal-status');
const portalPreview = document.getElementById('portal-preview');
const portalSignup = document.getElementById('portal-signup');
const portalLayout = document.getElementById('portal-layout');
const portalSignupPanel = document.getElementById('portal-signup-panel');
const portalSignupForm = document.getElementById('portal-signup-form');
const portalSignupStatus = document.getElementById('portal-signup-status');
const portalBackToSignin = document.getElementById('portal-back-to-signin');
const portalSignout = document.getElementById('portal-signout');
const portalSigninCard = portalForm?.closest('.portal-card');
const portalNewsletterToggle = document.getElementById('portal-newsletter-toggle');
const portalNewsletterDescription = document.getElementById('portal-newsletter-description');
const portalNewsletterStatus = document.getElementById('portal-newsletter-status');
let currentSession = null;
let revisionBalanceVersion = 0;
const crimsonTabReady = (async () => {
    const random = () => [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    let token;
    try { token = sessionStorage.getItem('crimson_tab'); } catch {}
    if (!/^[a-f0-9]{64}$/.test(token || '')) token = random();
    // Detect a new tab that inherited sessionStorage from its opener or a duplicated tab.
    if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel('crimson-tab-identity');
        const instance = random();
        let acceptingClaimReplies = true;
        channel.onmessage = ({ data }) => {
            if (!data || data.instance === instance || data.token !== token) return;
            if (data.type === 'claim') channel.postMessage({ type: 'occupied', token, instance, target: data.instance });
            if (acceptingClaimReplies && data.type === 'occupied' && data.target === instance) { token = random(); try { sessionStorage.setItem('crimson_tab', token); } catch {} }
        };
        channel.postMessage({ type: 'claim', token, instance });
        await new Promise(resolve => setTimeout(resolve, 100));
        acceptingClaimReplies = false;
    }
    try { sessionStorage.setItem('crimson_tab', token); } catch {}
    return token;
})();
const apiRequest = async (url, options = {}) => {
    let response;
    try {
        response = await fetch(url, { ...options, signal: options.signal || AbortSignal.timeout(20000), credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Crimson-Tab': await crimsonTabReady, ...(options.headers || {}) } });
    } catch (error) {
        if (error.name === 'TimeoutError') throw new Error('The server took too long to respond. Please try again.');
        throw new Error('The site connection is unavailable. Check your connection and try again.');
    }
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'The request could not be completed.');
    return body;
};
const isSignedIn = () => Boolean(currentSession);
const normalizeEmail = email => String(email || '').trim().toLowerCase();
const getAccount = () => currentSession;
let projectCache = [];
let projectLoadFailed = false;
const ADMIN_CACHE_TTL = 5 * 60 * 1000;
const getAdmins = () => {
    try {
        const stored = JSON.parse(localStorage.getItem('crimsonAdmins') || '{}');
        if (!stored || !Array.isArray(stored.admins) || Date.now() - Number(stored.savedAt) > ADMIN_CACHE_TTL) return [];
        return stored.admins;
    } catch {
        return [];
    }
};
const isAdminAccount = account => ['admin', 'owner'].includes(account?.role);
const isOwnerAccount = account => account?.role === 'owner';
const currentAccountIsAdmin = () => isAdminAccount(getAccount());

function accountInitials(account) {
    return `${account.firstName?.[0] || ''}${account.lastName?.[0] || ''}`.toUpperCase() || 'CC';
}

function renderNewsletterPreference() {
    if (!portalNewsletterToggle || !currentSession) return;
    const subscribed = currentSession.newsletterOptIn === true;
    portalNewsletterToggle.textContent = subscribed ? 'Unsubscribe' : 'Subscribe';
    if (portalNewsletterDescription) portalNewsletterDescription.textContent = subscribed
        ? 'You are subscribed to Crimson Creations newsletter emails.'
        : 'You are not subscribed to Crimson Creations newsletter emails.';
}

let passwordResetRequested = new URLSearchParams(window.location.hash.slice(1)).has('reset');

function renderPortalRevisions() {
    const balance = Number.isSafeInteger(getAccount()?.revisions) && getAccount().revisions > 0 ? getAccount().revisions : 0;
    document.querySelectorAll('[data-revision-balance]').forEach(element => { element.textContent = String(balance); });
    document.querySelectorAll('[data-use-revision]').forEach(link => { link.hidden = balance === 0; });
}

function showPortalPreview() {
    const account = getAccount() || { firstName: 'Client', lastName: '', email: 'Not connected' };
    const fullName = `${account.firstName || ''} ${account.lastName || ''}`.trim() || 'Client';
    const providers = account.connectedProviders || {};
    document.querySelectorAll('[data-provider-connection]').forEach(row => {
        const provider = row.dataset.providerConnection;
        row.hidden = !providers[provider];
        row.querySelector('[data-linked-email]').textContent = account.providerEmails?.[provider] || 'Connected account';
    });
    document.querySelectorAll('[data-unlink-provider]').forEach(button => { button.hidden = !providers[button.dataset.unlinkProvider]; });
    const notice = document.getElementById('password-setup-notice');
    if (notice) notice.hidden = !account.needsPassword;
    document.querySelectorAll('#portal-preview [data-oauth]').forEach(button => {
        const linked = Boolean(providers[button.dataset.oauth]);
        button.hidden = linked;
        button.dataset.connected = String(linked);
        button.disabled = linked || button.dataset.providerAvailable !== 'true';
        const providerName = button.dataset.oauth === 'google' ? 'Google' : 'GitHub';
        const icon = document.createElement('i');
        icon.className = linked ? 'fa-solid fa-check' : `fa-brands fa-${button.dataset.oauth}`;
        icon.setAttribute('aria-hidden', 'true');
        button.replaceChildren(icon, document.createTextNode(` Connect ${providerName}`));
        button.title = linked ? `${providerName} is connected to your account` : '';
    });
    if (portalPreview) portalPreview.hidden = false;
    if (portalSigninCard) portalSigninCard.hidden = true;
    if (portalSignupPanel) portalSignupPanel.hidden = true;
    if (portalLayout) portalLayout.classList.remove('signed-out');
    if (portalStatus) portalStatus.textContent = 'You are signed in. Your project workspace is ready.';
    document.querySelectorAll('[data-client-name]').forEach(element => element.textContent = fullName);
    document.querySelectorAll('[data-client-initials]').forEach(element => element.textContent = accountInitials(account));
    document.querySelectorAll('[data-client-email]').forEach(element => element.textContent = account.email || 'Not connected');
    document.querySelectorAll('[data-account-role]').forEach(element => element.textContent = isOwnerAccount(account) ? 'Owner' : isAdminAccount(account) ? 'Administrator' : 'Client account');
    const backupTools = document.getElementById('backup-tools');
    if (backupTools) backupTools.hidden = !isOwnerAccount(account);
    renderNewsletterPreference();
    renderPortalRevisions();
    const adminPanel = document.getElementById('admin-panel');
    if (adminPanel) adminPanel.hidden = !isAdminAccount(account);
    renderAdminProjects();
    updateProjectGridLayout();
    bindProjectCards();
    loadAdminManagement();
    loadNewsletterSubscribers();
    loadAccountManagement();
    loadContactRequests();
    loadWorkspaceUpdates();
}

if (portalNewsletterToggle) portalNewsletterToggle.addEventListener('click', async () => {
    if (!currentSession) return;
    const subscribed = currentSession.newsletterOptIn !== true;
    portalNewsletterToggle.disabled = true;
    if (portalNewsletterStatus) portalNewsletterStatus.textContent = 'Saving your newsletter preference...';
    try {
        const result = await apiRequest('/api/newsletter/subscription', { method: 'POST', body: JSON.stringify({ subscribed }) });
        currentSession.newsletterOptIn = result.subscribed;
        renderNewsletterPreference();
        if (portalNewsletterStatus) portalNewsletterStatus.textContent = result.subscribed
            ? 'You are now subscribed to the newsletter.'
            : 'You have been removed from the newsletter.';
        if (currentAccountIsAdmin()) loadNewsletterSubscribers();
    } catch (error) {
        if (portalNewsletterStatus) portalNewsletterStatus.textContent = error.message;
    } finally {
        portalNewsletterToggle.disabled = false;
    }
});

function showSignupPanel() {
    if (portalForm) portalForm.closest('.portal-card').hidden = true;
    if (portalSignupPanel) portalSignupPanel.hidden = false;
    if (portalSignupStatus) portalSignupStatus.textContent = '';
}

function showSigninPanel() {
    if (portalSigninCard) portalSigninCard.hidden = false;
    if (portalSignupPanel) portalSignupPanel.hidden = true;
}

async function loadCurrentSession() {
    try {
        const result = await apiRequest('/api/auth/me');
        currentSession = result.account;
        updateCommentAccess();
        updateRequestAccount();
        if (currentSession && !passwordResetRequested) {
            showPortalPreview();
        }
    } catch {
        currentSession = null;
        updateRequestAccount();
    }
}

loadCurrentSession();

if (portalForm && portalStatus) {
    portalForm.addEventListener('submit', async event => {
        event.preventDefault();
        portalStatus.textContent = 'Signing you in...';
        try {
            const result = await apiRequest('/api/auth/signin', { method: 'POST', body: JSON.stringify({ email: document.getElementById('portal-email')?.value, password: document.getElementById('portal-password')?.value }) });
            currentSession = result.account;
            if (new URLSearchParams(window.location.search).get('next') === 'contact') {
                window.location.href = '/contact';
                return;
            }
            showPortalPreview();
        } catch (error) { portalStatus.textContent = error.message; }
    });
}

if (portalSignup) portalSignup.addEventListener('click', showSignupPanel);
if (portalBackToSignin) portalBackToSignin.addEventListener('click', showSigninPanel);

document.querySelectorAll('.password-toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
        const passwordInput = document.getElementById(toggle.getAttribute('aria-controls'));
        const icon = toggle.querySelector('i');
        if (!passwordInput) return;

        const isVisible = passwordInput.type === 'text';
        passwordInput.type = isVisible ? 'password' : 'text';
        toggle.setAttribute('aria-label', isVisible ? 'Show password' : 'Hide password');
        toggle.setAttribute('aria-pressed', String(!isVisible));
        icon?.classList.toggle('fa-eye', isVisible);
        icon?.classList.toggle('fa-eye-slash', !isVisible);
    });
});

if (portalSignupForm) {
    portalSignupForm.addEventListener('submit', async event => {
        event.preventDefault();
        portalSignupStatus.textContent = 'Creating your account...';
        try {
            const result = await apiRequest('/api/auth/signup', { method: 'POST', body: JSON.stringify({ firstName: document.getElementById('portal-first-name')?.value.trim(), lastName: document.getElementById('portal-last-name')?.value.trim(), email: document.getElementById('portal-signup-email')?.value.trim(), password: document.getElementById('portal-signup-password')?.value, newsletterOptIn: Boolean(document.getElementById('portal-newsletter-opt-in')?.checked) }) });
            if (!result.account) {
                portalSignupForm.reset();
                portalSignupStatus.textContent = result.message || 'Check your email to verify the account before signing in.';
                return;
            }
            currentSession = result.account;
            showPortalPreview();
        } catch (error) { portalSignupStatus.textContent = error.message; }
    });
}

if (portalSignout) {
    portalSignout.addEventListener('click', async () => {
        if (portalSignout.disabled) return;
        portalSignout.disabled = true;
        try {
            await apiRequest('/api/auth/signout', { method: 'POST' });
            currentSession = null;
            if (portalPreview) portalPreview.hidden = true;
            if (portalLayout) portalLayout.classList.add('signed-out');
            showSigninPanel();
            window.dispatchEvent(new CustomEvent('crimson:signedout'));
            if (portalStatus) portalStatus.textContent = 'You have been signed out.';
        } catch (error) {
            await showSiteDialog({ title: 'Could not sign out', message: `Your session is still signed in. ${error.message}`, confirmLabel: 'OK', cancelLabel: '', tone: 'info' });
        } finally { portalSignout.disabled = false; }
    });
}

const ratingButtons = [...document.querySelectorAll('.rating-button')];
const commentForm = document.getElementById('comment-form');
const commentStatus = document.getElementById('comment-status');
const ratingValues = [...document.querySelectorAll('[data-rating-value]')];
const ratingCounts = [...document.querySelectorAll('[data-rating-count]')];
const summaryStars = [...document.querySelectorAll('.rating-summary .stars')];
const commentSubmit = commentForm?.querySelector('button[type="submit"]');
const commentList = document.querySelector('.comment-list');
const commentViewMore = document.querySelector('[data-comment-view-more]');
const ratingNotes = [...document.querySelectorAll('.rating-widget .comment-note')];
const projectQueryId = new URLSearchParams(window.location.search).get('projectId');
const projectQueryName = new URLSearchParams(window.location.search).get('project');
let projectOwnerEmail = normalizeEmail(document.body.dataset.ownerEmail);
let projectStorageId = document.body.dataset.projectKey || projectQueryId || projectQueryName?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'project';

function updateCommentAccess() {
    if (!isSignedIn()) return;

    const account = getAccount();
    const name = account ? `${account.firstName || ''} ${account.lastName || ''}`.trim() : 'your account';
    if (commentSubmit) commentSubmit.textContent = 'Post comment';
    ratingNotes.forEach(note => note.textContent = `Signed in as ${name}. You can rate this project.`);
    if (commentStatus && commentStatus.textContent.includes('account')) {
        commentStatus.textContent = `Signed in as ${name}. Add a subject and comment below.`;
    }
    if (projectDetail) loadFeedback();
}

updateCommentAccess();

function updateRatingDisplay(rating, count) {
    ratingValues.forEach(element => {
        element.textContent = rating ? Number(rating).toFixed(1) : '0.0';
    });
    ratingCounts.forEach(element => {
        element.textContent = `${count} rating${count === 1 ? '' : 's'}`;
    });
    summaryStars.forEach(stars => {
        [...stars.children].forEach((star, index) => {
            star.classList.toggle('muted-star', index >= Math.round(rating));
        });
    });
    ratingButtons.forEach((button, index) => {
        button.classList.toggle('is-selected', selectedRating > 0 && index < selectedRating);
    });
}

let currentRating = 0;
let ratingCount = 0;
let selectedRating = 0;
let commentsCache = [];
let feedbackLoadSequence = 0;
let showAllComments = false;

function renderComments() {
    if (!commentList) return;

    const comments = commentsCache;
    commentList.replaceChildren();

    if (comments.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'comment-item';
        empty.innerHTML = '<strong>No comments yet</strong><p>Signed-in client comments will appear here, with the project owner\'s comment pinned first.</p>';
        commentList.append(empty);
        if (commentViewMore) commentViewMore.hidden = true;
        return;
    }

    const sortedComments = [...comments].sort((first, second) => {
        const firstIsOwner = first.isOwner || (projectOwnerEmail && normalizeEmail(first.email) === projectOwnerEmail);
        const secondIsOwner = second.isOwner || (projectOwnerEmail && normalizeEmail(second.email) === projectOwnerEmail);
        if (firstIsOwner !== secondIsOwner) return Number(secondIsOwner) - Number(firstIsOwner);
        return new Date(second.createdAt || 0) - new Date(first.createdAt || 0);
    });
    const visibleComments = showAllComments ? sortedComments : sortedComments.slice(0, 5);
    visibleComments.forEach(comment => {
        const item = document.createElement('div');
        item.className = 'comment-item';
        const isOwnerComment = comment.isOwner || (projectOwnerEmail && normalizeEmail(comment.email) === projectOwnerEmail);
        if (isOwnerComment) item.classList.add('comment-owner');

        const meta = document.createElement('div');
        meta.className = 'comment-meta';
        const name = document.createElement('strong');
        name.textContent = comment.name;
        const stars = document.createElement('span');
        stars.className = 'stars comment-stars';
        stars.setAttribute('aria-label', `${comment.rating} out of 5 stars`);
        stars.innerHTML = Array.from({ length: 5 }, (_, index) => `<i class="fa-solid fa-star${index < comment.rating ? '' : ' muted-star'}"></i>`).join('');
        meta.append(name, stars);
        if (isOwnerComment) {
            const ownerTag = document.createElement('span');
            ownerTag.className = 'comment-owner-tag';
            ownerTag.textContent = 'Owner of website';
            meta.append(ownerTag);
        }

        const subject = document.createElement('h4');
        subject.textContent = comment.subject;
        const message = document.createElement('p');
        message.className = 'comment-message comment-message-collapsed';
        message.textContent = String(comment.message || '');
        const account = getAccount();
        const canDelete = comment.canDelete;
        item.append(meta, subject, message);
        commentList.append(item);
        if (message.scrollHeight > message.clientHeight + 1) {
            const expandButton = document.createElement('button');
            expandButton.className = 'comment-expand';
            expandButton.type = 'button';
            expandButton.setAttribute('aria-expanded', 'false');
            expandButton.setAttribute('aria-label', 'Show full comment');
            expandButton.innerHTML = '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
            expandButton.addEventListener('click', () => {
                const expanded = expandButton.getAttribute('aria-expanded') === 'true';
                message.classList.toggle('comment-message-collapsed', expanded);
                expandButton.setAttribute('aria-expanded', String(!expanded));
                expandButton.setAttribute('aria-label', expanded ? 'Show full comment' : 'Collapse comment');
            });
            item.append(expandButton);
        }
        if (canDelete) {
            const actions = document.createElement('div');
            actions.className = 'comment-actions';
            const deleteButton = document.createElement('button');
            deleteButton.className = 'comment-delete';
            deleteButton.type = 'button';
        deleteButton.dataset.commentId = comment.id;
            deleteButton.textContent = 'Delete comment';
            actions.append(deleteButton);
            item.append(actions);
        }
    });
    if (commentViewMore) {
        commentViewMore.hidden = sortedComments.length <= 5;
        commentViewMore.textContent = showAllComments ? 'Show fewer comments' : 'View more comments';
    }
}

if (commentViewMore) {
    commentViewMore.addEventListener('click', () => {
        showAllComments = !showAllComments;
        renderComments();
    });
}

renderComments();

async function loadFeedback() {
    if (!document.getElementById('project-detail')) return;
    const requestId = ++feedbackLoadSequence;
    const accountEmail = normalizeEmail(currentSession?.email);
    try {
        const result = await apiRequest(`/api/projects/${encodeURIComponent(projectStorageId)}/feedback`);
        if (requestId !== feedbackLoadSequence || accountEmail !== normalizeEmail(currentSession?.email)) return;
        currentRating = Number(result.rating || 0);
        ratingCount = Number(result.count || 0);
        selectedRating = Number(result.viewerRating || 0);
        commentsCache = Array.isArray(result.comments) ? result.comments : [];
        updateRatingDisplay(currentRating, ratingCount);
        renderComments();
    } catch { /* Feedback remains in its empty state when the server is unavailable. */ }
}

loadFeedback();

ratingButtons.forEach((button, index) => {
    button.addEventListener('click', async () => {
        if (!isSignedIn()) {
            if (commentStatus) commentStatus.textContent = 'Sign in before submitting a rating.';
            return;
        }

        ratingButtons.forEach((otherButton, otherIndex) => {
            otherButton.classList.toggle('is-selected', otherIndex <= index);
        });
        selectedRating = index + 1;

        try {
            await apiRequest(`/api/projects/${encodeURIComponent(projectStorageId)}/feedback/rating`, { method: 'PUT', body: JSON.stringify({ rating: index + 1 }) });
            await loadFeedback();
            if (commentStatus) commentStatus.textContent = 'Your rating has been saved.';
        } catch (error) { if (commentStatus) commentStatus.textContent = error.message; }
    });
});

if (commentForm && commentStatus) {
    commentForm.addEventListener('submit', async event => {
        event.preventDefault();

        if (!isSignedIn()) {
            commentStatus.textContent = 'Sign in before submitting a comment.';
            return;
        }

        const subjectField = document.getElementById('comment-subject');
        const messageField = document.getElementById('project-comment');
        const subject = subjectField?.value.trim();
        const message = messageField?.value.trim();

        if (!subject || !message) {
            commentStatus.textContent = 'Add a subject and comment before posting.';
            return;
        }

        try {
            await apiRequest(`/api/projects/${encodeURIComponent(projectStorageId)}/feedback/comments`, { method: 'POST', body: JSON.stringify({ subject, message }) });
            await loadFeedback();
            commentForm.reset();
            commentStatus.textContent = 'Comment posted.';
        } catch (error) { commentStatus.textContent = error.message; }
    });
}

if (commentList) {
    commentList.addEventListener('click', event => {
        const deleteButton = event.target.closest('.comment-delete');
        if (!deleteButton || !currentAccountIsAdmin() && !getAccount()) return;

        apiRequest(`/api/projects/${encodeURIComponent(projectStorageId)}/feedback/comments/${encodeURIComponent(deleteButton.dataset.commentId)}`, { method: 'DELETE' }).then(() => loadFeedback()).then(() => { if (commentStatus) commentStatus.textContent = 'Comment deleted.'; }).catch(error => { if (commentStatus) commentStatus.textContent = error.message; });
    });
}

const estimateForm = document.getElementById('estimate-form');
const estimateStatus = document.getElementById('estimate-status');
const requestAccountIsland = document.getElementById('request-account-island');
const requestAccountCopy = document.getElementById('request-account-copy');
const requestAccountLink = requestAccountIsland?.querySelector('a');
const estimateSubmit = estimateForm?.querySelector('button[type="submit"]');
const contactAuthPrompt = document.getElementById('contact-auth-prompt');
const revisionContactMode = Boolean(estimateForm) && new URLSearchParams(window.location.search).get('revision') === 'use';
const revisionRequestNote = document.getElementById('revision-request-note');

function updateRequestAccount() {
    if (!estimateForm) return;
    const signedIn = isSignedIn() && Boolean(getAccount());
    estimateForm.hidden = false;
    if (contactAuthPrompt) contactAuthPrompt.hidden = signedIn;
    if (!requestAccountCopy) return;
    if (!signedIn) {
        requestAccountCopy.textContent = revisionContactMode ? 'Sign in to your portal to use a revision.' : 'An account is optional. Send your brief first.';
        if (revisionContactMode) {
            if (estimateSubmit) estimateSubmit.disabled = true;
            if (revisionRequestNote) revisionRequestNote.textContent = 'Sign in through your portal, then choose Use next to your revision balance.';
        }
        return;
    }

    const account = getAccount();
    const name = `${account.firstName || ''} ${account.lastName || ''}`.trim() || 'Client';
    const strong = document.createElement('strong');
    strong.textContent = 'Client account';
    requestAccountCopy.replaceChildren(strong, document.createTextNode(` Signed in as ${name} (${account.email}).`));
    if (requestAccountLink) requestAccountLink.hidden = true;
    const emailField = document.getElementById('customer-email');
    if (emailField && !emailField.value) emailField.value = account.email || '';
    if (revisionContactMode) {
        const fillField = (id, value) => { const field = document.getElementById(id); if (field && !field.value) field.value = value || ''; };
        fillField('customer-name', name);
        fillField('customer-business', account.business || 'Website revision');
        fillField('customer-phone', account.phone);
        document.getElementById('customer-name').readOnly = true;
        document.getElementById('customer-email').readOnly = true;
        const balance = Number(account.revisions || 0);
        if (estimateSubmit) estimateSubmit.disabled = balance < 1;
        if (revisionRequestNote) revisionRequestNote.textContent = balance > 0
            ? `${balance} revision${balance === 1 ? '' : 's'} available. Sending this request uses one revision.`
            : 'You have no revisions available. Add revision support from the Services page to request another round.';
    }
}

if (estimateForm) {
    if (revisionContactMode) {
        estimateForm.elements.namedItem('request_kind').value = 'revision';
        estimateForm.elements.namedItem('revision_request_id').value = crypto.randomUUID();
        estimateForm.elements.namedItem('details').placeholder = 'Describe the changes you want in this revision round.';
        document.querySelector('[data-contact-title]').textContent = 'Use a revision';
        document.querySelector('[data-contact-description]').textContent = 'Your account details are filled in. Add the changes you want, then send your revision request.';
        if (revisionRequestNote) revisionRequestNote.hidden = false;
        if (estimateSubmit) estimateSubmit.textContent = 'Send revision request';
    }
    const service = new URLSearchParams(window.location.search).get('service');
    const serviceCopy = {
        'one-revision': 'I would like to add one revision round to my project.',
        'two-revisions': 'I would like to add two revision rounds to my project.'
    }[service];
    const detailsField = estimateForm.elements.namedItem('details');
    if (serviceCopy && detailsField && !detailsField.value) detailsField.value = serviceCopy;

    estimateForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (estimateSubmit?.disabled) return;
        if (revisionContactMode && (!getAccount() || Number(getAccount().revisions || 0) < 1)) { updateRequestAccount(); return; }
        if (estimateSubmit) {
            estimateSubmit.disabled = true;
            estimateSubmit.setAttribute('aria-busy', 'true');
            estimateSubmit.innerHTML = '<span class="submit-spinner" aria-hidden="true"></span> Sending request…';
        }
        if (estimateStatus) estimateStatus.textContent = 'Sending your project details securely...';

        try {
            const response = await fetch(estimateForm.action, {
                method: 'POST',
                body: new URLSearchParams(new FormData(estimateForm)),
                signal: AbortSignal.timeout(20000),
                headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', 'X-Crimson-Tab': await crimsonTabReady }
            });
            const result = await response.json();
            if (!response.ok || result.success === false) throw new Error(result.error || result.message || 'Unable to send request.');
            if (revisionContactMode && currentSession) {
                revisionBalanceVersion++;
                currentSession.revisions = result.revisions;
                renderPortalRevisions();
                if (revisionRequestNote) revisionRequestNote.textContent = `One revision used. ${result.revisions} remaining.`;
            }
            if (estimateSubmit) {
                estimateSubmit.removeAttribute('aria-busy');
                estimateSubmit.classList.add('is-sent');
                estimateSubmit.innerHTML = `<i class="fa-solid fa-check" aria-hidden="true"></i> ${response.status === 202 ? 'Request Received!' : 'Message Sent!'}`;
            }
            if (estimateStatus) estimateStatus.textContent = result.message || 'Your project details have been received. We’ll follow up by email.';
            const onboarding = document.getElementById('optional-onboarding');
            if (onboarding) onboarding.hidden = isSignedIn();
            estimateForm.reset();
        } catch (error) {
            if (estimateSubmit) {
                estimateSubmit.disabled = false;
                estimateSubmit.removeAttribute('aria-busy');
                estimateSubmit.textContent = revisionContactMode ? 'Send revision request' : 'Send request';
            }
            if (estimateStatus) estimateStatus.textContent = error.message || 'Unable to send request. Please try again.';
        }
    });
}

updateRequestAccount();

const workSearch = document.getElementById('work-search');
const workResults = document.getElementById('work-results');
const workEmpty = document.getElementById('work-empty');
const workGrid = document.getElementById('work-grid');
const projectCardTemplate = document.getElementById('project-card-template');
let workCards = [...document.querySelectorAll('[data-work-card]')];
function getProjects() { return projectCache; }

function updateWebsiteCount(count) {
    websiteCountResolved = true;
    document.querySelectorAll('[data-counter-key="websites"]').forEach(counter => {
        const websiteCount = displayedWebsiteCount(count);
        counter.dataset.counter = String(websiteCount);
        const badge = counter.closest('.website-count-badge');
        if (badge) badge.hidden = websiteCount === 0; // "0 websites made" hurts more than it helps
        if (websiteCounterReady) animateCounter(counter, websiteCount);
    });
    scheduleWebsiteCounters();
}

async function loadProjectsFromServer() {
    try {
        const result = await apiRequest('/api/projects');
        projectCache = Array.isArray(result.projects) ? result.projects : [];
        projectLoadFailed = false;
        updateWebsiteCount(result.websiteCount ?? projectCache.length);
        renderAdminProjects();
        updateProjectGridLayout();
        bindProjectCards();
        updateAdminProjectCapacity();
    } catch {
        projectLoadFailed = true;
        websiteCountResolved = true;
        scheduleWebsiteCounters();
        if (workEmpty) {
            workEmpty.textContent = 'Projects are temporarily unavailable. Please refresh or try again shortly.';
            workEmpty.hidden = workCards.length !== 0;
        }
    }
}

function renderAdminProjects() {
    if (!workGrid || !projectCardTemplate) return;

    workGrid.replaceChildren();
    const projects = getProjects();
    projects.forEach((project, projectIndex) => {
        const card = projectCardTemplate.content.firstElementChild.cloneNode(true);
        card.classList.add('is-visible');
        card.dataset.workCard = '';
        card.dataset.adminProject = '';
        card.dataset.projectIndex = String(projectIndex);
        card.dataset.projectId = project.id;
        card.dataset.search = `${project.name} ${project.description} ${project.tags || ''}`.toLowerCase();

        const badge = card.querySelector('.icon-badge');
        if (badge && project.logo && (/^https:\/\//.test(project.logo) || /^data:image\/(png|jpeg|webp);base64,/.test(project.logo))) {
            const image = document.createElement('img'); image.src = project.logo; image.alt = ''; image.loading = 'lazy';
            const fallback = badge.cloneNode(true);
            image.addEventListener('error', () => badge.replaceChildren(...fallback.childNodes), { once: true });
            badge.replaceChildren(image);
        }
        card.querySelector('[data-project-name]').textContent = project.name;
        card.querySelector('[data-project-description]').textContent = project.description;
        const typeLabel = project.projectType === 'game' ? 'Game' : 'Website';
        const badges = [typeLabel, ...String(project.badges || '').split(',').map(badge => badge.trim()).filter(Boolean)].slice(0, 3);
        card.querySelectorAll('[data-project-badge]').forEach((badgeElement, badgeIndex) => {
            const badge = badges[badgeIndex];
            badgeElement.textContent = badge || '';
            badgeElement.hidden = !badge;
        });
        const projectRating = Number(project.rating || 0);
        const projectRatingCount = Number(project.ratingCount || 0);
        const ratingValue = card.querySelector('.rating-summary strong');
        const ratingCount = card.querySelector('.rating-summary small');
        const ratingSummary = card.querySelector('.rating-summary');
        if (ratingValue) ratingValue.textContent = projectRating ? projectRating.toFixed(1) : '0.0';
        if (ratingCount) ratingCount.textContent = `${projectRatingCount} rating${projectRatingCount === 1 ? '' : 's'}`;
        if (ratingSummary) ratingSummary.setAttribute('aria-label', projectRating ? `${projectRating} out of 5 stars` : 'No ratings yet');
        card.querySelectorAll('.rating-summary .stars i').forEach((star, starIndex) => {
            star.classList.toggle('muted-star', starIndex >= Math.round(projectRating));
        });
        const link = card.querySelector('[data-project-link]');
        if (link && project.link) link.href = project.link;
        else if (link) link.remove();
        const deleteButton = card.querySelector('[data-project-delete]');
        if (deleteButton && currentAccountIsAdmin()) deleteButton.hidden = false;

        workGrid.append(card);
        revealObserver.observe(card);
    });
    workCards = [...document.querySelectorAll('[data-work-card]')];
    if (workResults) workResults.textContent = `${workCards.length} project${workCards.length === 1 ? '' : 's'}`;
    if (workEmpty) {
        if (projectLoadFailed) workEmpty.textContent = 'Projects are temporarily unavailable. Please refresh or try again shortly.';
        else workEmpty.innerHTML = 'The first finished sites are on their way. <a href="contact.html">Want yours to be one of them?</a>';
        workEmpty.hidden = workCards.length !== 0;
        // A search box over zero projects just looks empty, so hide it until there is work to search.
        const toolbar = document.querySelector('.work-toolbar');
        if (toolbar) toolbar.hidden = workCards.length === 0 && !(workSearch && workSearch.value);
    }
}

renderAdminProjects();

function updateProjectGridLayout() {
    const visibleCards = workCards.filter(card => !card.hidden);
    if (workGrid) workGrid.dataset.visibleCount = String(visibleCards.length);
    visibleCards.forEach((card, index) => {
        const rowStart = Math.floor(index / 3) * 3;
        const rowSize = Math.min(3, visibleCards.length - rowStart);
        card.dataset.rowSize = String(rowSize);
        card.dataset.rowPosition = String(index - rowStart + 1);
    });
}

updateProjectGridLayout();

if (workSearch && workResults) {
    workSearch.addEventListener('input', () => {
        const query = workSearch.value.trim().toLowerCase();
        let visibleCount = 0;

        workCards.forEach(card => {
            const matches = card.dataset.search.includes(query);
            card.hidden = !matches;
            if (matches) visibleCount += 1;
        });

        workResults.textContent = `${visibleCount} project${visibleCount === 1 ? '' : 's'}`;
        if (workEmpty) workEmpty.hidden = visibleCount !== 0;
        updateProjectGridLayout();
    });
}

function bindProjectCards() {
    workCards.forEach(card => {
    const destinationLink = card.querySelector('.work-card-link, .project-link');
    card.setAttribute('role', 'link');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `Open ${card.querySelector('h3')?.textContent || 'project'}`);

    card.addEventListener('click', event => {
        if (event.target.closest('a, button')) return;

        const projectId = card.dataset.projectId;
        if (projectId) window.location.href = `/project?projectId=${encodeURIComponent(projectId)}&project=${encodeURIComponent(card.querySelector('[data-project-name]')?.textContent || '')}`;
    });

    card.addEventListener('keydown', event => {
        if (event.target !== card) return;
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const projectId = card.dataset.projectId;
        if (projectId) window.location.href = `/project?projectId=${encodeURIComponent(projectId)}&project=${encodeURIComponent(card.querySelector('[data-project-name]')?.textContent || '')}`;
        }
    });
    });
}

loadProjectsFromServer();

bindProjectCards();

if (workGrid) {
    workGrid.addEventListener('click', async event => {
        const deleteButton = event.target.closest('[data-project-delete]');
        if (!deleteButton || !currentAccountIsAdmin()) return;

        const card = deleteButton.closest('[data-admin-project]');
        const projectId = card?.dataset.projectId;
        if (!card || !projectId) return;
        if (!await showSiteDialog({
            title: 'Delete this project?',
            message: 'This removes the project from the public portfolio for everyone.',
            confirmLabel: 'Delete project'
        })) return;

        try {
            await apiRequest(`/api/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' });
            await loadProjectsFromServer();
        } catch (error) {
            await showSiteDialog({ title: 'Project could not be deleted', message: error.message, confirmLabel: 'Close', cancelLabel: null, tone: 'info' });
        }
    });
}

const adminProjectForm = document.getElementById('admin-project-form');
const adminProjectCapacity = document.getElementById('admin-project-capacity');
const adminProjectExisting = document.getElementById('admin-project-existing');
const adminProjectSubmit = document.getElementById('admin-project-submit');
const customProjectSelect = document.getElementById('admin-project-select');
const customProjectSelectTrigger = customProjectSelect?.querySelector('.custom-select-trigger');
const customProjectSelectMenu = customProjectSelect?.querySelector('.custom-select-menu');
const projectTypeButtons = [...document.querySelectorAll('[data-project-type]')];
let selectedProjectType = 'website';

function setProjectType(type) {
    selectedProjectType = type === 'game' ? 'game' : 'website';
    projectTypeButtons.forEach(button => {
        const isSelected = button.dataset.projectType === selectedProjectType;
        button.classList.toggle('is-active', isSelected);
        button.setAttribute('aria-selected', String(isSelected));
    });
}

projectTypeButtons.forEach(button => button.addEventListener('click', () => setProjectType(button.dataset.projectType)));
setProjectType('website');

function syncCustomProjectSelect() {
    if (!adminProjectExisting || !customProjectSelect) return;
    const selectedOption = adminProjectExisting.options[adminProjectExisting.selectedIndex];
    const triggerLabel = customProjectSelectTrigger?.querySelector('span');
    if (triggerLabel) triggerLabel.textContent = selectedOption?.textContent || 'Create a new project';
    customProjectSelectMenu?.querySelectorAll('[role="option"]').forEach(option => {
        option.setAttribute('aria-selected', String(option.dataset.value === adminProjectExisting.value));
    });
}

function renderAdminProjectChoices() {
    if (!adminProjectExisting) return;
    const selectedValue = adminProjectExisting.value;
    adminProjectExisting.replaceChildren(new Option('Create a new project', ''));
    customProjectSelectMenu?.replaceChildren();
    const options = [{ label: 'Create a new project', value: '' }];
    getProjects().forEach((project, index) => {
        adminProjectExisting.append(new Option(project.name, String(index)));
        options.push({ label: project.name, value: String(index) });
    });
    adminProjectExisting.value = [...adminProjectExisting.options].some(option => option.value === selectedValue) ? selectedValue : '';
    options.forEach(option => {
        if (!customProjectSelectMenu) return;
        const optionButton = document.createElement('button');
        optionButton.className = 'custom-select-option';
        optionButton.type = 'button';
        optionButton.setAttribute('role', 'option');
        optionButton.setAttribute('aria-selected', 'false');
        optionButton.dataset.value = option.value;
        optionButton.textContent = option.label;
        optionButton.addEventListener('click', () => {
            adminProjectExisting.value = option.value;
            syncCustomProjectSelect();
            customProjectSelectTrigger?.setAttribute('aria-expanded', 'false');
            customProjectSelectMenu.hidden = true;
            adminProjectExisting.dispatchEvent(new Event('change', { bubbles: true }));
        });
        customProjectSelectMenu.append(optionButton);
    });
    syncCustomProjectSelect();
}

if (customProjectSelectTrigger && customProjectSelectMenu) {
    customProjectSelectTrigger.addEventListener('click', () => {
        const isOpen = customProjectSelectTrigger.getAttribute('aria-expanded') === 'true';
        customProjectSelectTrigger.setAttribute('aria-expanded', String(!isOpen));
        customProjectSelectMenu.hidden = isOpen;
    });
    document.addEventListener('click', event => {
        if (!customProjectSelect.contains(event.target)) {
            customProjectSelectTrigger.setAttribute('aria-expanded', 'false');
            customProjectSelectMenu.hidden = true;
        }
    });
    customProjectSelectTrigger.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            customProjectSelectTrigger.setAttribute('aria-expanded', 'false');
            customProjectSelectMenu.hidden = true;
        }
    });
}

function loadAdminProject(projectIndex) {
    const project = getProjects()[Number(projectIndex)];
    if (!project) {
        adminProjectSubmit.textContent = 'Add project';
        return;
    }

    const whatBuilt = project.whatBuilt || project;

    document.getElementById('admin-project-name').value = project.name || '';
    document.getElementById('admin-project-description').value = project.description || '';
    const logoField = document.getElementById('admin-project-logo');
    logoField.value = project.logo?.startsWith('data:') ? '' : (project.logo || '');
    logoField.dataset.upload = project.logo?.startsWith('data:') ? project.logo : '';
    document.getElementById('project-logo-status').textContent = project.logo ? 'A logo is saved for this project. Upload a replacement or remove it below.' : 'Leave empty to keep the droplet.';
    document.getElementById('admin-project-logo-file').value = '';
    document.getElementById('admin-project-tags').value = project.tags || whatBuilt.tags || '';
    document.getElementById('admin-project-link').value = project.link || '';
    document.getElementById('admin-project-owner-email').value = project.ownerEmail || '';
    document.getElementById('admin-project-badges').value = project.badges || '';
    document.getElementById('admin-project-direction').value = project.direction || whatBuilt.direction || '';
    document.getElementById('admin-project-structure').value = project.structure || whatBuilt.structure || '';
    document.getElementById('admin-project-focus').value = project.focus || whatBuilt.focus || '';
    document.getElementById('admin-project-build-title').value = project.buildTitle || whatBuilt.title || whatBuilt.buildTitle || '';
    document.getElementById('admin-project-build-description').value = project.buildDescription || whatBuilt.description || whatBuilt.buildDescription || '';
    for (const key of ['problem', 'solution', 'impact', 'tools']) document.getElementById(`admin-project-${key}`).value = project[key] || '';
    setProjectType(project.projectType || project.type || 'website');
    adminProjectSubmit.textContent = 'Save project changes';
}

if (adminProjectExisting) adminProjectExisting.addEventListener('change', () => {
    if (adminProjectExisting.value === '') {
        adminProjectForm?.reset();
        setProjectType('website');
        syncCustomProjectSelect();
        if (adminProjectSubmit) adminProjectSubmit.textContent = 'Add project';
        return;
    }
    loadAdminProject(adminProjectExisting.value);
});

function updateAdminProjectCapacity() {
    if (!adminProjectForm || !adminProjectCapacity) return;
    const count = getProjects().length;
    adminProjectCapacity.textContent = `${count} active project${count === 1 ? '' : 's'}`;
    renderAdminProjectChoices();
}

if (adminProjectForm) {
    adminProjectForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!currentAccountIsAdmin() || adminProjectSubmit?.disabled) return;
        adminProjectSubmit.disabled = true;
        const status = document.getElementById('admin-project-status');

        const project = {
            name: document.getElementById('admin-project-name')?.value.trim(),
            description: document.getElementById('admin-project-description')?.value.trim(),
            logo: document.getElementById('admin-project-logo')?.dataset.upload || document.getElementById('admin-project-logo')?.value.trim(),
            tags: document.getElementById('admin-project-tags')?.value.trim(),
            link: document.getElementById('admin-project-link')?.value.trim(),
            ownerEmail: normalizeEmail(document.getElementById('admin-project-owner-email')?.value),
            badges: document.getElementById('admin-project-badges')?.value.trim(),
            direction: document.getElementById('admin-project-direction')?.value.trim(),
            structure: document.getElementById('admin-project-structure')?.value.trim(),
            focus: document.getElementById('admin-project-focus')?.value.trim(),
            buildTitle: document.getElementById('admin-project-build-title')?.value.trim(),
            buildDescription: document.getElementById('admin-project-build-description')?.value.trim(),
            ...Object.fromEntries(['problem', 'solution', 'impact', 'tools'].map(key => [key, document.getElementById(`admin-project-${key}`).value.trim()])),
            projectType: selectedProjectType
        };
        const isEditing = adminProjectExisting?.value !== '';
        const selectedIndex = Number(adminProjectExisting?.value);
        const existingProject = isEditing ? getProjects()[selectedIndex] : null;
        try {
            const endpoint = existingProject ? `/api/projects/${encodeURIComponent(existingProject.id)}` : '/api/projects';
            await apiRequest(endpoint, { method: existingProject ? 'PUT' : 'POST', body: JSON.stringify(existingProject ? { ...project, id: existingProject.id } : project) });
            adminProjectForm.reset();
            setProjectType('website');
            syncCustomProjectSelect();
            if (status) status.textContent = isEditing ? 'Project changes saved.' : 'Project added to the Projects page.';
            if (adminProjectSubmit) adminProjectSubmit.textContent = 'Add project';
            await loadProjectsFromServer();
        } catch (error) { if (status) status.textContent = error.message; }
        finally { adminProjectSubmit.disabled = false; }
    });
}

updateAdminProjectCapacity();

const adminManagementForm = document.getElementById('admin-management-form');
const adminList = document.getElementById('admin-list');
const adminManagementStatus = document.getElementById('admin-management-status');
let adminCache = [];

function renderAdminManagement() {
    if (!adminList) return;
    const account = getAccount();
    if (!currentAccountIsAdmin()) {
        adminList.innerHTML = '<p class="admin-access-note">This page is only available to administrators.</p>';
        if (adminManagementForm) adminManagementForm.hidden = true;
        return;
    }

    if (adminManagementForm) adminManagementForm.hidden = false;

    const admins = adminCache.length ? adminCache : getAdmins();
    adminList.replaceChildren();
    admins.forEach(admin => {
        const item = document.createElement('div');
        item.className = 'admin-list-item';
        const adminEmail = normalizeEmail(admin.email || (admin.accountId === getAccount()?.id ? getAccount()?.email : ''));
        const isOwner = Boolean(admin.isOwner);
        const identity = document.createElement('div');
        identity.className = 'admin-list-identity';
        const name = document.createElement('strong');
        name.textContent = admin.name || 'Administrator';
        const role = document.createElement('span');
        role.className = 'admin-role';
        role.textContent = isOwner ? 'Owner' : 'Administrator';
        const email = document.createElement('span');
        email.textContent = adminEmail || 'Email unavailable';
        identity.append(name, role);
        item.append(identity, email);
        const isCurrentAccount = adminEmail === normalizeEmail(getAccount()?.email);
        if (!isOwner && admin.accountId && !isCurrentAccount) {
            const deleteButton = document.createElement('button');
            deleteButton.className = 'admin-delete';
            deleteButton.type = 'button';
            deleteButton.dataset.adminId = admin.accountId;
            deleteButton.textContent = 'Delete';
            item.append(deleteButton);
        }
        adminList.append(item);
    });
}

async function loadAdminManagement() {
    if (!adminList || !currentAccountIsAdmin()) { renderAdminManagement(); return; }
    try {
        const result = await apiRequest('/api/admins');
        adminCache = Array.isArray(result.admins) ? result.admins : [];
        localStorage.setItem('crimsonAdmins', JSON.stringify({ admins: adminCache, savedAt: Date.now() }));
    } catch (error) {
        if (adminManagementStatus) adminManagementStatus.textContent = `${error.message} Showing the last recent roster, if available.`;
    }
    renderAdminManagement();
}

loadAdminManagement();

if (adminList) {
    adminList.addEventListener('click', async event => {
        const deleteButton = event.target.closest('[data-admin-id]');
        if (!deleteButton || !currentAccountIsAdmin()) return;
        if (!await showSiteDialog({
            title: 'Remove administrator?',
            message: 'This person will lose access to administrator tools.',
            confirmLabel: 'Remove administrator'
        })) return;
        try {
            await apiRequest(`/api/admins/${encodeURIComponent(deleteButton.dataset.adminId)}`, { method: 'DELETE' });
            if (adminManagementStatus) adminManagementStatus.textContent = 'Administrator removed.';
            await loadAdminManagement();
        } catch (error) {
            if (adminManagementStatus) adminManagementStatus.textContent = error.message;
        }
    });
}

const newsletterSubscriberList = document.getElementById('newsletter-subscriber-list');
const newsletterSubscriberSearch = document.getElementById('newsletter-subscriber-search');
const newsletterSubscriberEmpty = document.getElementById('newsletter-subscriber-empty');
const newsletterSubscriberStatus = document.getElementById('newsletter-subscriber-status');
let newsletterSubscriberCache = [];

function renderNewsletterSubscribers() {
    if (!newsletterSubscriberList) return;
    const query = requestValue(newsletterSubscriberSearch?.value).toLowerCase();
    if (!currentAccountIsAdmin()) {
        newsletterSubscriberList.innerHTML = '<p class="admin-access-note">This page is only available to administrators.</p>';
        if (newsletterSubscriberEmpty) newsletterSubscriberEmpty.hidden = true;
        return;
    }

    const subscribers = newsletterSubscriberCache.filter(subscriber => `${subscriber.name} ${subscriber.email}`.toLowerCase().includes(query));
    newsletterSubscriberList.replaceChildren();
    subscribers.forEach(subscriber => {
        const item = document.createElement('div');
        item.className = 'admin-list-item';
        const identity = document.createElement('div');
        identity.className = 'admin-list-identity';
        const name = document.createElement('strong');
        name.textContent = subscriber.name || 'Subscriber';
        const badge = document.createElement('span');
        badge.className = 'admin-role';
        badge.textContent = 'Newsletter';
        const email = document.createElement('span');
        email.textContent = subscriber.email || 'Email unavailable';
        identity.append(name, badge);
        item.append(identity, email);
        const deleteButton = document.createElement('button');
        deleteButton.className = 'admin-delete';
        deleteButton.type = 'button';
        deleteButton.dataset.subscriberId = subscriber.accountId;
        deleteButton.textContent = 'Delete';
        item.append(deleteButton);
        newsletterSubscriberList.append(item);
    });

    if (newsletterSubscriberEmpty) {
        newsletterSubscriberEmpty.hidden = subscribers.length !== 0;
        newsletterSubscriberEmpty.textContent = query ? 'No matching subscribers found.' : 'No newsletter subscribers yet.';
    }
}

async function loadNewsletterSubscribers() {
    if (!newsletterSubscriberList || !currentAccountIsAdmin()) { renderNewsletterSubscribers(); return; }
    try {
        const result = await apiRequest('/api/newsletter/subscribers');
        newsletterSubscriberCache = Array.isArray(result.subscribers) ? result.subscribers : [];
    } catch (error) {
        if (newsletterSubscriberStatus) newsletterSubscriberStatus.textContent = `${error.message} Showing the last recent subscriber list, if available.`;
    }
    renderNewsletterSubscribers();
}

if (newsletterSubscriberList) {
    newsletterSubscriberList.addEventListener('click', async event => {
        const deleteButton = event.target.closest('[data-subscriber-id]');
        if (!deleteButton || !currentAccountIsAdmin()) return;
        const subscriber = newsletterSubscriberCache.find(item => item.accountId === deleteButton.dataset.subscriberId);
        if (!await showSiteDialog({
            title: 'Remove subscriber?',
            message: `${subscriber?.email || 'This person'} will stop receiving newsletter emails.`,
            confirmLabel: 'Remove subscriber'
        })) return;
        try {
            await apiRequest(`/api/newsletter/subscribers/${encodeURIComponent(deleteButton.dataset.subscriberId)}`, { method: 'DELETE' });
            if (newsletterSubscriberStatus) newsletterSubscriberStatus.textContent = 'Subscriber removed from the newsletter list.';
            await loadNewsletterSubscribers();
        } catch (error) {
            if (newsletterSubscriberStatus) newsletterSubscriberStatus.textContent = error.message;
        }
    });
}

const accountManagementList = document.getElementById('account-management-list');
const accountManagementSearch = document.getElementById('account-management-search');
const accountManagementEmpty = document.getElementById('account-management-empty');
const accountManagementStatus = document.getElementById('account-management-status');
let accountManagementCache = [];
const revisionUpdatesPending = new Set();

function renderAccountManagement() {
    if (!accountManagementList) return;
    const query = requestValue(accountManagementSearch?.value).toLowerCase();
    if (!currentAccountIsAdmin()) {
        accountManagementList.innerHTML = '<p class="admin-access-note">This page is only available to administrators.</p>';
        if (accountManagementEmpty) accountManagementEmpty.hidden = true;
        return;
    }

    const accounts = accountManagementCache.filter(account => `${account.name} ${account.email}`.toLowerCase().includes(query));
    const openAccounts = new Set([...accountManagementList.querySelectorAll('details[open]')].map(item => item.dataset.managedAccount));
    accountManagementList.replaceChildren();
    const dateLabel = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString() : 'Not recorded';
    accounts.forEach(account => {
        const item = document.createElement('details');
        item.className = 'account-details';
        item.dataset.managedAccount = account.accountId;
        item.open = openAccounts.has(account.accountId);
        const summary = document.createElement('summary');
        const identity = document.createElement('div');
        identity.className = 'admin-list-identity';
        const name = document.createElement('strong');
        name.textContent = account.name || 'Account';
        const badge = document.createElement('span');
        badge.className = 'admin-role';
        badge.textContent = account.role === 'owner' ? 'Owner' : account.role === 'admin' ? 'Administrator' : account.verifiedAt ? 'Verified' : 'Pending';
        const email = document.createElement('span');
        email.className = 'account-summary-email';
        email.textContent = account.email || 'Email unavailable';
        const chevron = document.createElement('i');
        chevron.className = 'fa-solid fa-chevron-down';
        chevron.setAttribute('aria-hidden', 'true');
        identity.append(name, badge);
        summary.append(identity, email, chevron);
        const content = document.createElement('div');
        content.className = 'account-details-content';
        const stats = document.createElement('div');
        stats.className = 'account-metrics';
        for (const [label, count] of [['Websites finished', account.completedWebsites], ['Active websites', account.activeWebsites], ['Revision requests', account.revisionRequests]]) {
            const stat = document.createElement('div');
            const value = document.createElement('strong');
            const title = document.createElement('span');
            value.textContent = String(count || 0);
            title.textContent = label;
            stat.append(value, title);
            stats.append(stat);
        }
        const revisions = document.createElement('div');
        revisions.className = 'account-revision-controls';
        const revisionText = document.createElement('span');
        revisionText.dataset.accountRevisionBalance = account.accountId;
        revisionText.textContent = `Revisions available: ${account.revisions || 0}`;
        const controls = document.createElement('div');
        controls.className = 'revision-actions';
        for (const delta of [-1, 1]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'revision-adjust';
            button.dataset.revisionAccountId = account.accountId;
            button.dataset.revisionDelta = String(delta);
            button.setAttribute('aria-label', `${delta > 0 ? 'Add' : 'Subtract'} one revision for ${account.name}`);
            button.textContent = delta > 0 ? '+' : '−';
            button.disabled = revisionUpdatesPending.has(account.accountId) || (delta < 0 && !account.revisions);
            controls.append(button);
        }
        revisions.append(revisionText, controls);
        const revisionStatus = document.createElement('p');
        revisionStatus.className = 'portal-status';
        revisionStatus.dataset.accountRevisionStatus = account.accountId;
        revisionStatus.setAttribute('role', 'status');
        const information = document.createElement('dl');
        information.className = 'account-information';
        const linked = ['google', 'github'].filter(key => account.connectedProviders?.[key]).map(key => `${key === 'google' ? 'Google' : 'GitHub'}${account.providerEmails?.[key] ? ` (${account.providerEmails[key]})` : ''}`).join(' · ');
        for (const [label, value] of [
            ['Joined', dateLabel(account.createdAt)], ['Email verified', account.verifiedAt ? dateLabel(account.verifiedAt) : 'Not verified'],
            ['Last sign-in', dateLabel(account.lastSignedInAt)], ['Newsletter', account.newsletterOptIn ? 'Subscribed' : 'Not subscribed'],
            ['Connected accounts', linked || 'None'], ['Portal password', account.hasPassword ? 'Set' : 'Not set'],
            ['Business', account.business || 'Not provided'], ['Phone', account.phone || 'Not provided'],
            ['Portfolio websites', String(account.portfolioWebsites || 0)], ['Account ID', account.accountId]
        ]) {
            const term = document.createElement('dt');
            const description = document.createElement('dd');
            term.textContent = label;
            description.textContent = value;
            information.append(term, description);
        }
        content.append(stats, revisions, revisionStatus, information);
        if (isOwnerAccount(getAccount()) && account.role !== 'owner') {
            const deleteButton = document.createElement('button');
            deleteButton.className = 'admin-delete account-delete';
            deleteButton.type = 'button';
            deleteButton.dataset.accountId = account.accountId;
            deleteButton.textContent = 'Delete account';
            content.append(deleteButton);
        }
        item.append(summary, content);
        accountManagementList.append(item);
    });
    if (accountManagementEmpty) {
        accountManagementEmpty.hidden = accounts.length !== 0;
        accountManagementEmpty.textContent = query ? 'No matching accounts found.' : 'No accounts found.';
    }
}

async function loadAccountManagement() {
    if (!accountManagementList || !currentAccountIsAdmin()) { renderAccountManagement(); return; }
    try {
        const result = await apiRequest('/api/accounts');
        accountManagementCache = Array.isArray(result.accounts) ? result.accounts : [];
    } catch (error) {
        if (accountManagementStatus) accountManagementStatus.textContent = `${error.message} Showing the last recent account list, if available.`;
    }
    renderAccountManagement();
}

if (accountManagementList) {
    accountManagementList.addEventListener('click', async event => {
        const revisionButton = event.target.closest('[data-revision-account-id]');
        if (revisionButton && currentAccountIsAdmin()) {
            event.preventDefault();
            event.stopPropagation();
            const id = revisionButton.dataset.revisionAccountId;
            const delta = Number(revisionButton.dataset.revisionDelta);
            if (revisionButton.disabled || revisionUpdatesPending.has(id)) return;
            const row = revisionButton.closest('[data-managed-account]');
            const status = row.querySelector('[data-account-revision-status]');
            revisionUpdatesPending.add(id);
            revisionButton.closest('.revision-actions').querySelectorAll('button').forEach(button => { button.disabled = true; });
            status.textContent = 'Saving revisions…';
            try {
                const result = await apiRequest('/api/accounts/revisions', { method: 'POST', body: JSON.stringify({ accountId: id, delta }) });
                if (!result.account || !Number.isSafeInteger(result.account.revisions)) throw new Error('The server did not confirm the revision balance. Refresh the page and try again.');
                accountManagementCache = accountManagementCache.map(account => account.accountId === id ? result.account : account);
                row.querySelector('[data-account-revision-balance]').textContent = `Revisions available: ${result.account.revisions}`;
                if (result.account.accountId === getAccount()?.id || normalizeEmail(result.account.email) === normalizeEmail(getAccount()?.email)) {
                    revisionBalanceVersion++;
                    currentSession.revisions = result.account.revisions;
                    renderPortalRevisions();
                }
                status.textContent = `Saved. ${result.account.revisions} revision${result.account.revisions === 1 ? '' : 's'} available.`;
            } catch (error) {
                status.textContent = `Could not save revisions: ${error.message}`;
            } finally {
                revisionUpdatesPending.delete(id);
                const account = accountManagementCache.find(account => account.accountId === id);
                row.querySelectorAll('[data-revision-account-id]').forEach(button => {
                    button.disabled = Number(button.dataset.revisionDelta) < 0 && !account?.revisions;
                });
            }
            return;
        }
        const deleteButton = event.target.closest('[data-account-id]');
        if (!deleteButton || !currentAccountIsAdmin()) return;
        if (!await showSiteDialog({
            title: 'Delete this account?',
            message: 'This permanently removes the account and its related data.',
            confirmLabel: 'Delete account'
        })) return;
        try {
            const target = accountManagementCache.find(account => account.accountId === deleteButton.dataset.accountId);
            await apiRequest(`/api/accounts/${encodeURIComponent(deleteButton.dataset.accountId)}`, { method: 'DELETE' });
            if (target && normalizeEmail(target.email) === normalizeEmail(getAccount()?.email)) {
                await apiRequest('/api/auth/signout', { method: 'POST' }).catch(() => {});
                currentSession = null;
                if (portalPreview) portalPreview.hidden = true;
                if (portalLayout) portalLayout.classList.add('signed-out');
                showSigninPanel();
            }
            if (accountManagementStatus) accountManagementStatus.textContent = 'Account data deleted.';
            await loadAccountManagement();
            await loadNewsletterSubscribers();
        } catch (error) {
            if (accountManagementStatus) accountManagementStatus.textContent = error.message;
        }
    });
}
accountManagementSearch?.addEventListener('input', renderAccountManagement);

const requestList = document.getElementById('request-list');
const requestSearch = document.getElementById('request-search');
const requestEmpty = document.getElementById('request-empty');
const requestTabs = [...document.querySelectorAll('[data-request-tab]')];
const requestCounts = [...document.querySelectorAll('[data-request-count]')];
const workspaceUpdates = document.getElementById('workspace-updates');
const workspaceNotificationList = document.getElementById('workspace-notification-list');
const workspaceEmpty = document.getElementById('workspace-empty');
const workspaceProgress = document.querySelector('[data-workspace-progress]');
const workspaceState = document.querySelector('[data-project-state]');
const workspaceMessage = document.querySelector('[data-workspace-message]');
const workspaceProgressLabel = document.querySelector('[data-workspace-progress-label]');
const workspaceStatProgress = document.querySelector('[data-workspace-stat-progress]');
const workspaceStatUpdates = document.querySelector('[data-workspace-stat-updates]');
const workspaceStatNext = document.querySelector('[data-workspace-stat-next]');
const activeProjectsLabel = document.querySelector('[data-active-projects]');
let contactRequests = [];
let spamRequests = [];
let activeRequestStatus = 'pending';
const spamToolbar = document.getElementById('spam-toolbar');
const spamClearAll = document.getElementById('spam-clear-all');

function requestValue(value) {
    return String(value || '').trim();
}

function formatRequestDate(value, includeTime = true) {
    if (!value) return 'Unknown date';
    return new Date(value).toLocaleString([], includeTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
}

function renderContactRequests() {
    if (!requestList) return;
    const query = requestValue(requestSearch?.value).toLowerCase();
    const statusCounts = { pending: 0, confirmed: 0, completed: 0, spam: spamRequests.length };
    contactRequests.forEach(request => {
        if (statusCounts[request.status] !== undefined) statusCounts[request.status] += 1;
    });
    requestCounts.forEach(count => {
        count.textContent = String(statusCounts[count.dataset.requestCount] || 0);
    });
    if (spamToolbar) spamToolbar.hidden = activeRequestStatus !== 'spam';
    if (activeRequestStatus === 'spam') { renderSpamRequests(query); return; }
    const visibleRequests = contactRequests
        .filter(request => request.status === activeRequestStatus)
        .filter(request => `${request.name} ${request.business} ${request.email}`.toLowerCase().includes(query));
    requestList.replaceChildren();
    visibleRequests.forEach(request => {
        const item = document.createElement('details');
        item.className = 'request-item';
        const summary = document.createElement('summary');
        const summaryName = document.createElement('strong');
        summaryName.textContent = `${request.kind === 'revision' ? 'Revision · ' : ''}${request.name || request.email || 'Unnamed request'}`;
        const summaryDate = document.createElement('time');
        summaryDate.dateTime = request.createdAt || '';
        summaryDate.textContent = formatRequestDate(request.createdAt);
        const summaryProgress = document.createElement('span');
        summaryProgress.className = 'request-summary-progress';
        summaryProgress.textContent = `${Number(request.progress || 0)}% complete`;
        const deleteButton = document.createElement('button');
        deleteButton.className = 'request-delete-button';
        deleteButton.type = 'button';
        deleteButton.title = 'Delete request';
        deleteButton.setAttribute('aria-label', `Delete request from ${request.name || request.email}`);
        deleteButton.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
        deleteButton.addEventListener('click', async event => {
            event.preventDefault();
            event.stopPropagation();
            if (!await showSiteDialog({
                title: 'Delete this request?',
                message: 'This permanently removes the request and its project updates.',
                confirmLabel: 'Delete request'
            })) return;
            try {
                await apiRequest(`/api/contact-requests/${encodeURIComponent(request.id)}`, { method: 'DELETE' });
                item.remove();
                await loadContactRequests();
                await loadAccountManagement();
            } catch (error) { requestEmpty.textContent = error.message; }
        });
        summary.append(summaryName, summaryProgress, summaryDate, deleteButton);
        const details = document.createElement('div');
        details.className = 'request-item-details';
        const fields = [
            ['Request type', request.kind === 'revision' ? 'Use one revision round' : 'Website project'],
            ['Email', request.email],
            ['Business', request.business],
            ['Phone', request.phone],
            ['Budget', request.budget],
            ['Pages', request.pages],
            ['Project details', request.details],
            ['Goal', request.projectGoal],
            ['Style', request.projectStyle],
            ['Timeline', request.projectTimeline]
        ];
        fields.filter(([, value]) => requestValue(value)).forEach(([label, value]) => {
            const field = document.createElement('p');
            const fieldLabel = document.createElement('strong');
            fieldLabel.textContent = `${label}: `;
            field.append(fieldLabel, document.createTextNode(requestValue(value)));
            details.append(field);
        });
        const progress = Number(request.progress || 0);
        const progressField = document.createElement('p');
        const progressLabel = document.createElement('strong');
        progressLabel.textContent = 'Progress: ';
        progressField.append(progressLabel, document.createTextNode(`${progress}%`));
        details.append(progressField);
        if (activeRequestStatus === 'confirmed') {
            const updateForm = document.createElement('form');
            updateForm.className = 'request-update-form';
            updateForm.innerHTML = `<div class="request-progress-control"><div class="request-progress-heading"><span>Project progress</span><output>${progress}%</output></div><div class="request-progress-visual" style="--progress: ${progress}%"><span class="request-progress-fill"></span><span class="request-progress-thumb"></span><input class="request-progress-slider" aria-label="Project progress percentage" type="range" min="0" max="100" step="1" value="${progress}"></div></div><label>Update note<textarea rows="3" maxlength="1000" placeholder="Example: Just updated your profile section."></textarea></label>`;
            const slider = updateForm.querySelector('.request-progress-slider');
            const output = updateForm.querySelector('output');
            const visual = updateForm.querySelector('.request-progress-visual');
            slider.addEventListener('input', () => { output.textContent = `${slider.value}%`; visual.style.setProperty('--progress', `${slider.value}%`); });
            const saveButton = document.createElement('button');
            saveButton.className = 'btn btn-secondary';
            saveButton.type = 'submit';
            saveButton.textContent = 'Save update';
            updateForm.append(saveButton);
            updateForm.addEventListener('submit', async event => {
                event.preventDefault();
                saveButton.disabled = true;
                try {
                    await apiRequest(`/api/contact-requests/${encodeURIComponent(request.id)}`, { method: 'PATCH', body: JSON.stringify({ progress: Number(slider.value), note: updateForm.querySelector('textarea').value }) });
                    await loadContactRequests();
                } catch (error) {
                    saveButton.disabled = false;
                    requestEmpty.textContent = error.message;
                }
            });
            details.append(updateForm);
        }
        const statusButton = document.createElement('button');
        statusButton.className = 'btn btn-secondary request-status-button';
        statusButton.type = 'button';
        statusButton.textContent = activeRequestStatus === 'pending' ? 'Mark confirmed' : activeRequestStatus === 'confirmed' ? 'Mark completed' : 'Completed';
        statusButton.disabled = activeRequestStatus === 'completed';
        statusButton.addEventListener('click', async event => {
            event.preventDefault();
            try {
                await apiRequest(`/api/contact-requests/${encodeURIComponent(request.id)}`, { method: 'PATCH', body: JSON.stringify({ status: activeRequestStatus === 'pending' ? 'confirmed' : 'completed' }) });
                await loadContactRequests();
                await loadAccountManagement();
            } catch (error) {
                if (requestEmpty) requestEmpty.textContent = error.message;
            }
        });
        details.append(statusButton);
        item.append(summary, details);
        requestList.append(item);
    });
    requestEmpty.hidden = visibleRequests.length !== 0;
    requestEmpty.textContent = query ? 'No matching requests in this tab.' : 'No requests in this tab yet.';
}

// Spam tab: what the contact-form filter caught. The server deletes each one 30 days after it arrived.
function renderSpamRequests(query) {
    const visible = spamRequests.filter(request => `${request.name} ${request.business} ${request.email} ${request.details}`.toLowerCase().includes(query));
    requestList.replaceChildren();
    visible.forEach(request => {
        const item = document.createElement('details');
        item.className = 'request-item spam-item';
        const summary = document.createElement('summary');
        const summaryName = document.createElement('strong');
        summaryName.textContent = request.name || request.email || 'Unnamed message';
        const score = document.createElement('span');
        score.className = 'request-summary-progress spam-score';
        score.textContent = `Spam score ${Number(request.spamScore || 0)}`;
        const summaryDate = document.createElement('time');
        summaryDate.dateTime = request.createdAt || '';
        summaryDate.textContent = formatRequestDate(request.createdAt);
        const deleteButton = document.createElement('button');
        deleteButton.className = 'request-delete-button';
        deleteButton.type = 'button';
        deleteButton.title = 'Delete now';
        deleteButton.setAttribute('aria-label', `Delete spam from ${request.name || request.email}`);
        deleteButton.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
        deleteButton.addEventListener('click', async event => {
            event.preventDefault();
            event.stopPropagation();
            try {
                await apiRequest(`/api/contact-requests/${encodeURIComponent(request.id)}`, { method: 'DELETE' });
                await loadContactRequests();
            } catch (error) { requestEmpty.textContent = error.message; requestEmpty.hidden = false; }
        });
        summary.append(summaryName, score, summaryDate, deleteButton);
        const details = document.createElement('div');
        details.className = 'request-item-details';
        [
            ['Why it was flagged', (request.spamReasons || []).join(', ')],
            ['Deletes itself', request.expiresAt ? formatRequestDate(request.expiresAt, false) : ''],
            ['Email', request.email],
            ['Business', request.business],
            ['Phone', request.phone],
            ['Budget', request.budget],
            ['Pages', request.pages],
            ['Message', request.details]
        ].filter(([, value]) => requestValue(value)).forEach(([label, value]) => {
            const field = document.createElement('p');
            const fieldLabel = document.createElement('strong');
            fieldLabel.textContent = `${label}: `;
            field.append(fieldLabel, document.createTextNode(requestValue(value)));
            details.append(field);
        });
        const restoreButton = document.createElement('button');
        restoreButton.className = 'btn btn-secondary request-status-button';
        restoreButton.type = 'button';
        restoreButton.textContent = 'Not spam: move to Pending';
        restoreButton.addEventListener('click', async event => {
            event.preventDefault();
            restoreButton.disabled = true;
            try {
                await apiRequest(`/api/spam-requests/${encodeURIComponent(request.id)}/restore`, { method: 'POST' });
                await loadContactRequests();
            } catch (error) { restoreButton.disabled = false; requestEmpty.textContent = error.message; requestEmpty.hidden = false; }
        });
        details.append(restoreButton);
        item.append(summary, details);
        requestList.append(item);
    });
    requestEmpty.hidden = visible.length !== 0;
    requestEmpty.textContent = query ? 'No matching spam.' : 'No spam right now.';
    if (spamClearAll) spamClearAll.disabled = spamRequests.length === 0;
}

spamClearAll?.addEventListener('click', async () => {
    if (!await showSiteDialog({
        title: 'Delete all spam?',
        message: `This permanently removes ${spamRequests.length} spam message${spamRequests.length === 1 ? '' : 's'}.`,
        confirmLabel: 'Delete all spam'
    })) return;
    try {
        await apiRequest('/api/spam-requests', { method: 'DELETE' });
        await loadContactRequests();
    } catch (error) { requestEmpty.textContent = error.message; requestEmpty.hidden = false; }
});

function renderWorkspaceUpdates(requests) {
    if (!workspaceUpdates) return;
    workspaceUpdates.hidden = !currentSession;
    if (!currentSession || !workspaceNotificationList) return;
    const activeRequest = requests.find(request => request.status !== 'completed') || requests[0];
    if (portalPreview) portalPreview.classList.toggle('has-project', Boolean(activeRequest));
    const progress = Number(activeRequest?.progress || 0);
    const notifications = requests.flatMap(request => (request.notifications || []).map(notification => ({ ...notification, projectName: request.business || 'Your project' })))
        .sort((first, second) => new Date(second.createdAt) - new Date(first.createdAt));
    if (workspaceState) workspaceState.textContent = activeRequest ? activeRequest.status === 'completed' ? 'Project completed' : 'Project in progress' : 'No current projects yet';
    if (activeProjectsLabel) activeProjectsLabel.textContent = activeRequest ? activeRequest.status === 'completed' ? 'Project completed' : '1 active project' : 'No active project';
    if (workspaceMessage) workspaceMessage.textContent = activeRequest ? `Your project is ${progress}% complete. New progress notes will appear here as work continues.` : 'Your workspace will show project updates, files, approvals, and milestones here when a project is connected.';
    if (workspaceProgressLabel) workspaceProgressLabel.textContent = activeRequest ? 'Project progress' : 'Waiting for a project';
    if (workspaceStatProgress) workspaceStatProgress.textContent = activeRequest ? `${progress}%` : '--';
    if (workspaceStatUpdates) workspaceStatUpdates.textContent = String(notifications.length).padStart(2, '0');
    if (workspaceStatNext) workspaceStatNext.textContent = notifications[0] ? `${Number(notifications[0].progress || progress)}%` : activeRequest ? 'Started' : '--';
    if (workspaceProgress) {
        workspaceProgress.textContent = `${progress}% complete`;
        workspaceProgress.hidden = !activeRequest;
    }
    const progressValue = document.querySelector('[data-workspace-progress-value]');
    if (progressValue) progressValue.textContent = `${progress}% complete`;
    const track = document.querySelector('.portal-progress-track');
    const trackFill = track?.querySelector('span');
    if (trackFill) trackFill.style.width = `${progress}%`;
    if (track) track.setAttribute('aria-label', `Project progress: ${progress} percent`);
    workspaceNotificationList.replaceChildren();
    notifications.forEach(notification => {
        const item = document.createElement('article');
        item.className = 'workspace-notification';
        const heading = document.createElement('div');
        heading.className = 'workspace-notification-heading';
        const title = document.createElement('strong');
        title.textContent = notification.projectName;
        const date = document.createElement('time');
        date.dateTime = notification.createdAt || '';
        date.textContent = formatRequestDate(notification.createdAt);
        heading.append(title, date);
        const message = document.createElement('p');
        message.textContent = notification.message;
        const deleteButton = document.createElement('button');
        deleteButton.className = 'request-delete-button';
        deleteButton.type = 'button';
        deleteButton.title = 'Delete notification';
        deleteButton.setAttribute('aria-label', 'Delete notification');
        deleteButton.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
        deleteButton.addEventListener('click', async () => {
            try {
                await apiRequest(`/api/my-workspace/notifications/${encodeURIComponent(notification.id)}`, { method: 'DELETE' });
                await loadWorkspaceUpdates();
            } catch (error) { if (workspaceEmpty) workspaceEmpty.textContent = error.message; }
        });
        item.append(heading, message, deleteButton);
        workspaceNotificationList.append(item);
    });
    if (workspaceEmpty) {
        workspaceEmpty.hidden = notifications.length !== 0;
        workspaceEmpty.textContent = 'Your project updates will appear here.';
    }
}

async function loadWorkspaceUpdates() {
    if (!workspaceUpdates || !currentSession) return;
    const session = currentSession;
    const balanceVersion = revisionBalanceVersion;
    try {
        const result = await apiRequest('/api/my-workspace');
        if (currentSession !== session) return;
        if (balanceVersion === revisionBalanceVersion && Number.isSafeInteger(result.revisions)) {
            currentSession.revisions = result.revisions;
            renderPortalRevisions();
        }
        renderWorkspaceUpdates(Array.isArray(result.requests) ? result.requests : []);
    } catch { /* The workspace can still show its signed-in shell if updates are unavailable. */ }
}

setInterval(() => {
    if (currentSession) loadWorkspaceUpdates();
}, 30000);

async function loadContactRequests() {
    if (!requestList || !currentAccountIsAdmin()) return;
    try {
        const result = await apiRequest('/api/contact-requests');
        contactRequests = Array.isArray(result.requests) ? result.requests : [];
        spamRequests = Array.isArray(result.spam) ? result.spam : [];
        renderContactRequests();
    } catch { /* The empty state remains visible if the queue is unavailable. */ }
}

requestTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        activeRequestStatus = tab.dataset.requestTab;
        requestTabs.forEach(otherTab => otherTab.setAttribute('aria-selected', String(otherTab === tab)));
        renderContactRequests();
    });
});

if (requestSearch) requestSearch.addEventListener('input', renderContactRequests);
renderContactRequests();

const projectDetail = document.getElementById('project-detail');
if (projectDetail) {
    const projectId = new URLSearchParams(window.location.search).get('projectId');
    const projectName = new URLSearchParams(window.location.search).get('project');
    const detailStatus = projectDetail.querySelector('[data-detail-status]');

    function renderProjectDetails(project) {
        document.body.classList.remove('project-unavailable');
        projectStorageId = project.id;
        projectOwnerEmail = normalizeEmail(project.ownerEmail);
        projectDetail.querySelector('[data-detail-name]').textContent = project.name;
        projectDetail.querySelector('[data-detail-description]').textContent = project.description;
        const whatBuilt = project.whatBuilt || {};
        document.querySelector('[data-detail-tags]').textContent = project.tags || whatBuilt.tags || '';
        document.querySelector('[data-detail-build-title]').textContent = project.buildTitle || whatBuilt.title || whatBuilt.buildTitle || '';
        document.querySelector('[data-detail-build-description]').textContent = project.buildDescription || whatBuilt.description || whatBuilt.buildDescription || '';
        document.querySelector('[data-detail-direction]').textContent = project.direction || whatBuilt.direction || '';
        document.querySelector('[data-detail-structure]').textContent = project.structure || whatBuilt.structure || '';
        document.querySelector('[data-detail-focus]').textContent = project.focus || whatBuilt.focus || '';
        const detailLink = projectDetail.querySelector('[data-detail-link]');
        if (project.link) { detailLink.href = project.link; detailLink.hidden = false; } else detailLink.hidden = true;
        const caseStudy = document.getElementById('project-case-study');
        if (caseStudy) {
            caseStudy.hidden = false;
            document.querySelector('[data-case-problem]').textContent = project.problem || 'Client challenge details will be added to this case study.';
            document.querySelector('[data-case-solution]').textContent = project.solution || project.buildDescription || project.description;
            document.querySelector('[data-case-impact]').textContent = project.impact || 'Measured results have not been published for this project yet.';
            document.querySelector('[data-case-tools]').textContent = project.tools ? `Tools: ${project.tools}` : '';
        }
        document.querySelector('[data-detail-tags]').hidden = false;
        if (detailStatus) detailStatus.hidden = true;
    }

    const cachedProject = projectId
        ? getProjects().find(savedProject => savedProject.id === projectId) || getProjects().find(savedProject => savedProject.name === projectName)
        : getProjects().find(savedProject => savedProject.name === projectName);
    if (cachedProject) {
        renderProjectDetails(cachedProject);
    } else {
        projectDetail.querySelector('[data-detail-name]').textContent = 'Loading project...';
        projectDetail.querySelector('[data-detail-description]').textContent = 'Loading the latest project details.';
    }

    function showProjectNotFound(noSelection = false) {
        document.body.classList.add('project-unavailable');
        projectDetail.querySelector('[data-detail-name]').textContent = noSelection ? 'Choose a project' : 'Project not found';
        projectDetail.querySelector('[data-detail-description]').textContent = noSelection
            ? 'Choose a project from the Projects page to see its details.'
            : 'This project is no longer in the active portfolio.';
        const tags = document.querySelector('[data-detail-tags]');
        const detailLink = projectDetail.querySelector('[data-detail-link]');
        if (tags) tags.hidden = true;
        if (detailLink) detailLink.hidden = true;
        if (detailStatus) {
            detailStatus.hidden = false;
            detailStatus.textContent = 'Return to Projects to choose another project.';
        }
    }

    async function loadProjectDetail() {
        if (!projectId && !projectName) { showProjectNotFound(true); return; }
        try {
            const result = await apiRequest('/api/projects');
            const serverProject = (result.projects || []).find(savedProject => projectId ? savedProject.id === projectId : savedProject.name === projectName)
                || (projectName ? (result.projects || []).find(savedProject => savedProject.name === projectName) : null);
            if (!serverProject) { showProjectNotFound(); return; }
            renderProjectDetails(serverProject);
            await loadFeedback();
        } catch {
            if (!cachedProject) showProjectNotFound();
        }
    }

    loadProjectDetail();
}

if (adminManagementForm) {
    adminManagementForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!currentAccountIsAdmin()) return;

        const admin = {
            name: document.getElementById('admin-name')?.value.trim(),
            email: normalizeEmail(document.getElementById('admin-email')?.value)
        };
        if (!admin.email) return;

        try {
            await apiRequest('/api/admins', { method: 'POST', body: JSON.stringify(admin) });
            adminManagementForm.reset();
            if (adminManagementStatus) adminManagementStatus.textContent = 'Administrator added.';
            loadAdminManagement();
        } catch (error) { if (adminManagementStatus) adminManagementStatus.textContent = error.message; }
    });
}

const newsletterForm = document.getElementById('newsletter-form');
if (newsletterForm) {
    const newsletterSubject = document.getElementById('newsletter-subject');
    const newsletterMessage = document.getElementById('newsletter-message');
    const newsletterStatus = document.getElementById('newsletter-status');
    const newsletterSend = document.getElementById('newsletter-send');
    let savedDraft = null;
    try { savedDraft = JSON.parse(localStorage.getItem('crimsonNewsletterDraft') || 'null'); } catch { savedDraft = null; }
    if (savedDraft) {
        if (newsletterSubject) newsletterSubject.value = savedDraft.subject || '';
        if (newsletterMessage) newsletterMessage.value = savedDraft.message || '';
    }
    newsletterForm.addEventListener('submit', async event => {
        event.preventDefault();
        const draft = {
            subject: newsletterSubject?.value.trim() || '',
            message: newsletterMessage?.value.trim() || '',
            savedAt: Date.now()
        };
        localStorage.setItem('crimsonNewsletterDraft', JSON.stringify(draft));
        if (!draft.subject || !draft.message) {
            if (newsletterStatus) newsletterStatus.textContent = 'Add a subject and message before sending.';
            return;
        }
        if (!await showSiteDialog({
            title: 'Send newsletter?',
            message: `Send “${draft.subject}” to everyone currently subscribed to the newsletter?`,
            confirmLabel: 'Send newsletter',
            tone: 'newsletter'
        })) return;
        if (newsletterSend) {
            newsletterSend.disabled = true;
            newsletterSend.textContent = 'Sending newsletter...';
        }
        if (newsletterStatus) newsletterStatus.textContent = 'Sending to opted-in subscribers...';
        try {
            const result = await apiRequest('/api/newsletter', { method: 'POST', body: JSON.stringify(draft) });
            newsletterForm.reset();
            localStorage.removeItem('crimsonNewsletterDraft');
            if (newsletterStatus) newsletterStatus.textContent = `Newsletter sent to ${result.sent} subscriber${result.sent === 1 ? '' : 's'}${result.failed ? `; ${result.failed} failed` : ''}.`;
        } catch (error) {
            if (newsletterStatus) newsletterStatus.textContent = error.message;
        } finally {
            if (newsletterSend) {
                newsletterSend.disabled = false;
                newsletterSend.textContent = 'Send newsletter';
            }
        }
    });
}

const unsubscribeForm = document.getElementById('unsubscribe-form');
const unsubscribeLinkForm = document.getElementById('unsubscribe-link-form');
const unsubscribeLinkToken = new URLSearchParams(window.location.search).get('token');
if (unsubscribeLinkForm && unsubscribeLinkToken) {
    const unsubscribeIntro = document.getElementById('unsubscribe-intro');
    const unsubscribeLinkStatus = document.getElementById('unsubscribe-link-status');
    const unsubscribeLinkButton = document.getElementById('unsubscribe-link-submit');
    if (unsubscribeIntro) unsubscribeIntro.textContent = 'Use the button below to stop receiving Crimson Creations newsletters.';
    if (unsubscribeForm) unsubscribeForm.hidden = true;
    unsubscribeLinkForm.hidden = false;
    unsubscribeLinkForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (unsubscribeLinkButton) unsubscribeLinkButton.disabled = true;
        if (unsubscribeLinkStatus) unsubscribeLinkStatus.textContent = 'Removing your subscription...';
        try {
            await apiRequest('/api/newsletter/unsubscribe', { method: 'POST', body: JSON.stringify({ token: unsubscribeLinkToken }) });
            if (unsubscribeLinkStatus) unsubscribeLinkStatus.textContent = 'You have been removed from the newsletter list.';
            window.history.replaceState(null, '', '/unsubscribe');
        } catch (error) {
            if (unsubscribeLinkStatus) unsubscribeLinkStatus.textContent = error.message;
            if (unsubscribeLinkButton) unsubscribeLinkButton.disabled = false;
        }
    });
}
if (unsubscribeForm) {
    const unsubscribeStatus = document.getElementById('unsubscribe-status');
    const unsubscribeButton = document.getElementById('unsubscribe-submit');
    unsubscribeForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (unsubscribeButton) {
            unsubscribeButton.disabled = true;
            unsubscribeButton.textContent = 'Sending link...';
        }
        if (unsubscribeStatus) unsubscribeStatus.textContent = 'Checking your newsletter subscription...';
        try {
            const result = await apiRequest('/api/newsletter/unsubscribe-request', {
                method: 'POST',
                body: JSON.stringify({
                    email: document.getElementById('unsubscribe-email')?.value
                })
            });
            if (unsubscribeStatus) unsubscribeStatus.textContent = result.message;
            unsubscribeForm.reset();
        } catch (error) {
            if (unsubscribeStatus) unsubscribeStatus.textContent = error.message;
        } finally {
            if (unsubscribeButton) {
                unsubscribeButton.disabled = false;
                unsubscribeButton.textContent = 'Send removal link';
            }
        }
    });
}

/* Footer ember signature: embers rise through the footer while it is on screen. */
(() => {
    const canvas = document.querySelector('.footer-embers');
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const g = canvas.getContext('2d');
    let embers = [];
    let visible = false;
    let frame = 0;
    const size = () => { const d = window.devicePixelRatio || 1; canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; };
    const spawn = () => ({ x: Math.random() * canvas.width, y: canvas.height + 10, vy: .4 + Math.random() * 1.4, vx: (Math.random() - .5) * .5, r: Math.random() * 2.2 + .6, life: 1, decay: .002 + Math.random() * .004 });
    const tick = () => {
        if (!visible) { frame = 0; return; }
        const d = window.devicePixelRatio || 1;
        if (embers.length < 90) embers.push(spawn());
        g.clearRect(0, 0, canvas.width, canvas.height);
        embers = embers.filter(p => p.life > 0 && p.y > -10);
        g.shadowColor = '#e1061b';
        g.shadowBlur = 8 * d;
        for (const p of embers) {
            p.y -= p.vy * d; p.x += p.vx + Math.sin(p.y * .01) * .3; p.life -= p.decay;
            g.globalAlpha = Math.max(0, p.life) * .9;
            g.fillStyle = p.life > .6 ? '#ff7a3c' : '#e1061b';
            g.beginPath(); g.arc(p.x, p.y, p.r * d, 0, 6.28); g.fill();
        }
        frame = requestAnimationFrame(tick);
    };
    size();
    window.addEventListener('resize', size);
    new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible && !frame) { size(); frame = requestAnimationFrame(tick); }
    }).observe(canvas);
})();


/* Footer year stays current. */
document.querySelectorAll('[data-year]').forEach(year => { year.textContent = String(new Date().getFullYear()); });

/* Home "watch it build": the section pins while scrolling and a website assembles itself.
   Each piece has data-b="start end kind [outStart outEnd]" in 0..1 of the scroll. Nothing fades:
   outlines draw, fills wipe in from the left, small pieces pop, the address types out. */
(() => {
    const section = document.querySelector('.build-scroll');
    if (!section) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = [...section.querySelectorAll('.build-steps li')];
    const bar = section.querySelector('.build-progress span');
    const browser = section.querySelector('.build-browser');
    const pieces = [...section.querySelectorAll('[data-b]')].map(element => {
        const [start, end, kind, outStart, outEnd] = element.dataset.b.split(' ');
        if (kind === 'draw') { element.style.strokeDasharray = '1 1'; }
        return { element, start: +start, end: +end, kind, outStart: outStart ? +outStart : null, outEnd: outEnd ? +outEnd : null, text: element.dataset.text || '' };
    });
    const clamp = value => Math.min(1, Math.max(0, value));
    const local = (p, a, b) => clamp((p - a) / (b - a));
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const overshoot = t => t === 0 ? 0 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
    let last = -1;
    const render = progress => {
        if (Math.abs(progress - last) < 0.0005) return;
        last = progress;
        for (const piece of pieces) {
            const t = local(progress, piece.start, piece.end);
            const style = piece.element.style;
            if (piece.kind === 'draw') {
                const out = piece.outStart === null ? 0 : local(progress, piece.outStart, piece.outEnd);
                style.strokeDashoffset = out > 0 ? String(-easeOut(out)) : String(1 - easeOut(t));
            } else if (piece.kind === 'grow') {
                style.transform = `scaleX(${easeOut(t)})`;
            } else if (piece.kind === 'pop') {
                style.transform = `scale(${overshoot(t)})`;
            } else if (piece.kind === 'type') {
                piece.element.textContent = piece.text.slice(0, Math.round(t * piece.text.length));
            }
        }
        const active = progress < 0.33 ? 0 : progress < 0.68 ? 1 : 2;
        steps.forEach((step, index) => {
            step.classList.toggle('is-active', index === active);
            step.classList.toggle('is-done', index < active);
        });
        if (bar) bar.style.transform = `scaleX(${progress})`;
        browser?.classList.toggle('is-live', progress >= 0.95);
    };
    if (reduce) { render(1); return; }
    let queued = false;
    const update = () => {
        queued = false;
        const rect = section.getBoundingClientRect();
        const travel = rect.height - window.innerHeight;
        render(travel > 0 ? clamp((-rect.top / travel) / 0.92) : 1);
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
})();
