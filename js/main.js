/**
 * 茜楠公馆 · ws0728.top
 */

(function () {
  'use strict';

  // --- 导航栏滚动效果 ---
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');

  function handleScroll() {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });

  // --- 移动端菜单 ---
  navToggle.addEventListener('click', function () {
    navToggle.classList.toggle('active');
    navLinks.classList.toggle('active');
  });

  navLinks.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      navToggle.classList.remove('active');
      navLinks.classList.remove('active');
    });
  });

  // --- 滚动动画（IntersectionObserver） ---
  const revealElements = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const delay = entry.target.getAttribute('data-delay') || 0;
            setTimeout(function () {
              entry.target.classList.add('revealed');
            }, parseInt(delay, 10));
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    revealElements.forEach(function (el) {
      el.classList.add('revealed');
    });
  }

  // --- 平滑锚点滚动 ---
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        const offset = navbar.offsetHeight + 20;
        const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  });

  // --- 页脚年份 ---
  var yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // --- 导航栏活跃状态 ---
  const sections = document.querySelectorAll('section[id]');

  function updateActiveNav() {
    const scrollPos = window.scrollY + navbar.offsetHeight + 100;

    sections.forEach(function (section) {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      const link = navLinks.querySelector('a[href="#' + id + '"]');

      if (link) {
        if (scrollPos >= top && scrollPos < top + height) {
          link.style.color = 'var(--qian)';
          link.style.fontWeight = '500';
        } else {
          link.style.color = '';
          link.style.fontWeight = '';
        }
      }
    });
  }

  window.addEventListener('scroll', updateActiveNav, { passive: true });

  // --- 画廊图片加载优化 ---
  document.querySelectorAll('.gallery-scroll-item img').forEach(function (img) {
    function onLoaded() {
      img.style.opacity = '1';
    }
    if (img.complete) {
      onLoaded();
    } else {
      img.addEventListener('load', onLoaded);
    }
  });

  // --- 画廊灯箱 ---
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');

  if (lightbox && lightboxImg) {
    document.querySelectorAll('.gallery-scroll-item img').forEach(function (img) {
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', function () {
        lightboxImg.src = this.src;
        lightboxImg.alt = this.alt;
        lightbox.classList.add('active');
        document.body.classList.add('lightbox-open');
        document.body.style.overflow = 'hidden';
      });
    });

    function closeLightbox() {
      lightbox.classList.remove('active');
      document.body.classList.remove('lightbox-open');
      document.body.style.overflow = '';
    }

    lightbox.addEventListener('click', function () {
      closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lightbox.classList.contains('active')) {
        closeLightbox();
      }
    });
  }

  // --- 首屏加载动画完成后隐藏滚动提示 ---
  var scrollHint = document.querySelector('.hero-scroll-hint');
  if (scrollHint) {
    window.addEventListener('scroll', function onFirstScroll() {
      if (window.scrollY > 200) {
        scrollHint.style.opacity = '0';
        scrollHint.style.transition = 'opacity 0.5s ease';
        window.removeEventListener('scroll', onFirstScroll);
      }
    }, { passive: true });
  }

  // --- 全站共享无限点赞按钮 ---
  var likeBtn = document.getElementById('likeBtn');
  var likeCountEl = document.getElementById('likeCount');
  var likeFloatLayer = document.getElementById('likeFloatLayer');

  if (likeBtn && likeCountEl && likeFloatLayer) {
    var WARM_MESSAGES = [
      '加油！',
      '继续努力吧！',
      '好耶！',
      '谢谢你的鼓励！',
      '祝越做越好！',
      '慢慢来，很棒啦！',
      '今天也要开心！',
      '冲呀！',
      '未来可期！',
      '一直支持你们！'
    ];
    var FLOAT_LANES = [0, -28, -56, -14, -42];
    var MAX_FLOAT_NODES = 14;
    var API_URL = '/api/likes';
    var BATCH_DELAY_MS = 280;
    var MAX_BATCH_DELTA = 100;
    var IMMEDIATE_FLUSH_THRESHOLD = 20;

    var serverCount = 0;
    var pendingDelta = 0;
    var inFlightDelta = 0;
    var beaconedDelta = 0;
    var localOfflineDelta = 0;
    var flushTimer = null;
    var flushing = false;
    var popTimer = null;
    var lastMsgIndex = -1;
    var laneCursor = 0;

    function renderCount() {
      var total = serverCount + inFlightDelta + beaconedDelta + pendingDelta + localOfflineDelta;
      likeCountEl.textContent = String(total);
    }

    function pickWarmMessage() {
      var idx = Math.floor(Math.random() * WARM_MESSAGES.length);
      if (WARM_MESSAGES.length > 1 && idx === lastMsgIndex) {
        idx = (idx + 1 + Math.floor(Math.random() * (WARM_MESSAGES.length - 1))) % WARM_MESSAGES.length;
      }
      lastMsgIndex = idx;
      return WARM_MESSAGES[idx];
    }

    function triggerPop() {
      likeBtn.classList.remove('is-popping');
      void likeBtn.offsetWidth;
      likeBtn.classList.add('is-popping');
      if (popTimer) {
        clearTimeout(popTimer);
      }
      popTimer = setTimeout(function () {
        likeBtn.classList.remove('is-popping');
        popTimer = null;
      }, 380);
    }

    function spawnWarmText() {
      while (likeFloatLayer.children.length >= MAX_FLOAT_NODES) {
        likeFloatLayer.removeChild(likeFloatLayer.firstElementChild);
      }

      var node = document.createElement('span');
      node.className = 'like-float-text' + (laneCursor % 2 === 1 ? ' tone-nan' : '');
      node.textContent = pickWarmMessage();

      var baseLane = FLOAT_LANES[laneCursor % FLOAT_LANES.length];
      laneCursor += 1;
      var jitter = Math.round((Math.random() - 0.5) * 12);
      var tx = Math.max(-64, Math.min(0, baseLane + jitter));
      var drift = Math.round((Math.random() - 0.5) * 14);
      var duration = 1050 + Math.round(Math.random() * 220);

      node.style.setProperty('--tx', tx + 'px');
      node.style.setProperty('--drift', drift + 'px');
      node.style.setProperty('--float-dur', duration + 'ms');

      var removed = false;
      function cleanup() {
        if (removed) return;
        removed = true;
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      }

      node.addEventListener('animationend', cleanup, { once: true });
      setTimeout(cleanup, duration + 180);
      likeFloatLayer.appendChild(node);
    }

    function fetchServerCount(clearBeaconed) {
      if (typeof window.fetch !== 'function') return;
      fetch(API_URL, { method: 'GET', cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) return null;
          return res.json();
        })
        .then(function (data) {
          if (data && typeof data.count === 'number' && Number.isFinite(data.count) && data.count >= 0) {
            serverCount = Math.floor(data.count);
            if (clearBeaconed) {
              beaconedDelta = 0;
            }
            renderCount();
          }
        })
        .catch(function () {
          // 接口暂不可达时静默降级
        });
    }

    function scheduleFlush() {
      if (flushing) return;
      if (pendingDelta >= IMMEDIATE_FLUSH_THRESHOLD) {
        flushPending();
        return;
      }
      if (flushTimer) {
        clearTimeout(flushTimer);
      }
      flushTimer = setTimeout(function () {
        flushTimer = null;
        flushPending();
      }, BATCH_DELAY_MS);
    }

    function flushPending() {
      if (flushing || pendingDelta <= 0) return;
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }

      var batch = Math.min(pendingDelta, MAX_BATCH_DELTA);
      pendingDelta -= batch;
      inFlightDelta = batch;
      flushing = true;

      if (typeof window.fetch !== 'function') {
        localOfflineDelta += inFlightDelta;
        inFlightDelta = 0;
        flushing = false;
        renderCount();
        return;
      }

      fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta: batch }),
        keepalive: true
      })
        .then(function (res) {
          if (!res.ok) return null;
          return res.json();
        })
        .then(function (data) {
          if (data && typeof data.count === 'number' && Number.isFinite(data.count) && data.count >= 0) {
            serverCount = Math.floor(data.count);
            inFlightDelta = 0;
            beaconedDelta = 0;
          } else {
            localOfflineDelta += inFlightDelta;
            inFlightDelta = 0;
          }
          renderCount();
        })
        .catch(function () {
          localOfflineDelta += inFlightDelta;
          inFlightDelta = 0;
          renderCount();
        })
        .finally(function () {
          flushing = false;
          if (pendingDelta > 0) {
            scheduleFlush();
          }
        });
    }

    function flushOnExit() {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      while (pendingDelta > 0) {
        var chunk = Math.min(pendingDelta, MAX_BATCH_DELTA);
        var payload = JSON.stringify({ delta: chunk });
        var sent = false;

        if (navigator.sendBeacon) {
          try {
            var blob = new Blob([payload], { type: 'application/json' });
            sent = navigator.sendBeacon(API_URL, blob);
          } catch (e) {
            sent = false;
          }
        }

        if (sent) {
          pendingDelta -= chunk;
          beaconedDelta += chunk;
        } else if (typeof window.fetch === 'function') {
          pendingDelta -= chunk;
          beaconedDelta += chunk;
          fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true
          }).catch(function () {});
        } else {
          break;
        }
      }
    }

    likeBtn.addEventListener('click', function () {
      pendingDelta += 1;
      renderCount();
      triggerPop();
      spawnWarmText();
      scheduleFlush();
    });

    window.addEventListener('pagehide', flushOnExit);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        flushOnExit();
      } else if (document.visibilityState === 'visible' && !flushing && pendingDelta === 0) {
        setTimeout(function () {
          if (!flushing && pendingDelta === 0) {
            fetchServerCount(true);
          }
        }, 250);
      }
    });

    fetchServerCount(false);
  }
})();
