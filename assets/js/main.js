/**
 * Dream Space Architects (DSA) - Interactive Master Logic
 * Handles Navigation Slide-out, Theme Toggle, Sketch Transitions, Video Banner Controls
 */

document.addEventListener('DOMContentLoaded', () => {
  /* =========================================================================
     Logo Buffering Animation (Preloader & Smooth Page Transitions)
     ========================================================================= */
  let pageLoader = document.getElementById('pageLoader');
  if (!pageLoader) {
    pageLoader = document.createElement('div');
    pageLoader.className = 'loader_div';
    pageLoader.id = 'pageLoader';
    pageLoader.setAttribute('aria-label', 'Loading Dream Space Architects');
    pageLoader.innerHTML = '<div class="loader"></div>';
    document.body.prepend(pageLoader);
  }

  const hideLoader = () => {
    if (pageLoader) {
      pageLoader.classList.add('is-hidden');
    }
  };

  const showLoader = () => {
    if (pageLoader) {
      pageLoader.classList.remove('is-hidden');
    }
  };

  // Hide loader after initial load (min 800ms display matching dsarch.in)
  const startTime = Date.now();
  const minDisplayTime = 800;

  const handleInitialLoad = () => {
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, minDisplayTime - elapsed);
    setTimeout(hideLoader, remaining);
  };

  if (document.readyState === 'complete') {
    handleInitialLoad();
  } else {
    window.addEventListener('load', handleInitialLoad);
  }

  // Handle browser back/forward navigation cache
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      hideLoader();
    }
  });

  // Handle Page Changes (Fade in loader on internal navigation)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    // Skip special links
    if (
      link.target === '_blank' ||
      link.hasAttribute('download') ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:')
    ) {
      return;
    }

    try {
      const targetUrl = new URL(link.href, window.location.href);
      // Check if it's the same origin
      if (targetUrl.origin === window.location.origin) {
        // Same path with just a hash?
        if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search && targetUrl.hash) {
          return;
        }

        e.preventDefault();
        showLoader();

        setTimeout(() => {
          window.location.href = link.href;
        }, 320);
      }
    } catch (err) {
      // Allow default navigation if URL parsing fails
    }
  });

  // Elements
  const slideOverlay = document.getElementById('slideOverlay');
  const overlayCloseBtn = document.getElementById('overlayCloseBtn');
  
  // Triggers that open the slide menu:
  const pillHamburgerBtn = document.getElementById('pillHamburgerBtn');
  const skylineMenuBtn = document.getElementById('skylineMenuBtn');

  // Search Modal Elements
  const overlaySearchBtn = document.getElementById('overlaySearchBtn');
  const searchModal = document.getElementById('searchModal');
  const searchCloseBtn = document.getElementById('searchCloseBtn');
  const searchInput = document.getElementById('searchInput');

  // Menu Items & Dynamic Sketches
  const navItemRows = document.querySelectorAll('.nav-item-row');
  const sketchLayers = document.querySelectorAll('.sketch-image-layer');

  // Theme Switchers
  const lightModeBtn = document.getElementById('lightModeBtn');
  const darkModeBtn = document.getElementById('darkModeBtn');

  // Navbar scroll tracking
  const navbar = document.querySelector('.dsa-navbar');

  // Video Banner Controls
  const bannerVideo = document.getElementById('bannerVideo');
  const videoSoundBtn = document.getElementById('videoSoundBtn');
  const soundMutedIcon = document.getElementById('soundMutedIcon');
  const soundActiveIcon = document.getElementById('soundActiveIcon');

  /* -------------------------------------------------------------------------
     Video Banner Autoplay & Audio Controls
     ------------------------------------------------------------------------- */
  if (bannerVideo) {
    bannerVideo.play().catch(() => {
      // Browsers allow autoplay when muted
      bannerVideo.muted = true;
      bannerVideo.play().catch(e => console.log('Autoplay deferred:', e));
    });
  }

  if (videoSoundBtn && bannerVideo) {
    videoSoundBtn.addEventListener('click', () => {
      bannerVideo.muted = !bannerVideo.muted;
      if (bannerVideo.muted) {
        if (soundMutedIcon) soundMutedIcon.style.display = 'block';
        if (soundActiveIcon) soundActiveIcon.style.display = 'none';
        videoSoundBtn.setAttribute('title', 'Unmute Sound');
      } else {
        if (soundMutedIcon) soundMutedIcon.style.display = 'none';
        if (soundActiveIcon) soundActiveIcon.style.display = 'block';
        videoSoundBtn.setAttribute('title', 'Mute Sound');
      }
    });
  }

  /* -------------------------------------------------------------------------
     Slide-Out Overlay Open / Close Mechanics
     ------------------------------------------------------------------------- */
  window.openSlideMenu = function() {
    if (slideOverlay) {
      slideOverlay.classList.add('is-active');
      document.body.classList.add('menu-open');
      const firstRow = document.querySelector('.nav-item-row');
      if (firstRow && !document.querySelector('.nav-item-row.is-hovered')) {
        firstRow.classList.add('is-hovered');
        activateSketch(firstRow.getAttribute('data-sketch'));
      }
    }
  };

  window.closeSlideMenu = function() {
    if (slideOverlay) {
      slideOverlay.classList.remove('is-active');
      document.body.classList.remove('menu-open');
    }
  };

  if (pillHamburgerBtn) {
    pillHamburgerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openSlideMenu();
    });
  }

  if (skylineMenuBtn) {
    skylineMenuBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openSlideMenu();
    });
  }

  if (overlayCloseBtn) {
    overlayCloseBtn.addEventListener('click', closeSlideMenu);
  }

  // Close on Escape Key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (searchModal && searchModal.classList.contains('active')) {
        closeSearch();
      } else if (slideOverlay && slideOverlay.classList.contains('is-active')) {
        closeSlideMenu();
      }
    }
  });

  /* -------------------------------------------------------------------------
     Dynamic Architectural Sketch Switcher on Menu Hover
     ------------------------------------------------------------------------- */
  function activateSketch(sketchId) {
    sketchLayers.forEach(layer => {
      if (layer.id === `sketch-${sketchId}`) {
        layer.classList.add('active');
      } else {
        layer.classList.remove('active');
      }
    });
  }

  navItemRows.forEach(row => {
    row.addEventListener('mouseenter', () => {
      navItemRows.forEach(r => r.classList.remove('is-hovered'));
      row.classList.add('is-hovered');

      const sketchId = row.getAttribute('data-sketch');
      activateSketch(sketchId);
    });

    const mainLink = row.querySelector('.nav-link-main');
    if (mainLink) {
      mainLink.addEventListener('click', (e) => {
        const href = mainLink.getAttribute('href');
        if (href && href.startsWith('#')) {
          e.preventDefault();
          closeSlideMenu();
          const target = document.querySelector(href);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        }
      });
    }
  });

  /* -------------------------------------------------------------------------
     Theme Switcher: Light / Dark Mode
     ------------------------------------------------------------------------- */
  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (darkModeBtn) darkModeBtn.classList.add('active');
      if (lightModeBtn) lightModeBtn.classList.remove('active');
      localStorage.setItem('dsa-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (lightModeBtn) lightModeBtn.classList.add('active');
      if (darkModeBtn) darkModeBtn.classList.remove('active');
      localStorage.setItem('dsa-theme', 'light');
    }
  }

  if (lightModeBtn && darkModeBtn) {
    lightModeBtn.addEventListener('click', () => applyTheme('light'));
    darkModeBtn.addEventListener('click', () => applyTheme('dark'));
  }

  const savedTheme = localStorage.getItem('dsa-theme');
  if (savedTheme) {
    applyTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  } else {
    applyTheme('light');
  }

  /* -------------------------------------------------------------------------
     Search Dialog Modal Mechanics
     ------------------------------------------------------------------------- */
  function openSearch() {
    if (searchModal) {
      searchModal.classList.add('active');
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 100);
      }
    }
  }

  function closeSearch() {
    if (searchModal) {
      searchModal.classList.remove('active');
    }
  }

  if (overlaySearchBtn) {
    overlaySearchBtn.addEventListener('click', openSearch);
  }

  if (searchCloseBtn) {
    searchCloseBtn.addEventListener('click', closeSearch);
  }

  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) {
        closeSearch();
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
          alert(`Searching Dream Space Architects archives for: "${query}"`);
          closeSearch();
        }
      }
    });
  }

  const suggPills = document.querySelectorAll('.sugg-pill');
  suggPills.forEach(pill => {
    pill.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = pill.textContent;
        searchInput.focus();
      }
    });
  });

  /* -------------------------------------------------------------------------
     Navbar Scroll Behavior
     ------------------------------------------------------------------------- */
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      if (navbar) navbar.classList.add('scrolled');
    } else {
      if (navbar) navbar.classList.remove('scrolled');
    }
  });

  /* -------------------------------------------------------------------------
     Architectural Scrollytelling Choreography (Fast & Butter Smooth)
     Phase 0: First scroll into section -> Section is blank
     Phase 1: Scroll more -> Image pops up smoothly centered
     Phase 2: Scroll more -> Image moves left, Text slides in beside image
     Zero lag, high-performance rAF-throttled execution
     ------------------------------------------------------------------------- */
  /* -------------------------------------------------------------------------
     Showcase Section (Foundation & Philosophy): Single / Double Scroll Pop-Up
     - Single scroll: Centered image pop-up with scale
     - Double scroll (or quick pause 750ms): Image glides left, text pops up
     - Fast, snappy, butter-smooth, and responsive
     ------------------------------------------------------------------------- */
  const showcaseSection = document.getElementById('about');
  const showcaseTrack = document.getElementById('showcaseTrack') || showcaseSection;
  const showcaseStage = document.getElementById('showcaseStage');

  if (showcaseSection && showcaseStage) {
    let autoAdvanceTimer = null;
    let isPhase2Active = false;

    function setPhase(phase) {
      if (phase === 0) {
        showcaseStage.classList.remove('phase-1', 'phase-2', 'is-in-view');
        showcaseStage.classList.add('phase-0');
        isPhase2Active = false;
        if (autoAdvanceTimer) {
          clearTimeout(autoAdvanceTimer);
          autoAdvanceTimer = null;
        }
      } else if (phase === 1) {
        if (!isPhase2Active) {
          showcaseStage.classList.remove('phase-0', 'phase-2', 'is-in-view');
          showcaseStage.classList.add('phase-1');
          if (!autoAdvanceTimer) {
            autoAdvanceTimer = setTimeout(() => {
              setPhase(2);
            }, 750);
          }
        }
      } else if (phase === 2) {
        if (autoAdvanceTimer) {
          clearTimeout(autoAdvanceTimer);
          autoAdvanceTimer = null;
        }
        isPhase2Active = true;
        showcaseStage.classList.remove('phase-0', 'phase-1');
        showcaseStage.classList.add('phase-2', 'is-in-view');
      }
    }

    function updateShowcaseScrollytelling() {
      if (window.innerWidth <= 1024) {
        setPhase(2);
        return;
      }

      const rect = showcaseTrack.getBoundingClientRect();
      const windowH = window.innerHeight;
      const scrollDist = rect.height - windowH;

      if (rect.top > windowH * 0.75) {
        // Above section (viewing hero video)
        setPhase(0);
      } else if (rect.top > 0) {
        // Entering section / Single Scroll -> Phase 1 (Centered pop-up)
        setPhase(1);
      } else {
        // Sticky stage is pinned (rect.top <= 0)
        const progress = Math.min(Math.max(-rect.top / (scrollDist || 1), 0), 1);
        if (progress < 0.22 && !isPhase2Active) {
          setPhase(1);
        } else {
          // Double scroll or further -> Phase 2 (Glide left & text pop-up)
          setPhase(2);
        }
      }
    }

    window.addEventListener('scroll', updateShowcaseScrollytelling, { passive: true });
    window.addEventListener('resize', updateShowcaseScrollytelling, { passive: true });

    // Initial check on load
    updateShowcaseScrollytelling();
  }

  /* -------------------------------------------------------------------------
     Rolling / Counting Numbers Animation for Orange Stats Breaker Band
     ------------------------------------------------------------------------- */
  const statCols = document.querySelectorAll('.stat-col, .stat-card');
  let statsAnimated = false;

  function runRollingCounters() {
    statCols.forEach(card => {
      const counterEl = card.querySelector('.counter-val');
      const targetVal = parseInt(card.getAttribute('data-target'), 10);
      if (!counterEl || isNaN(targetVal)) return;

      const duration = 2000; // ms
      const startTime = performance.now();

      function step(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const currentCount = Math.floor(easeOut * targetVal);

        counterEl.textContent = currentCount;

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          counterEl.textContent = targetVal;
        }
      }

      requestAnimationFrame(step);
    });
  }

  const legacyStatsSection = document.getElementById('legacy-stats');
  if (legacyStatsSection) {
    const statsObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !statsAnimated) {
          statsAnimated = true;
          runRollingCounters();
        }
      });
    }, { threshold: 0.2 });

    statsObserver.observe(legacyStatsSection);
  }

  /* -------------------------------------------------------------------------
     Disciplines Hover-Reveal Accordion Logic
     User hover reveals description text for Architecture Designing, Liaisoning, etc.
     ------------------------------------------------------------------------- */
  const disciplineCards = document.querySelectorAll('.discipline-card');
  disciplineCards.forEach(card => {
    card.addEventListener('mouseenter', () => {
      if (window.innerWidth > 768) {
        disciplineCards.forEach(c => c.classList.remove('is-active'));
        card.classList.add('is-active');
      }
    });
    card.addEventListener('click', () => {
      const wasActive = card.classList.contains('is-active');
      disciplineCards.forEach(c => c.classList.remove('is-active'));
      if (window.innerWidth <= 768) {
        if (!wasActive) card.classList.add('is-active');
      } else {
        card.classList.add('is-active');
      }
    });
  });

  /* -------------------------------------------------------------------------
     Projects Horizontal Scroll Motion & Interactive Navigation
     ------------------------------------------------------------------------- */
  const projectsSection = document.getElementById('projects');
  const projectsTrack = document.getElementById('projectsTrack');
  const projPrevBtn = document.getElementById('projPrevBtn');
  const projNextBtn = document.getElementById('projNextBtn');
  let manualOffset = 0;
  let currentScrollShift = 0;

  function getProjectsMaxScroll() {
    if (!projectsTrack) return 0;
    const trackWidth = projectsTrack.scrollWidth;
    const viewWidth = window.innerWidth;
    return Math.max(0, trackWidth - viewWidth + 140);
  }

  function updateProjectsTrackMotion() {
    if (!projectsSection || !projectsTrack) return;
    if (window.innerWidth <= 768) {
      projectsTrack.style.transform = 'none';
      return;
    }

    const rect = projectsSection.getBoundingClientRect();
    const windowHeight = window.innerHeight;

    // Trigger when section is in or near viewport
    if (rect.top < windowHeight + 150 && rect.bottom > -150) {
      const totalScrollable = rect.height + windowHeight;
      const progress = Math.min(Math.max((windowHeight - rect.top) / totalScrollable, 0), 1);

      const maxScroll = getProjectsMaxScroll();
      const maxParallax = Math.min(maxScroll, 320);

      // Gentle architectural scroll drift while keeping Card 1 reachable via Prev/Next & drag
      currentScrollShift = -progress * maxParallax;
      manualOffset = Math.max(-maxScroll - currentScrollShift, Math.min(-currentScrollShift, manualOffset));
      const totalX = Math.max(-maxScroll, Math.min(0, currentScrollShift + manualOffset));

      projectsTrack.style.transform = `translate3d(${totalX}px, 0, 0)`;
    }
  }

  const projectsViewport = document.getElementById('projectsViewport');

  if (projPrevBtn && projectsTrack) {
    projPrevBtn.addEventListener('click', () => {
      if (window.innerWidth <= 768 && projectsViewport) {
        projectsViewport.scrollBy({ left: -340, behavior: 'smooth' });
        return;
      }
      manualOffset = Math.min(manualOffset + 420, -currentScrollShift);
      updateProjectsTrackMotion();
    });
  }

  if (projNextBtn && projectsTrack) {
    projNextBtn.addEventListener('click', () => {
      if (window.innerWidth <= 768 && projectsViewport) {
        projectsViewport.scrollBy({ left: 340, behavior: 'smooth' });
        return;
      }
      const maxScroll = getProjectsMaxScroll();
      manualOffset = Math.max(manualOffset - 420, -maxScroll - currentScrollShift);
      updateProjectsTrackMotion();
    });
  }

  // Drag-to-scroll interaction for desktop/touch (suppresses accidental link click after drag)
  let isDown = false;
  let hasDraggedTrack = false;
  let startX = 0;
  let startManual = 0;

  if (projectsTrack) {
    projectsTrack.addEventListener('mousedown', (e) => {
      isDown = true;
      hasDraggedTrack = false;
      startX = e.pageX;
      startManual = manualOffset;
      projectsTrack.style.cursor = 'grabbing';
    });

    window.addEventListener('mouseup', () => {
      if (isDown) {
        isDown = false;
        projectsTrack.style.cursor = 'default';
        setTimeout(() => {
          hasDraggedTrack = false;
        }, 50);
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const diffX = e.pageX - startX;
      if (Math.abs(diffX) > 8) {
        hasDraggedTrack = true;
      }
      manualOffset = startManual + diffX;
      updateProjectsTrackMotion();
    });

    projectsTrack.addEventListener('click', (e) => {
      if (hasDraggedTrack) {
        e.preventDefault();
        e.stopPropagation();
        hasDraggedTrack = false;
      }
    }, true);
  }

  window.addEventListener('scroll', updateProjectsTrackMotion, { passive: true });
  window.addEventListener('resize', updateProjectsTrackMotion, { passive: true });
  updateProjectsTrackMotion();

  /* -------------------------------------------------------------------------
     Our Client Says Review Carousel (Image + Quote Crossfade Slider)
     ------------------------------------------------------------------------- */
  const imgSlides = document.querySelectorAll('.client-image-slide');
  const reviewSlides = document.querySelectorAll('.client-review-slide');
  const currentNumEl = document.getElementById('reviewCurrentNum');
  const clientPrevBtn = document.getElementById('clientPrevBtn');
  const clientNextBtn = document.getElementById('clientNextBtn');
  const clientReviewCarousel = document.getElementById('clientReviewCarousel');
  let currentReviewIndex = 0;
  const totalReviews = reviewSlides.length;

  function updateClientCarouselHeight() {
    if (!clientReviewCarousel || !reviewSlides.length) return;
    if (window.innerWidth <= 768) {
      clientReviewCarousel.style.minHeight = '';
      return;
    }
    let maxH = 0;
    reviewSlides.forEach(slide => {
      const quote = slide.querySelector('.client-quote-text');
      const author = slide.querySelector('.client-author-info');
      const computedH = (quote ? quote.offsetHeight : 0) + (author ? author.offsetHeight : 0) + 40;
      const slideH = Math.max(slide.offsetHeight, slide.scrollHeight, computedH);
      if (slideH > maxH) maxH = slideH;
    });
    // Ensure at least 460px and a generous safety buffer so arrow buttons never touch the author text
    const finalMin = Math.max(maxH + 30, 480);
    clientReviewCarousel.style.minHeight = finalMin + 'px';
  }

  updateClientCarouselHeight();
  window.addEventListener('resize', updateClientCarouselHeight, { passive: true });
  window.addEventListener('load', updateClientCarouselHeight);

  function setReview(index) {
    if (!totalReviews) return;
    currentReviewIndex = (index + totalReviews) % totalReviews;

    imgSlides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === currentReviewIndex);
    });

    reviewSlides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === currentReviewIndex);
    });

    if (currentNumEl) {
      currentNumEl.textContent = String(currentReviewIndex + 1).padStart(2, '0');
    }
  }

  if (clientPrevBtn) {
    clientPrevBtn.addEventListener('click', () => {
      setReview(currentReviewIndex - 1);
    });
  }

  if (clientNextBtn) {
    clientNextBtn.addEventListener('click', () => {
      setReview(currentReviewIndex + 1);
    });
  }

  // Keyboard navigation when testimonials section is in view
  const clientSaysSection = document.getElementById('client-says');
  window.addEventListener('keydown', (e) => {
    if (!clientSaysSection) return;
    const rect = clientSaysSection.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      if (e.key === 'ArrowRight') setReview(currentReviewIndex + 1);
      if (e.key === 'ArrowLeft') setReview(currentReviewIndex - 1);
    }
  });

  /* -------------------------------------------------------------------------
     FAQ Accordion Interactivity: Opens on hover (mouseenter) and click
     ------------------------------------------------------------------------- */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-question-btn');
    if (!btn) return;

    function activateFaq() {
      if (item.classList.contains('is-open')) return;
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherBtn = other.querySelector('.faq-question-btn');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      item.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
    }

    item.addEventListener('mouseenter', () => {
      if (window.innerWidth > 1024) {
        activateFaq();
      }
    });

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = item.classList.contains('is-open');
      if (isOpen) {
        item.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      } else {
        faqItems.forEach((other) => {
          other.classList.remove('is-open');
          const otherBtn = other.querySelector('.faq-question-btn');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        });
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* -------------------------------------------------------------------------
     Consultation CTA Form Interaction (Mandatory: Name, Mobile No. 10-digits, Email ID)
     ------------------------------------------------------------------------- */
  const ctaConnectedForm = document.getElementById('ctaConnectedForm');
  const ctaFormFeedback = document.getElementById('ctaFormFeedback');
  const ctaNameInput = document.getElementById('ctaNameInput');
  const ctaMobileInput = document.getElementById('ctaMobileInput');
  const ctaEmailInput = document.getElementById('ctaEmailInput');

  const ctaInputs = [ctaNameInput, ctaMobileInput, ctaEmailInput];

  // Restrict Mobile input strictly to 10 numerical digits
  if (ctaMobileInput) {
    ctaMobileInput.addEventListener('input', () => {
      ctaMobileInput.value = ctaMobileInput.value.replace(/\D/g, '').slice(0, 10);
      if (ctaMobileInput.value.length === 10) {
        ctaMobileInput.classList.remove('input-error');
      }
    });
  }

  ctaInputs.forEach((input) => {
    if (input) {
      input.addEventListener('input', () => {
        if (input.value.trim().length > 0) {
          input.classList.remove('input-error');
        }
      });
    }
  });

  // Backend Direct TLS SMTP Dispatcher:
  // - Vercel (*.vercel.app) -> /api/send-enquiry (Node.js Serverless Function)
  // - AWS (dsarch.in) & Localhost (localhost:8080) -> send-enquiry.php (Apache PHP / server.js)
  window.sendDsaLead = async function(payload) {
    const isVercel = typeof window !== 'undefined' && /\.vercel\.app$/i.test(window.location.hostname || '');
    const endpoint = isVercel ? '/api/send-enquiry' : 'send-enquiry.php';
    const res = await fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      const err = new Error(data.message || 'SMTP delivery failed');
      err.code = data.code || '';
      throw err;
    }
    return data;
  };

  if (ctaConnectedForm) {
    ctaConnectedForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = ctaNameInput?.value.trim() || '';
      const mobile = ctaMobileInput?.value.trim() || '';
      const email = ctaEmailInput?.value.trim() || '';
      const ctaSubmitBtn = document.getElementById('ctaSubmitBtn');

      let hasError = false;
      let errorMsg = '';

      if (!name) {
        ctaNameInput?.classList.add('input-error');
        hasError = true;
      }

      if (!mobile || mobile.length !== 10) {
        ctaMobileInput?.classList.add('input-error');
        hasError = true;
        if (!mobile) {
          errorMsg = 'Please enter your 10-digit Mobile No.';
        } else {
          errorMsg = 'Mobile No. must be exactly 10 digits.';
        }
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailPattern.test(email)) {
        ctaEmailInput?.classList.add('input-error');
        hasError = true;
        if (!errorMsg) {
          errorMsg = !email ? 'Please enter your Email ID.' : 'Please enter a valid Email ID.';
        }
      }

      if (hasError) {
        if (ctaFormFeedback) {
          ctaFormFeedback.textContent = errorMsg || 'Please fill in all mandatory fields: Name, Mobile No. (10 digits), and Email ID.';
          ctaFormFeedback.style.color = '#dc2626';
          ctaFormFeedback.style.fontWeight = '600';
        }
        return;
      }

      ctaInputs.forEach((input) => input?.classList.remove('input-error'));

      const payload = {
        subject: `Free Consultation Request — ${name}`,
        senderName: `${name} (DSA Consultation)`,
        replyTo: email,
        fields: [
          { label: 'Form', value: 'Home Page — Get Free Consultation' },
          { label: 'Name', value: name },
          { label: 'Mobile No.', value: mobile },
          { label: 'Email ID', value: email }
        ]
      };

      if (ctaSubmitBtn) {
        ctaSubmitBtn.disabled = true;
        ctaSubmitBtn.innerHTML = '<span>Sending...</span>';
      }

      try {
        await window.sendDsaLead(payload);
        if (ctaFormFeedback) {
          ctaFormFeedback.textContent = `Thank you, ${name}! Your consultation request has been sent to info@dsarch.in.`;
          ctaFormFeedback.style.color = '#16a34a';
          ctaFormFeedback.style.fontWeight = '600';
        }
        if (ctaSubmitBtn) {
          ctaSubmitBtn.innerHTML = '<span>Request Sent ✓</span>';
          setTimeout(() => {
            ctaSubmitBtn.disabled = false;
            ctaSubmitBtn.innerHTML = '<span>Get Free Consultation</span>';
          }, 3000);
        }
        ctaConnectedForm.reset();
        setTimeout(() => {
          if (ctaFormFeedback) ctaFormFeedback.textContent = '';
        }, 7000);
      } catch (err) {
        if (ctaSubmitBtn) {
          ctaSubmitBtn.disabled = false;
          ctaSubmitBtn.innerHTML = '<span>Get Free Consultation</span>';
        }
        if (ctaFormFeedback) {
          ctaFormFeedback.textContent = err.code === 'SMTP_NOT_CONFIGURED'
            ? 'Open smtp-config.php and enter smtp_user & smtp_pass to send leads to info@dsarch.in.'
            : (err.message || 'Unable to send right now. Please email info@dsarch.in.');
          ctaFormFeedback.style.color = err.code === 'SMTP_NOT_CONFIGURED' ? '#d97706' : '#dc2626';
          ctaFormFeedback.style.fontWeight = '600';
        }
      }
    });
  }

  /* -------------------------------------------------------------------------
     Interactive Process Section (11-Frame Architectural Evolution)
     Scroll-Scrubbing, Scrubber Slider, Play/Pause, and Phase Synchronization
     ------------------------------------------------------------------------- */
  const processCanvas = document.getElementById('processCanvas');
  const processScrollTrack = document.getElementById('processScrollTrack');

  if (processCanvas && processScrollTrack) {
    const ctx = processCanvas.getContext('2d');
    const canvasSpinner = document.getElementById('canvasSpinner');
    const liveFrameNum = document.getElementById('liveFrameNum');
    const processScrubberInput = document.getElementById('processScrubberInput');
    const scrubberFill = document.getElementById('scrubberFill');
    const phaseBadgeNum = document.getElementById('phaseBadgeNum');
    const phaseTechTags = document.getElementById('phaseTechTags');
    const phaseDisplayTitle = document.getElementById('phaseDisplayTitle');
    const phaseDisplaySubtitle = document.getElementById('phaseDisplaySubtitle');
    const phaseDisplayDesc = document.getElementById('phaseDisplayDesc');
    const btnPrevFrame = document.getElementById('btnPrevFrame');
    const btnNextFrame = document.getElementById('btnNextFrame');
    const btnPlaySequence = document.getElementById('btnPlaySequence');
    const milestonePills = document.querySelectorAll('.milestone-pill');

    const PROCESS_IMAGE_NAMES = ['A.jpg', 'B.jpg', 'C.jpg', 'D.jpg', 'E.jpg', 'F.jpg', 'G.jpg', 'H.jpg', 'I.jpg', 'J.jpg', 'K.jpg', 'L.jpg', 'M.jpg'];
    const TOTAL_FRAMES = PROCESS_IMAGE_NAMES.length;
    let currentFrame = 1;
    let isPlaying = false;
    let playTimer = null;
    const images = [];
    let loadedCount = 0;

    // Phase Data
    const phaseData = {
      1: {
        num: '01',
        title: 'Understand',
        subtitle: 'Client objectives & site context',
        desc: 'Translating client aspirations, spatial feasibility, and natural topography into an exploratory hand-drawn pencil massing study.',
        tags: ['Site Context', 'Concept Massing']
      },
      2: {
        num: '02',
        title: 'Concept & Plan',
        subtitle: 'Spatial layouts & design development',
        desc: 'Developing rigorous CAD line drawings, spatial zoning, cross-sections, and structural elevations with exact millimeter discipline.',
        tags: ['CAD Detailing', 'Scale 1:100']
      },
      3: {
        num: '03',
        title: 'Coordinate',
        subtitle: 'Sanctioning & MEP integration',
        desc: 'Translating plans into hyper-detailed 3D BIM massing, coordinating structural loads, HVAC routing, plumbing, and material finishes.',
        tags: ['3D BIM Model', 'MEP Clearance']
      },
      4: {
        num: '04',
        title: 'Execute',
        subtitle: 'Site supervision & project delivery',
        desc: 'On-site precision execution culminating in a masterfully built modern villa with bespoke cantilevered terraces and warm night lighting.',
        tags: ['Turnkey Reality', 'Built Form']
      }
    };

    function getPhaseForFrame(frame) {
      if (frame <= 3) return 1;
      if (frame <= 6) return 2;
      if (frame <= 9) return 3;
      return 4;
    }

    // Render a specific frame to the canvas
    function renderFrame(frameIndex) {
      const img = images[frameIndex - 1];
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.clearRect(0, 0, processCanvas.width, processCanvas.height);
        ctx.drawImage(img, 0, 0, processCanvas.width, processCanvas.height);
      }
    }

    // Update all UI elements (Card, tags, scrubber, milestone active pill)
    function updateUI(frame) {
      if (liveFrameNum) {
        liveFrameNum.textContent = String(frame).padStart(2, '0');
      }
      if (processScrubberInput && Number(processScrubberInput.value) !== frame) {
        processScrubberInput.value = frame;
      }
      if (scrubberFill) {
        const pct = ((frame - 1) / (TOTAL_FRAMES - 1)) * 100;
        scrubberFill.style.width = `${Math.max(6, pct)}%`;
      }

      const activePhase = getPhaseForFrame(frame);
      const data = phaseData[activePhase];

      if (phaseBadgeNum) phaseBadgeNum.textContent = data.num;
      if (phaseDisplayTitle) phaseDisplayTitle.textContent = data.title;
      if (phaseDisplaySubtitle) phaseDisplaySubtitle.textContent = data.subtitle;
      if (phaseDisplayDesc) phaseDisplayDesc.textContent = data.desc;

      if (phaseTechTags) {
        phaseTechTags.innerHTML = data.tags.map(t => `<span class="tech-tag">${t}</span>`).join('');
      }

      // Update milestone pill states
      milestonePills.forEach(pill => {
        const pNum = parseInt(pill.getAttribute('data-phase'), 10);
        if (pNum === activePhase) {
          pill.classList.add('is-active');
        } else {
          pill.classList.remove('is-active');
        }
      });
    }

    // Set frame and optionally synchronize scroll
    function setFrame(frame, syncScroll = false) {
      const clamped = Math.max(1, Math.min(TOTAL_FRAMES, frame));
      if (clamped === currentFrame && images[clamped - 1]?.complete) return;
      currentFrame = clamped;
      renderFrame(currentFrame);
      updateUI(currentFrame);

      if (syncScroll && window.innerWidth > 768) {
        const trackRect = processScrollTrack.getBoundingClientRect();
        const absoluteTop = trackRect.top + window.pageYOffset;
        const trackScrollableDist = processScrollTrack.offsetHeight - window.innerHeight;
        if (trackScrollableDist > 0) {
          const targetY = absoluteTop + ((currentFrame - 1) / (TOTAL_FRAMES - 1)) * trackScrollableDist;
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
      }
    }

    // Preload all 13 images (A.jpg to M.jpg)
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      const fileName = PROCESS_IMAGE_NAMES[i - 1] || `${i}.jpg`;
      img.src = `assets/images/process/${fileName}`;
      img.onload = () => {
        loadedCount++;
        if (i === 1) {
          renderFrame(1);
          updateUI(1);
          if (canvasSpinner) canvasSpinner.classList.add('is-hidden');
        }
        if (loadedCount === TOTAL_FRAMES) {
          if (canvasSpinner) canvasSpinner.classList.add('is-hidden');
        }
      };
      img.onerror = () => {
        console.warn(`Could not load process image: assets/images/process/${fileName}`);
        img.src = `${fileName}`;
      };
      images.push(img);
    }

    // Scroll Scrubbing
    let isTicking = false;
    window.addEventListener('scroll', () => {
      if (isPlaying) return;
      if (!isTicking) {
        window.requestAnimationFrame(() => {
          const rect = processScrollTrack.getBoundingClientRect();
          const trackHeight = processScrollTrack.offsetHeight - window.innerHeight;
          if (trackHeight > 0) {
            const scrolled = -rect.top;
            if (scrolled >= 0 && scrolled <= trackHeight) {
              const progress = Math.max(0, Math.min(1, scrolled / trackHeight));
              const targetFrame = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(progress * (TOTAL_FRAMES - 1)) + 1));
              if (targetFrame !== currentFrame) {
                setFrame(targetFrame, false);
              }
            } else if (scrolled < 0 && currentFrame !== 1) {
              setFrame(1, false);
            } else if (scrolled > trackHeight && currentFrame !== TOTAL_FRAMES) {
              setFrame(TOTAL_FRAMES, false);
            }
          }
          isTicking = false;
        });
        isTicking = true;
      }
    }, { passive: true });

    // Slider scrubbing
    if (processScrubberInput) {
      processScrubberInput.addEventListener('input', (e) => {
        pauseSequence();
        const val = parseInt(e.target.value, 10);
        setFrame(val, false);
      });
    }

    // Milestone buttons click
    milestonePills.forEach(pill => {
      pill.addEventListener('click', () => {
        pauseSequence();
        const startFrame = parseInt(pill.getAttribute('data-start-frame'), 10);
        setFrame(startFrame, false);
      });
    });

    // Step buttons
    if (btnPrevFrame) {
      btnPrevFrame.addEventListener('click', () => {
        pauseSequence();
        setFrame(currentFrame - 1, false);
      });
    }
    if (btnNextFrame) {
      btnNextFrame.addEventListener('click', () => {
        pauseSequence();
        setFrame(currentFrame + 1, false);
      });
    }

    // Auto Play / Pause
    function playSequence() {
      isPlaying = true;
      if (btnPlaySequence) {
        const playIcon = btnPlaySequence.querySelector('.play-icon');
        const pauseIcon = btnPlaySequence.querySelector('.pause-icon');
        const btnText = btnPlaySequence.querySelector('.btn-text');
        if (playIcon) playIcon.style.display = 'none';
        if (pauseIcon) pauseIcon.style.display = 'block';
        if (btnText) btnText.textContent = 'Pause';
      }
      playTimer = setInterval(() => {
        let next = currentFrame + 1;
        if (next > TOTAL_FRAMES) next = 1;
        setFrame(next, false);
      }, 650);
    }

    function pauseSequence() {
      isPlaying = false;
      if (playTimer) {
        clearInterval(playTimer);
        playTimer = null;
      }
      if (btnPlaySequence) {
        const playIcon = btnPlaySequence.querySelector('.play-icon');
        const pauseIcon = btnPlaySequence.querySelector('.pause-icon');
        const btnText = btnPlaySequence.querySelector('.btn-text');
        if (playIcon) playIcon.style.display = 'block';
        if (pauseIcon) pauseIcon.style.display = 'none';
        if (btnText) btnText.textContent = 'Play';
      }
    }

    if (btnPlaySequence) {
      btnPlaySequence.addEventListener('click', () => {
        if (isPlaying) {
          pauseSequence();
        } else {
          playSequence();
        }
      });
    }
  }

  /* -------------------------------------------------------------------------
     Footer Interactive Features (Back to Top & Email Copy)
     ------------------------------------------------------------------------- */
  const backToTopBtn = document.getElementById('backToTopBtn');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyEmailTooltip = document.getElementById('copyEmailTooltip');
  if (copyEmailBtn && copyEmailTooltip) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = 'studios@dreamspacearchitects.com';
      try {
        await navigator.clipboard.writeText(email);
        copyEmailTooltip.classList.add('show-tooltip');
        setTimeout(() => {
          copyEmailTooltip.classList.remove('show-tooltip');
        }, 2200);
      } catch (err) {
        // Fallback for older browsers or if permission denied
        const tempInput = document.createElement('input');
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
        copyEmailTooltip.classList.add('show-tooltip');
        setTimeout(() => {
          copyEmailTooltip.classList.remove('show-tooltip');
        }, 2200);
      }
    });
  }

  /* -------------------------------------------------------------------------
     Projects Portfolio Page: Category Filter + Orange Band (Upcoming / Ongoing / Completed)
     ------------------------------------------------------------------------- */
  const tabButtons = document.querySelectorAll('.tab-btn');
  const statusButtons = document.querySelectorAll('.orange-status-btn');
  const paginationControls = document.getElementById('paginationControls');
  const projectsGrid = document.getElementById('projectsGrid');
  const projectsPaginationContainer = document.getElementById('projectsPaginationContainer');
  const projectStatusBand = document.getElementById('projectStatusBand');

  if (tabButtons.length > 0 && projectsGrid && window.DSA_PROJECTS_DATA) {
    const data = window.DSA_PROJECTS_DATA;
    let currentCategory = 'residential'; // Default: Residential (ALL removed)
    let currentStatus = 'ongoing'; // Default: shows rendered & sanctioned cards immediately
    let currentPage = 1;

    const countUpcomingEl = document.getElementById('countUpcoming');
    const countOngoingEl = document.getElementById('countOngoing');
    const countCompletedEl = document.getElementById('countCompleted');
    const contextHeadingEl = document.getElementById('projectsContextHeading');
    const contextMetaEl = document.getElementById('projectsContextMeta');

    // Quick-View Modal elements for Completed projects
    const previewModal = document.getElementById('projectPreviewModal');
    const previewBackdrop = document.getElementById('projectPreviewBackdrop');
    const previewClose = document.getElementById('projectPreviewClose');
    const previewImg = document.getElementById('previewModalImg');
    const previewCat = document.getElementById('previewModalCat');
    const previewTitle = document.getElementById('previewModalTitle');
    const previewLoc = document.getElementById('previewModalLoc');
    const previewDesc = document.getElementById('previewModalDesc');
    const previewYear = document.getElementById('previewModalYear');
    const previewArea = document.getElementById('previewModalArea');
    const previewBuilder = document.getElementById('previewModalBuilder');

    const CATEGORY_LABELS = {
      residential: 'Residential',
      commercial: 'Commercial',
      bungalow: 'Bungalow',
      interior: 'Interior',
      industrial: 'Industrial Shades & Warehouse Infrastructure'
    };

    const STATUS_HEADINGS = {
      upcoming: 'Upcoming',
      ongoing: 'Ongoing',
      completed: 'Completed'
    };

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function filterByCategory(list, cat) {
      if (cat === 'all') return list;
      const target = cat.toLowerCase();
      return list.filter(item => {
        const cats = Array.isArray(item.category)
          ? item.category.map(c => c.toLowerCase())
          : String(item.category || '').toLowerCase().split(/[\s,]+/);
        return cats.includes(target);
      });
    }

    function updateStatusCounts() {
      const upCount = filterByCategory(data.upcoming || [], currentCategory).length;
      const onCount = filterByCategory(data.ongoing || [], currentCategory).length;
      const coCount = filterByCategory(data.completed || [], currentCategory).length;

      if (countUpcomingEl) countUpcomingEl.textContent = upCount;
      if (countOngoingEl) countOngoingEl.textContent = onCount;
      if (countCompletedEl) countCompletedEl.textContent = coCount;
    }

    function openProjectPreview(project) {
      if (!previewModal || !project) return;
      if (previewImg) {
        previewImg.src = project.image ? `${project.image}?v=2.5` : '';
        previewImg.alt = `${project.name} — Dream Space Architects`;
      }
      if (previewCat) previewCat.textContent = (project.categoryLabel || project.category || 'Architecture').toUpperCase();
      if (previewTitle) previewTitle.textContent = project.name || '';
      if (previewLoc) previewLoc.textContent = project.location || 'Pune';
      if (previewDesc) previewDesc.textContent = project.description || '';
      if (previewArea) previewArea.textContent = project.area || 'Custom Scale';
      if (previewBuilder) previewBuilder.textContent = project.builder || 'Dream Space Architects';

      previewModal.classList.add('is-open');
      previewModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeProjectPreview() {
      if (!previewModal) return;
      previewModal.classList.remove('is-open');
      previewModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    if (previewClose) previewClose.addEventListener('click', closeProjectPreview);
    if (previewBackdrop) previewBackdrop.addEventListener('click', closeProjectPreview);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && previewModal && previewModal.classList.contains('is-open')) {
        closeProjectPreview();
      }
    });

    function buildUpcomingCard(item) {
      return `
        <article class="upcoming-project-card" data-project-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}">
          <div>
            <div class="upcoming-card-top">
              <span class="upcoming-status-badge">Upcoming</span>
            </div>
            <div class="upcoming-accent-line" aria-hidden="true"></div>
            <h3 class="upcoming-project-name">${escapeHtml(item.name)}</h3>
          </div>
          <div class="upcoming-project-location">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHtml(item.location)}</span>
          </div>
        </article>
      `;
    }

    function buildOngoingCard(item) {
      const mediaHtml = item.mediaType === 'video'
        ? `<video src="${escapeHtml(item.mediaSrc)}" autoplay loop muted playsinline class="card-ambient-video" preload="metadata"></video>
           <div class="card-video-gradient" aria-hidden="true"></div>`
        : `<img src="${escapeHtml(item.mediaSrc)}" alt="${escapeHtml(item.name)} — Dream Space Architects" class="card-media-img" loading="lazy">
           <div class="card-media-gradient" aria-hidden="true"></div>`;

      return `
        <article class="project-grid-card" data-project-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}" data-name="${escapeHtml(item.name.toLowerCase())}">
          <div class="card-inner-box">
            <div class="card-media-box">
              ${mediaHtml}
            </div>
            <div class="card-info-wrap">
              <h3 class="card-project-heading">${escapeHtml(item.name)}</h3>
            </div>
          </div>
        </article>
      `;
    }

    function buildCompletedCard(item) {
      const areaVal = item.area ? escapeHtml(item.area) : 'Custom Scale';
      const imgSrc = item.image ? `${escapeHtml(item.image)}?v=2.5` : '';
      return `
        <article class="completed-project-card" data-project-id="${escapeHtml(item.id)}" data-category="${escapeHtml(item.category)}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(item.name)}">
          <div class="completed-photo-frame">
            <img src="${imgSrc}" alt="${escapeHtml(item.name)} — ${escapeHtml(item.location)}" class="completed-photo-img" loading="lazy" decoding="async">
          </div>
          <div class="completed-header-row">
            <span class="completed-title-line" aria-hidden="true"></span>
            <div class="completed-title-group">
              <h3 class="completed-project-name">${escapeHtml(item.name)}</h3>
              <span class="completed-project-location">${escapeHtml(item.location)}</span>
            </div>
          </div>
          <p class="completed-project-desc">${escapeHtml(item.description)}</p>
          <div class="completed-meta-footer">
            <span class="completed-meta-area">Total Area: <strong>${areaVal}</strong></span>
          </div>
        </article>
      `;
    }

    function setActiveStatusUI(status) {
      statusButtons.forEach(btn => {
        const isAct = btn.getAttribute('data-status') === status;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    }

    function renderPortfolio(page = 1, shouldScroll = false) {
      updateStatusCounts();
      setActiveStatusUI(currentStatus);

      const sourceList = data[currentStatus] || [];
      const matchingItems = filterByCategory(sourceList, currentCategory);

      const cardsPerPage = currentStatus === 'ongoing' ? 6 : 9;
      const totalItems = matchingItems.length;
      const totalPages = Math.max(1, Math.ceil(totalItems / cardsPerPage));
      currentPage = Math.min(Math.max(1, page), totalPages);

      const startIndex = (currentPage - 1) * cardsPerPage;
      const pageItems = matchingItems.slice(startIndex, startIndex + cardsPerPage);

      // Update grid class based on active stage
      projectsGrid.className =
        currentStatus === 'upcoming'
          ? 'projects-upcoming-grid'
          : currentStatus === 'completed'
            ? 'projects-completed-grid'
            : 'projects-two-column-grid';

      // Update context bar
      if (contextHeadingEl) {
        contextHeadingEl.textContent = STATUS_HEADINGS[currentStatus] || 'Projects';
      }
      if (contextMetaEl) {
        const catText = CATEGORY_LABELS[currentCategory] || currentCategory;
        contextMetaEl.textContent = `${catText} • ${totalItems} ${totalItems === 1 ? 'Project' : 'Projects'}`;
      }

      // Render cards or empty state
      if (pageItems.length === 0) {
        const catName = CATEGORY_LABELS[currentCategory] || currentCategory;
        const altCompleted = filterByCategory(data.completed || [], currentCategory).length;
        const altUpcoming = filterByCategory(data.upcoming || [], currentCategory).length;
        const altOngoing = filterByCategory(data.ongoing || [], currentCategory).length;

        let actionsHtml = '';
        if (currentStatus !== 'completed' && altCompleted > 0) {
          actionsHtml += `<button type="button" class="projects-empty-btn" data-switch-status="completed">View Completed ${escapeHtml(catName)} (${altCompleted})</button>`;
        }
        if (currentStatus !== 'upcoming' && altUpcoming > 0) {
          actionsHtml += `<button type="button" class="projects-empty-btn" data-switch-status="upcoming">View Upcoming ${escapeHtml(catName)} (${altUpcoming})</button>`;
        }
        if (currentStatus !== 'ongoing' && altOngoing > 0) {
          actionsHtml += `<button type="button" class="projects-empty-btn" data-switch-status="ongoing">View Ongoing ${escapeHtml(catName)} (${altOngoing})</button>`;
        }

        projectsGrid.innerHTML = `
          <div class="projects-empty-state">
            <h3>No ${escapeHtml(currentStatus)} projects listed under ${escapeHtml(catName)} yet</h3>
            <p>Explore our other project stages for ${escapeHtml(catName)} below.</p>
            <div class="projects-empty-actions">${actionsHtml}</div>
          </div>
        `;

        projectsGrid.querySelectorAll('[data-switch-status]').forEach(btn => {
          btn.addEventListener('click', () => {
            currentStatus = btn.getAttribute('data-switch-status');
            renderPortfolio(1, false);
          });
        });
      } else {
        if (currentStatus === 'upcoming') {
          projectsGrid.innerHTML = pageItems.map(buildUpcomingCard).join('');
        } else if (currentStatus === 'completed') {
          projectsGrid.innerHTML = pageItems.map(buildCompletedCard).join('');
          // Attach click & keyboard preview listeners
          projectsGrid.querySelectorAll('.completed-project-card').forEach(cardEl => {
            const pid = cardEl.getAttribute('data-project-id');
            const projectObj = matchingItems.find(p => p.id === pid);
            const openHandler = () => openProjectPreview(projectObj);
            cardEl.addEventListener('click', openHandler);
            cardEl.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openHandler();
              }
            });
          });
        } else {
          projectsGrid.innerHTML = pageItems.map(buildOngoingCard).join('');
        }
      }

      // Render pagination
      if (paginationControls) {
        if (totalPages <= 1) {
          paginationControls.innerHTML = '';
          if (projectsPaginationContainer) projectsPaginationContainer.style.display = 'none';
        } else {
          if (projectsPaginationContainer) projectsPaginationContainer.style.display = 'flex';
          let html = '';
          html += `<button type="button" class="pagination-nav-btn prev" ${currentPage === 1 ? 'disabled' : ''} aria-label="Previous Page">← Prev</button>`;
          for (let p = 1; p <= totalPages; p++) {
            html += `<button type="button" class="pagination-page-btn ${p === currentPage ? 'is-active-page' : ''}" data-page="${p}" aria-label="Page ${p}">${p}</button>`;
          }
          html += `<button type="button" class="pagination-nav-btn next" ${currentPage === totalPages ? 'disabled' : ''} aria-label="Next Page">Next →</button>`;
          paginationControls.innerHTML = html;

          const prevBtn = paginationControls.querySelector('.pagination-nav-btn.prev');
          const nextBtn = paginationControls.querySelector('.pagination-nav-btn.next');
          const pageBtns = paginationControls.querySelectorAll('.pagination-page-btn');

          if (prevBtn) {
            prevBtn.addEventListener('click', () => {
              if (currentPage > 1) renderPortfolio(currentPage - 1, true);
            });
          }
          if (nextBtn) {
            nextBtn.addEventListener('click', () => {
              if (currentPage < totalPages) renderPortfolio(currentPage + 1, true);
            });
          }
          pageBtns.forEach(btn => {
            btn.addEventListener('click', () => {
              const targetPage = parseInt(btn.getAttribute('data-page'), 10);
              if (targetPage !== currentPage) renderPortfolio(targetPage, true);
            });
          });
        }
      }

      if (shouldScroll && projectStatusBand) {
        projectStatusBand.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    // Top Category Tab click listeners
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentCategory = btn.getAttribute('data-filter') || 'residential';

        // Smart UX: if selected category has 0 items in current status (e.g. Interior in Ongoing),
        // automatically open Completed (or Upcoming) where its projects live!
        const currentCount = filterByCategory(data[currentStatus] || [], currentCategory).length;
        if (currentCount === 0) {
          if (filterByCategory(data.completed || [], currentCategory).length > 0) {
            currentStatus = 'completed';
          } else if (filterByCategory(data.upcoming || [], currentCategory).length > 0) {
            currentStatus = 'upcoming';
          } else if (filterByCategory(data.ongoing || [], currentCategory).length > 0) {
            currentStatus = 'ongoing';
          }
        }
        renderPortfolio(1, false);
      });
    });

    // Orange Band Status Point click listeners (1: Upcoming, 2: Ongoing, 3: Completed)
    statusButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetStatus = btn.getAttribute('data-status');
        if (targetStatus) {
          currentStatus = targetStatus;
          renderPortfolio(1, false);
        }
      });
    });

    // Check URL query params (?category=interior&status=completed&project=completed-85)
    let initialPage = 1;
    let targetProjectId = '';
    try {
      const params = new URLSearchParams(window.location.search);
      const qCat = (params.get('category') || '').toLowerCase();
      const qStatus = (params.get('status') || '').toLowerCase();
      targetProjectId = (params.get('project') || '').trim();

      if (targetProjectId && (!qCat || !qStatus)) {
        for (const st of ['completed', 'ongoing', 'upcoming']) {
          const found = (data[st] || []).find(p => p.id === targetProjectId);
          if (found) {
            if (!qStatus) currentStatus = st;
            if (!qCat) {
              const firstCat = String(found.category || '').toLowerCase().split(/[\s,]+/)[0];
              if (firstCat && CATEGORY_LABELS[firstCat]) currentCategory = firstCat;
            }
            break;
          }
        }
      }

      if (qCat && CATEGORY_LABELS[qCat]) {
        currentCategory = qCat;
      }
      tabButtons.forEach(b => {
        b.classList.toggle('is-active', b.getAttribute('data-filter') === currentCategory);
      });

      if (qStatus && STATUS_HEADINGS[qStatus]) {
        currentStatus = qStatus;
      } else if (qCat && filterByCategory(data[currentStatus] || [], currentCategory).length === 0) {
        if (filterByCategory(data.completed || [], currentCategory).length > 0) {
          currentStatus = 'completed';
        }
      }

      if (targetProjectId) {
        const listForTarget = filterByCategory(data[currentStatus] || [], currentCategory);
        const targetIndex = listForTarget.findIndex(p => p.id === targetProjectId);
        if (targetIndex >= 0) {
          const cardsPerPage = currentStatus === 'ongoing' ? 6 : 9;
          initialPage = Math.floor(targetIndex / cardsPerPage) + 1;
        }
      }
    } catch (err) {}

    renderPortfolio(initialPage, false);

    // If deep-linked from Home page (?project=...), scroll to & highlight card (+ open modal for Completed)
    if (targetProjectId) {
      setTimeout(() => {
        const targetCard = projectsGrid.querySelector(`[data-project-id="${CSS.escape ? CSS.escape(targetProjectId) : targetProjectId}"]`);
        if (targetCard) {
          targetCard.classList.add('is-highlighted-project');
          targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (currentStatus === 'completed') {
          const matchedProj = (data.completed || []).find(p => p.id === targetProjectId);
          if (matchedProj) {
            setTimeout(() => openProjectPreview(matchedProj), 450);
          }
        }
      }, 350);
    }
  }

  console.log("Dream Space Architects (DSA) Sections & Animations loaded.");
});
