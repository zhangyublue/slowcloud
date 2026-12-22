(() => {
    const root = document.documentElement;
    const body = document.body;
    const toggle = document.querySelector('[data-slowcloud-theme-toggle]');
    const backToTop = document.querySelector('[data-slowcloud-back-to-top]');
    const coverHeader = document.querySelector('[data-slowcloud-cover]');
    const categoryLists = document.querySelectorAll('.category-list');
    const topLoader = document.querySelector('[data-slowcloud-top-loader]');
    const storageKey = 'slowcloud-theme';
    const storage = window.sessionStorage;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const themeMode = body?.dataset.slowcloudThemeMode || 'system';

    const getPreferredTheme = () => {
        const savedTheme = storage.getItem(storageKey);
        if (savedTheme === 'light' || savedTheme === 'dark') {
            return savedTheme;
        }

        if (themeMode === 'dark') {
            return 'dark';
        }

        if (themeMode === 'light') {
            return 'light';
        }

        return mediaQuery.matches ? 'dark' : 'light';
    };

    const applyHeaderContrast = (mode) => {
        if (!coverHeader) {
            return;
        }

        coverHeader.dataset.slowcloudContrast = mode;
    };

    const applyTheme = (theme) => {
        root.dataset.slowcloudTheme = theme;
        applyHeaderContrast(theme === 'dark' ? 'light' : 'dark');
        window.dispatchEvent(new CustomEvent('slowcloud-theme-change', {
            detail: { theme }
        }));

        if (!toggle) {
            return;
        }

        const isDark = theme === 'dark';
        toggle.setAttribute('aria-pressed', String(isDark));
        toggle.setAttribute('aria-label', isDark ? '切换到白天模式' : '切换到黑夜模式');
    };

    applyTheme(getPreferredTheme());
    root.classList.add('slowcloud-ready');

    const compactHeader = document.querySelector('[data-slowcloud-compact-header]');
    const compactHeaderMedia = window.matchMedia('(min-width: 961px)');

    if (compactHeader && !body.classList.contains('slowcloud-body--classic')) {
        const siteNav = compactHeader.querySelector('.slowcloud-site-nav');
        let compactHeaderFrame = 0;
        let expandedHeaderHeight = compactHeader.offsetHeight;

        const updateCompactHeader = () => {
            compactHeaderFrame = 0;
            const canCompact = compactHeaderMedia.matches;
            const compactHeight = parseFloat(getComputedStyle(compactHeader)
                .getPropertyValue('--slowcloud-header-compact-height')) || 64;
            const compactAt = Math.max(0, expandedHeaderHeight - compactHeight);
            const isCompact = canCompact && window.scrollY >= compactAt;
            if (siteNav) {
                const navShift = isCompact ? 0 : Math.min(window.scrollY, compactAt);
                siteNav.style.setProperty('--slowcloud-nav-shift', `${navShift}px`);
            }
            compactHeader.classList.toggle('is-compact', isCompact);
            body.classList.toggle('slowcloud-body--header-compact', isCompact);
        };

        const requestCompactHeaderUpdate = () => {
            if (!compactHeaderFrame) {
                compactHeaderFrame = window.requestAnimationFrame(updateCompactHeader);
            }
        };

        const refreshCompactHeader = () => {
            if (!compactHeader.classList.contains('is-compact')) {
                expandedHeaderHeight = compactHeader.offsetHeight;
            }
            requestCompactHeaderUpdate();
        };

        window.addEventListener('scroll', requestCompactHeaderUpdate, { passive: true });
        window.addEventListener('resize', refreshCompactHeader);
        if (typeof compactHeaderMedia.addEventListener === 'function') {
            compactHeaderMedia.addEventListener('change', refreshCompactHeader);
        } else if (typeof compactHeaderMedia.addListener === 'function') {
            compactHeaderMedia.addListener(refreshCompactHeader);
        }
        updateCompactHeader();
    }

    if (topLoader) {
        let hideTopLoaderTimer = 0;
        let loaderPositionFrame = 0;
        const siteHeader = document.querySelector('.slowcloud-site-header');
        const siteOrigin = window.location.origin;
        const sitePath = `${window.location.pathname}${window.location.search}`;

        const updateTopLoaderPosition = () => {
            loaderPositionFrame = 0;

            if (!siteHeader) {
                topLoader.style.setProperty('--slowcloud-loader-top', '0px');
                return;
            }

            const rect = siteHeader.getBoundingClientRect();
            const headerBottom = Math.max(0, Math.min(rect.bottom, window.innerHeight));
            topLoader.style.setProperty('--slowcloud-loader-top', `${headerBottom > 0 ? headerBottom : 0}px`);
        };

        const requestTopLoaderPosition = () => {
            if (loaderPositionFrame) {
                return;
            }

            loaderPositionFrame = window.requestAnimationFrame(updateTopLoaderPosition);
        };

        const showTopLoader = () => {
            window.clearTimeout(hideTopLoaderTimer);
            updateTopLoaderPosition();
            topLoader.classList.add('is-active');
        };

        const hideTopLoader = () => {
            window.clearTimeout(hideTopLoaderTimer);
            hideTopLoaderTimer = window.setTimeout(() => {
                topLoader.classList.remove('is-active');
            }, 120);
        };

        const isPlainNavigationClick = (event) => (
            event.button === 0
            && !event.defaultPrevented
            && !event.metaKey
            && !event.ctrlKey
            && !event.shiftKey
            && !event.altKey
        );

        const shouldShowLoaderForLink = (link) => {
            if (!link || link.dataset.noLoader !== undefined) {
                return false;
            }

            const href = link.getAttribute('href') || '';
            if (
                href === ''
                || href.startsWith('#')
                || href.startsWith('javascript:')
                || href.startsWith('mailto:')
                || href.startsWith('tel:')
                || link.hasAttribute('download')
                || (link.target && link.target !== '_self')
            ) {
                return false;
            }

            let url;
            try {
                url = new URL(href, window.location.href);
            } catch (error) {
                return false;
            }

            if (url.origin !== siteOrigin) {
                return false;
            }

            const nextPath = `${url.pathname}${url.search}`;
            return nextPath !== sitePath || url.hash === '';
        };

        const shouldShowLoaderForForm = (form) => {
            if (!form || form.dataset.noLoader !== undefined) {
                return false;
            }

            const method = (form.getAttribute('method') || 'get').toLowerCase();
            if (method !== 'get' && method !== 'post') {
                return false;
            }

            const target = form.getAttribute('target') || '';
            if (target && target !== '_self') {
                return false;
            }

            const action = form.getAttribute('action') || window.location.href;
            try {
                return new URL(action, window.location.href).origin === siteOrigin;
            } catch (error) {
                return false;
            }
        };

        window.addEventListener('load', hideTopLoader);
        window.addEventListener('pageshow', hideTopLoader);
        window.addEventListener('pagehide', showTopLoader);
        window.addEventListener('scroll', requestTopLoaderPosition, { passive: true });
        window.addEventListener('resize', requestTopLoaderPosition);
        requestTopLoaderPosition();

        document.addEventListener('click', (event) => {
            if (!isPlainNavigationClick(event)) {
                return;
            }

            const link = event.target.closest('a[href]');
            if (shouldShowLoaderForLink(link)) {
                showTopLoader();
            }
        });

        document.addEventListener('submit', (event) => {
            if (shouldShowLoaderForForm(event.target)) {
                showTopLoader();
            }
        });
    }

    if (toggle) {
        toggle.addEventListener('click', () => {
            const nextTheme = root.dataset.slowcloudTheme === 'dark' ? 'light' : 'dark';
            storage.setItem(storageKey, nextTheme);
            applyTheme(nextTheme);
        });
    }

    if (backToTop) {
        const classicContent = document.querySelector('.slowcloud-body--classic .slowcloud-home-band-stream, .slowcloud-body--classic .slowcloud-content-column');
        const getScrollContainer = () => (
            classicContent && window.matchMedia('(min-width: 961px)').matches ? classicContent : window
        );
        const getScrollTop = () => getScrollContainer() === window
            ? (window.scrollY || document.documentElement.scrollTop || 0)
            : classicContent.scrollTop;
        const updateBackToTop = () => {
            backToTop.hidden = getScrollTop() < 360;
        };

        window.addEventListener('scroll', updateBackToTop, { passive: true });
        window.addEventListener('resize', updateBackToTop);
        if (classicContent) {
            classicContent.addEventListener('scroll', updateBackToTop, { passive: true });
        }
        backToTop.addEventListener('click', () => {
            if (getScrollContainer() === window) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                classicContent.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
        updateBackToTop();
    }

    const syncSystemTheme = (event) => {
        if (themeMode !== 'system' || storage.getItem(storageKey)) {
            return;
        }

        applyTheme(event.matches ? 'dark' : 'light');
    };

    if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', syncSystemTheme);
    } else if (typeof mediaQuery.addListener === 'function') {
        mediaQuery.addListener(syncSystemTheme);
    }

    const detectHeaderContrast = () => {
        if (!coverHeader) {
            return;
        }

        applyHeaderContrast(root.dataset.slowcloudTheme === 'dark' ? 'light' : 'dark');
    };

    detectHeaderContrast();

    categoryLists.forEach((list) => {
        const parentItems = list.querySelectorAll('li');

        parentItems.forEach((item) => {
            const childList = item.querySelector(':scope > ul');
            const link = item.querySelector(':scope > a');
            const count = item.querySelector(':scope > .slowcloud-category-count');

            if (!childList || !link) {
                return;
            }

            item.classList.add('slowcloud-category-list-parent');

            if (count) {
                count.hidden = true;
            }

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'slowcloud-category-toggle iconfont icon-slowcloudarrow-right';
            button.setAttribute('aria-expanded', 'false');
            button.setAttribute('aria-label', `展开 ${link.textContent.trim()}`);

            button.addEventListener('click', () => {
                const isOpen = item.classList.toggle('slowcloud-is-open');
                button.classList.toggle('icon-slowcloudarrow-down', isOpen);
                button.classList.toggle('icon-slowcloudarrow-right', !isOpen);
                button.setAttribute('aria-expanded', String(isOpen));
                button.setAttribute('aria-label', `${isOpen ? '收起' : '展开'} ${link.textContent.trim()}`);
            });

            item.insertBefore(button, childList);
        });
    });

    const articleDetail = document.querySelector('.slowcloud-article-detail');
    const articleImages = articleDetail
        ? Array.from(articleDetail.querySelectorAll('.slowcloud-article-poster-detail, .slowcloud-entry-content img:not(.slowcloud-owo-image)'))
            .filter((image) => !image.closest('a') && (image.currentSrc || image.src))
        : [];

    if (articleImages.length > 0) {
        let lightboxCleanupTimer = 0;
        let currentImageIndex = 0;
        let lastLightboxTrigger = null;
        const hasMultipleImages = articleImages.length > 1;
        const lightbox = document.createElement('div');
        lightbox.className = 'slowcloud-image-lightbox';
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.setAttribute('tabindex', '-1');
        lightbox.setAttribute('aria-label', '图片预览');
        lightbox.innerHTML = [
            '<button type="button" class="slowcloud-image-lightbox__nav slowcloud-image-lightbox__nav--prev" aria-label="上一张图片" hidden>',
            '<span class="iconfont icon-slowcloudarrow-left" aria-hidden="true"></span>',
            '</button>',
            '<div class="slowcloud-image-lightbox__counter" role="status" aria-live="polite" hidden></div>',
            '<figure class="slowcloud-image-lightbox__figure">',
            '<img class="slowcloud-image-lightbox__image" alt="">',
            '<figcaption class="slowcloud-image-lightbox__caption" hidden></figcaption>',
            '</figure>',
            '<button type="button" class="slowcloud-image-lightbox__nav slowcloud-image-lightbox__nav--next" aria-label="下一张图片" hidden>',
            '<span class="iconfont icon-slowcloudarrow-right" aria-hidden="true"></span>',
            '</button>'
        ].join('');
        document.body.appendChild(lightbox);

        const previewImage = lightbox.querySelector('.slowcloud-image-lightbox__image');
        const caption = lightbox.querySelector('.slowcloud-image-lightbox__caption');
        const previousButton = lightbox.querySelector('.slowcloud-image-lightbox__nav--prev');
        const nextButton = lightbox.querySelector('.slowcloud-image-lightbox__nav--next');
        const counter = lightbox.querySelector('.slowcloud-image-lightbox__counter');
        if (hasMultipleImages) {
            previousButton.hidden = false;
            nextButton.hidden = false;
            counter.hidden = false;
        }

        const showLightboxImage = (index) => {
            const image = articleImages[index];
            if (!image) {
                return false;
            }

            const source = image.currentSrc || image.src;
            if (!source) {
                return false;
            }

            currentImageIndex = index;
            const alt = image.getAttribute('alt') || '';
            previewImage.src = source;
            previewImage.alt = alt;
            caption.textContent = alt;
            caption.hidden = alt.trim() === '';
            if (hasMultipleImages) {
                counter.textContent = `${index + 1} / ${articleImages.length}`;
            }
            return true;
        };

        const stepLightboxImage = (step) => {
            if (!hasMultipleImages || !lightbox.classList.contains('is-active')) {
                return;
            }

            showLightboxImage((currentImageIndex + step + articleImages.length) % articleImages.length);
        };

        const closeLightbox = () => {
            window.clearTimeout(lightboxCleanupTimer);
            lightbox.classList.remove('is-active');
            body.classList.remove('slowcloud-lightbox-open');
            if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
                lastLightboxTrigger.focus({preventScroll: true});
            }
            lightboxCleanupTimer = window.setTimeout(() => {
                if (lightbox.classList.contains('is-active')) {
                    return;
                }

                previewImage.removeAttribute('src');
                previewImage.alt = '';
                caption.textContent = '';
                caption.hidden = true;
                lastLightboxTrigger = null;
            }, 220);
        };

        const openLightbox = (image) => {
            const index = articleImages.indexOf(image);
            if (index < 0) {
                return;
            }

            window.clearTimeout(lightboxCleanupTimer);
            if (!showLightboxImage(index)) {
                return;
            }
            lastLightboxTrigger = image;
            body.classList.add('slowcloud-lightbox-open');
            lightbox.classList.add('is-active');
            lightbox.focus({preventScroll: true});
        };

        articleImages.forEach((image) => {
            image.classList.add('slowcloud-lightbox-image');
            image.setAttribute('tabindex', '0');
            image.setAttribute('role', 'button');
            image.setAttribute('aria-label', image.alt ? `查看图片：${image.alt}` : '查看图片');

            image.addEventListener('click', () => {
                openLightbox(image);
            });

            image.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') {
                    return;
                }

                event.preventDefault();
                openLightbox(image);
            });
        });

        previousButton.addEventListener('click', (event) => {
            event.stopPropagation();
            stepLightboxImage(-1);
        });
        nextButton.addEventListener('click', (event) => {
            event.stopPropagation();
            stepLightboxImage(1);
        });

        lightbox.addEventListener('click', closeLightbox);

        document.addEventListener('keydown', (event) => {
            if (!lightbox.classList.contains('is-active')) {
                return;
            }

            if (event.key === 'Escape') {
                closeLightbox();
                return;
            }

            if (!hasMultipleImages || event.altKey || event.ctrlKey || event.metaKey) {
                return;
            }

            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                stepLightboxImage(event.key === 'ArrowLeft' ? -1 : 1);
            }
        });
    }

    const emojiToggle = document.querySelector('[data-slowcloud-emoji-toggle]');
    const emojiPanel = document.querySelector('[data-slowcloud-emoji-panel]');
    const commentTextarea = document.querySelector('#textarea');

    if (emojiToggle && emojiPanel && commentTextarea) {
        const emojiTabs = emojiPanel.querySelectorAll('[data-slowcloud-emoji-tab]');
        const emojiGroups = emojiPanel.querySelectorAll('[data-slowcloud-emoji-group]');

        const closeEmojiPanel = () => {
            emojiPanel.hidden = true;
            emojiToggle.setAttribute('aria-expanded', 'false');
        };

        const switchEmojiGroup = (target) => {
            emojiTabs.forEach((tab) => {
                const isActive = tab.getAttribute('data-target') === target;
                tab.classList.toggle('is-active', isActive);
                tab.setAttribute('aria-selected', String(isActive));
            });

            emojiGroups.forEach((group) => {
                const isActive = group.getAttribute('data-slowcloud-emoji-group') === target;
                group.classList.toggle('is-active', isActive);
                group.hidden = !isActive;
            });
        };

        emojiToggle.addEventListener('click', () => {
            const isHidden = emojiPanel.hidden;
            emojiPanel.hidden = !isHidden ? true : false;
            emojiToggle.setAttribute('aria-expanded', String(isHidden));
        });

        emojiToggle.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') {
                return;
            }

            event.preventDefault();
            const isHidden = emojiPanel.hidden;
            emojiPanel.hidden = !isHidden ? true : false;
            emojiToggle.setAttribute('aria-expanded', String(isHidden));
        });

        emojiTabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                switchEmojiGroup(tab.getAttribute('data-target') || 'emoji');
            });
        });

        emojiPanel.querySelectorAll('[data-slowcloud-emoji]').forEach((button) => {
            button.addEventListener('click', () => {
                const emoji = button.getAttribute('data-slowcloud-emoji') || '';
                const start = commentTextarea.selectionStart ?? commentTextarea.value.length;
                const end = commentTextarea.selectionEnd ?? commentTextarea.value.length;
                const current = commentTextarea.value;

                commentTextarea.value = `${current.slice(0, start)}${emoji}${current.slice(end)}`;
                commentTextarea.focus();

                const nextPosition = start + emoji.length;
                commentTextarea.setSelectionRange(nextPosition, nextPosition);
                closeEmojiPanel();
            });
        });

        switchEmojiGroup(emojiTabs[0]?.getAttribute('data-target') || 'emoji');

        document.addEventListener('click', (event) => {
            if (!emojiPanel.hidden && !emojiPanel.contains(event.target) && !emojiToggle.contains(event.target)) {
                closeEmojiPanel();
            }
        });
    }

    const cancelReplyLink = document.querySelector('#cancel-comment-reply-link');
    const cancelReplyHome = document.querySelector('[data-slowcloud-cancel-reply-home]');
    const commentRespond = document.querySelector('.slowcloud-comment-respond');

    if (cancelReplyLink && cancelReplyHome && commentRespond) {
        const setReplyState = (isReplying) => {
            commentRespond.classList.toggle('slowcloud-is-replying', isReplying);
        };

        setReplyState(false);

        document.addEventListener('click', (event) => {
            const cancelLink = event.target.closest('#cancel-comment-reply-link');
            if (cancelLink) {
                window.setTimeout(() => {
                    cancelReplyHome.appendChild(cancelReplyLink);
                    setReplyState(false);
                }, 0);
                return;
            }

            const replyLink = event.target.closest('.comment-reply a');
            if (!replyLink) {
                return;
            }

            const replyContainer = replyLink.closest('.comment-reply');
            if (!replyContainer) {
                return;
            }

            window.setTimeout(() => {
                replyContainer.appendChild(cancelReplyLink);
                setReplyState(true);
            }, 0);
        });
    }
    function timelineContentNaturalWidth(content) {
        const previous = {
            position: content.style.position,
            visibility: content.style.visibility,
            display: content.style.display,
            width: content.style.width,
            maxWidth: content.style.maxWidth
        };
        Object.assign(content.style, {
            position: 'absolute',
            visibility: 'hidden',
            display: 'block',
            width: 'max-content',
            maxWidth: 'none'
        });
        const width = Math.ceil(content.getBoundingClientRect().width);
        Object.assign(content.style, previous);
        return width;
    }

    function alignTimelines(root) {
        const scope = root || document;
        const mobile = window.matchMedia('(max-width: 640px)').matches;
        scope.querySelectorAll('.slowcloud-timeline--right, .slowcloud-timeline--medium').forEach((timeline) => {
            const items = [...timeline.querySelectorAll('.slowcloud-timeline__item')];
            items.forEach((item) => item.style.removeProperty('--slowcloud-timeline-left-width'));

            if (mobile) {
                timeline.querySelectorAll('.slowcloud-timeline__content--constrained').forEach((content) => {
                    content.classList.remove('slowcloud-timeline__content--constrained');
                });
                return;
            }
            if (timeline.clientWidth <= 0) return;

            const isMedium = timeline.classList.contains('slowcloud-timeline--medium');
            const contents = timeline.querySelectorAll(isMedium
                ? '.slowcloud-timeline__content--left'
                : '.slowcloud-timeline__content');
            let naturalWidth = 0;
            contents.forEach((content) => {
                content.classList.remove('slowcloud-timeline__content--constrained');
                naturalWidth = Math.max(naturalWidth, timelineContentNaturalWidth(content));
            });

            const gaps = isMedium ? 36 : 18;
            const reserved = isMedium ? 14 + 60 : 14;
            const leftWidth = Math.min(naturalWidth, Math.max(0, timeline.clientWidth - gaps - reserved));
            items.forEach((item) => item.style.setProperty('--slowcloud-timeline-left-width', `${leftWidth}px`));
            contents.forEach((content) => content.classList.toggle(
                'slowcloud-timeline__content--constrained',
                content.scrollWidth > content.clientWidth + 1
            ));
            if (isMedium) {
                timeline.querySelectorAll('.slowcloud-timeline__content--right').forEach((content) => content.classList.toggle(
                    'slowcloud-timeline__content--constrained',
                    content.scrollWidth > content.clientWidth + 1
                ));
            }
        });

        scope.querySelectorAll('.slowcloud-timeline__item').forEach((item) => {
            const left = item.querySelector('.slowcloud-timeline__content--left');
            const right = item.querySelector('.slowcloud-timeline__content--right');
            if (!item.closest('.slowcloud-timeline--medium')) return;
            const itemBox = item.getBoundingClientRect();
            const leftTarget = left && left.firstElementChild;
            const rightTarget = right && right.firstElementChild;
            const leftBox = leftTarget && leftTarget.getBoundingClientRect();
            const rightBox = rightTarget && rightTarget.getBoundingClientRect();
            const target = !leftBox || !rightBox || leftBox.height <= rightBox.height ? leftBox || rightBox : rightBox;
            if (!target) return;
            item.style.setProperty('--slowcloud-timeline-dot-offset', `${Math.round(target.top - itemBox.top + target.height / 2)}px`);
        });
    }

    function bindMediumTimelineAlignment() {
        const refresh = () => alignTimelines(document);
        refresh();
        window.requestAnimationFrame(() => window.requestAnimationFrame(refresh));
        window.addEventListener('load', refresh);
        window.addEventListener('resize', refresh);

        if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(refresh);
            document.querySelectorAll('.slowcloud-timeline__content').forEach((content) => observer.observe(content));
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindMediumTimelineAlignment);
    } else {
        bindMediumTimelineAlignment();
    }
})();
