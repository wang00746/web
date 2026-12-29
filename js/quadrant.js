/* 未知象限 2.0 · 公共科幻动效与交互引擎（零依赖原生 JS） */
(function () {
  "use strict";

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. 全屏低密度深空星场 Canvas（含轻微视差与偶发流星，省电暂停） */
  function initStarfield() {
    const canvas = document.getElementById("starfieldCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let meteors = [];
    let rafId = null;
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    function buildStars() {
      const count = Math.min(Math.max(Math.floor((width * height) / 14500), 65), 160);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.35 + 0.35,
        depth: Math.random() * 0.75 + 0.25,
        alpha: Math.random() * 0.55 + 0.2,
        twinkleSpeed: Math.random() * 0.012 + 0.004,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random() > 0.72 ? "160, 215, 255" : Math.random() > 0.88 ? "125, 235, 220" : "226, 234, 248"
      }));
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      if (reducedMotion()) drawFrame(0);
    }

    function maybeSpawnMeteor() {
      if (meteors.length > 0 || Math.random() > 0.0045) return;
      meteors.push({
        x: Math.random() * width * 0.85,
        y: Math.random() * height * 0.35,
        vx: 7.5 + Math.random() * 4.5,
        vy: 3.4 + Math.random() * 2.2,
        life: 1,
        len: 75 + Math.random() * 65
      });
    }

    function drawFrame(time) {
      ctx.clearRect(0, 0, width, height);
      mouseX += (targetX - mouseX) * 0.04;
      mouseY += (targetY - mouseY) * 0.04;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const px = (s.x + mouseX * s.depth * 18 + width) % width;
        const py = (s.y + mouseY * s.depth * 12 + height) % height;
        const a = reducedMotion()
          ? s.alpha
          : s.alpha * (0.68 + 0.32 * Math.sin(time * s.twinkleSpeed * 0.08 + s.phase));

        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.tint}, ${a.toFixed(3)})`;
        ctx.fill();
      }

      if (!reducedMotion()) {
        maybeSpawnMeteor();
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.len, m.y - m.len * (m.vy / m.vx));
          grad.addColorStop(0, `rgba(180, 224, 255, ${(m.life * 0.72).toFixed(3)})`);
          grad.addColorStop(1, "rgba(180, 224, 255, 0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.len, m.y - m.len * (m.vy / m.vx));
          ctx.stroke();

          m.x += m.vx;
          m.y += m.vy;
          m.life -= 0.022;
          if (m.life <= 0 || m.x > width + 140 || m.y > height + 140) {
            meteors.splice(i, 1);
          }
        }
      }
    }

    function loop(now) {
      if (document.hidden || reducedMotion()) {
        rafId = null;
        return;
      }
      drawFrame(now);
      rafId = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);

    if (!reducedMotion()) {
      window.addEventListener("pointermove", (e) => {
        targetX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
        targetY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
      }, { passive: true });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!document.hidden && !rafId) {
          rafId = requestAnimationFrame(loop);
        }
      });

      rafId = requestAnimationFrame(loop);
    }
  }

  /* 2. 卡片鼠标追踪聚光灯（更新 CSS 自定义属性 --mx / --my） */
  function initSpotlights() {
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
      }, { passive: true });
    });
  }

  /* 3. Arwes 风格短坐标徽标字符解码动画 */
  function initScrambleText() {
    if (reducedMotion()) return;
    const chars = "0123456789ABCDEF/-·";
    document.querySelectorAll("[data-scramble]").forEach((el) => {
      const finalText = el.textContent;
      if (!finalText || finalText.length > 48) return;
      const start = performance.now();
      const duration = 480;
      function frame(now) {
        const progress = Math.min((now - start) / duration, 1);
        const reveal = Math.floor(progress * finalText.length);
        let out = "";
        for (let i = 0; i < finalText.length; i++) {
          const ch = finalText[i];
          if (i < reveal || ch === " ") {
            out += ch;
          } else {
            out += chars[(Math.floor(now / 36) + i * 7) % chars.length];
          }
        }
        el.textContent = out;
        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          el.textContent = finalText;
        }
      }
      requestAnimationFrame(frame);
    });
  }

  /* 4. 右侧悬浮快捷书签栏（窄屏折叠 + 滚动高亮 + aria-current 同步） */
  function initBookmarkNav() {
    const nav = document.getElementById("bookmarkNav");
    const toggle = document.getElementById("bookmarkToggle");
    if (!nav || !toggle) return;

    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    };

    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!nav.classList.contains("open"));
    });

    nav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("click", (e) => {
      if (nav.classList.contains("open") && !nav.contains(e.target)) {
        setOpen(false);
      }
    });

    const links = Array.from(nav.querySelectorAll(".bookmark-links a"));
    const targets = links
      .map((a) => {
        const href = a.getAttribute("href");
        return href && href.startsWith("#") ? document.querySelector(href) : null;
      })
      .filter(Boolean);

    if (CSS.supports("scroll-target-group: auto")) {
      let timer = null;
      const syncAria = () => {
        const current = nav.querySelector(".bookmark-links a:target-current");
        links.forEach((a) => a.setAttribute("aria-current", a === current ? "true" : "false"));
      };
      requestAnimationFrame(syncAria);
      document.addEventListener("scrollend", syncAria);
      window.addEventListener("scroll", () => {
        clearTimeout(timer);
        timer = setTimeout(syncAria, 80);
      }, { passive: true });
    } else if ("IntersectionObserver" in window && targets.length) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          links.forEach((a) => {
            const active = a.getAttribute("href") === `#${id}`;
            a.classList.toggle("target-current", active);
            a.setAttribute("aria-current", active ? "true" : "false");
          });
        });
      }, { rootMargin: "-20% 0px -60% 0px", threshold: 0 });
      targets.forEach((el) => observer.observe(el));
    }
  }

  /* 5. Apple 风格一次性滚动揭幕 + 顶部进度条降级 */
  function initMotionEffects() {
    const items = Array.from(
      document.querySelectorAll(".sci-hero, .page-header, .banner, .wide-card, .glass-panel, .media-card, .bento-card, .timeline-card")
    );
    if (items.length && !reducedMotion() && "IntersectionObserver" in window) {
      document.documentElement.classList.add("js-motion-ready");
      items.forEach((el) => {
        el.classList.add("reveal-item");
        if (el.classList.contains("media-card") || el.classList.contains("bento-card")) {
          const siblings = Array.from(el.parentElement.children);
          const pos = siblings.indexOf(el) % 3;
          el.style.setProperty("--reveal-delay", `${pos * 55}ms`);
        }
      });

      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.06, rootMargin: "0px 0px -20px 0px" });

      items.forEach((el) => revealObserver.observe(el));

      requestAnimationFrame(() => {
        items.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.96) {
            el.classList.add("is-visible");
            revealObserver.unobserve(el);
          }
        });
      });
    }

    if (!CSS.supports("animation-timeline: scroll()")) {
      const updateProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        document.documentElement.style.setProperty("--scroll-progress", ratio.toFixed(4));
      };
      updateProgress();
      window.addEventListener("scroll", updateProgress, { passive: true });
    }
  }

  /* 6. 同步右上角登录/退出按钮文案 */
  function initAuthNav() {
    const authBtn = document.getElementById("authNavBtn");
    if (authBtn && sessionStorage.getItem("isLogin") === "yes") {
      authBtn.textContent = "退出登录";
    }
  }

  /* 7. 全站通用原生 <dialog> 大图灯箱（支持进出场过渡与浏览器降级） */
  function initSharedLightbox() {
    const dialog = document.getElementById("sharedLightbox");
    if (!dialog) return;

    const imgEl = document.getElementById("lightboxImg");
    const tagEl = document.getElementById("lightboxTag");
    const titleEl = document.getElementById("lightboxTitle");
    const descEl = document.getElementById("lightboxDesc");
    const creditEl = document.getElementById("lightboxCredit");
    const counterEl = document.getElementById("lightboxCounter");
    const prevBtn = document.getElementById("lightboxPrev");
    const nextBtn = document.getElementById("lightboxNext");
    const closeBtn = document.getElementById("lightboxClose");

    let items = [];
    let currentIndex = 0;
    let onCloseCallback = null;
    let supportsDisplayTransition;

    function canTransitionDisplay() {
      if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
      if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
        return false;
      }
      const probe = document.createElement("div");
      probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
      document.body.appendChild(probe);
      getComputedStyle(probe).display;
      probe.style.display = "none";
      supportsDisplayTransition = getComputedStyle(probe).display === "block";
      probe.remove();
      return supportsDisplayTransition;
    }

    function supportsTopLayerExit() {
      return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
    }

    function render(idx) {
      if (!items.length) return;
      currentIndex = (idx + items.length) % items.length;
      const item = items[currentIndex];
      imgEl.src = item.src;
      imgEl.alt = item.alt || item.title || "";
      tagEl.textContent = item.tag || "高清影像";
      titleEl.textContent = item.title || "";
      descEl.textContent = item.desc || "";
      creditEl.textContent = item.credit || "未知象限科普影像库";
      counterEl.textContent = `${currentIndex + 1} / ${items.length}`;
      const showNav = items.length > 1;
      prevBtn.style.display = showNav ? "block" : "none";
      nextBtn.style.display = showNav ? "block" : "none";
    }

    async function close() {
      if (!dialog.open) return;
      if (!supportsTopLayerExit()) {
        dialog.setAttribute("data-closing", "");
        const anims = dialog.getAnimations({ subtree: true });
        if (anims.length > 0) {
          await Promise.race([
            Promise.allSettled(anims.map((a) => a.finished)),
            new Promise((r) => setTimeout(r, 380))
          ]);
        }
        if (!dialog.hasAttribute("data-closing")) return;
        dialog.removeAttribute("data-closing");
      }
      dialog.close();
    }

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", () => render(currentIndex - 1));
    nextBtn.addEventListener("click", () => render(currentIndex + 1));

    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });

    dialog.addEventListener("close", () => {
      dialog.removeAttribute("data-closing");
      if (typeof onCloseCallback === "function") {
        const cb = onCloseCallback;
        onCloseCallback = null;
        cb();
      }
    });

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" && items.length > 1) {
        e.preventDefault();
        render(currentIndex - 1);
      } else if (e.key === "ArrowRight" && items.length > 1) {
        e.preventDefault();
        render(currentIndex + 1);
      }
    });

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("click", (e) => {
        if (e.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width;
        if (!inside) close();
      });
    }

    window.QuadrantLightbox = {
      open(list, index = 0, opts = {}) {
        items = Array.isArray(list) ? list : [];
        onCloseCallback = opts.onClose || null;
        render(index);
        if (!dialog.open) dialog.showModal();
      },
      close,
      isOpen() {
        return dialog.open;
      }
    };
  }

  /* 8. Apple Sliding Indicator 共享滑动指示胶囊 */
  function initSlidingPills() {
    const groups = Array.from(document.querySelectorAll(".sliding-group"));
    if (!groups.length) return;

    function positionPill(group) {
      let pill = group.querySelector(".sliding-pill");
      if (!pill) {
        pill = document.createElement("span");
        pill.className = "sliding-pill";
        pill.setAttribute("aria-hidden", "true");
        group.prepend(pill);
      }
      const active = group.querySelector(".filter-btn.active");
      if (!active || active.offsetWidth === 0) {
        pill.style.opacity = "0";
        return;
      }
      pill.style.opacity = "1";
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.transform = `translateX(${active.offsetLeft}px)`;
    }

    groups.forEach((group) => {
      positionPill(group);
      group.addEventListener("click", (e) => {
        if (e.target.closest(".filter-btn")) {
          requestAnimationFrame(() => positionPill(group));
        }
      });
    });

    const refreshAll = () => groups.forEach(positionPill);
    window.addEventListener("resize", refreshAll);
    window.QuadrantRefreshPills = refreshAll;
    // 字体加载完成后再校准一次宽度
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refreshAll);
    }
  }

  /* 9. 全站本地收藏夹 + 温和登录引导抽屉 */
  function initFavorites() {
    const STORAGE_KEY = "quadrant_favorites_v1";

    function readList() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }

    function writeList(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch (e) {}
    }

    function has(id) {
      return readList().some((item) => item.id === id);
    }

    function updateNavCount() {
      const badge = document.getElementById("favNavCount");
      if (badge) badge.textContent = String(readList().length);
    }

    function syncButtons() {
      const list = readList();
      const ids = new Set(list.map((i) => i.id));
      document.querySelectorAll("[data-fav-id]").forEach((btn) => {
        const saved = ids.has(btn.getAttribute("data-fav-id"));
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", saved ? "true" : "false");
        btn.textContent = saved ? "★ 已收藏" : "☆ 收藏";
      });
      updateNavCount();
    }

    function toggle(item) {
      if (!item || !item.id) return false;
      const list = readList();
      const idx = list.findIndex((x) => x.id === item.id);
      let added = false;
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.unshift(item);
        added = true;
      }
      writeList(list);
      syncButtons();
      renderDrawer();
      return added;
    }

    function removeById(id) {
      const list = readList().filter((x) => x.id !== id);
      writeList(list);
      syncButtons();
      renderDrawer();
    }

    function clearAll() {
      writeList([]);
      syncButtons();
      renderDrawer();
    }

    const dialog = document.getElementById("favDialog");
    const listBox = document.getElementById("favDialogList");
    const guestBanner = document.getElementById("favGuestBanner");
    const clearBtn = document.getElementById("favClearBtn");
    const closeBtn = document.getElementById("favDialogClose");
    const openBtn = document.getElementById("favDrawerBtn");

    function renderDrawer() {
      const box = document.getElementById("favDialogList");
      const guest = document.getElementById("favGuestBanner");
      const clear = document.getElementById("favClearBtn");
      if (!box) return;
      const list = readList();
      const isLogin = sessionStorage.getItem("isLogin") === "yes";
      if (guest) {
        guest.style.display = isLogin ? "none" : "flex";
      }
      if (clear) {
        clear.style.display = list.length ? "inline-flex" : "none";
      }
      if (!list.length) {
        box.innerHTML = '<div class="fav-empty">还没有收藏内容。点击任意 AI 卡片、科学影像或 NASA 实时影像上的「☆ 收藏」即可保存到这里。</div>';
        return;
      }
      box.innerHTML = list.map((it) => (
        '<div class="fav-item">' +
          '<img src="' + (it.img || "assets/2.webp") + '" alt="" class="' + (it.isIcon ? "is-icon" : "") + '">' +
          '<div class="fav-item-meta">' +
            '<strong>' + (it.title || "未命名") + '</strong>' +
            '<span>' + (it.subtitle || it.type || "已收藏") + '</span>' +
          '</div>' +
          '<div class="fav-item-actions">' +
            (it.href ? '<a class="btn-outline" style="padding:5px 10px;font-size:12px;" href="' + it.href + '">查看</a>' : "") +
            '<button class="fav-btn is-saved" type="button" data-fav-remove="' + it.id + '">移除</button>' +
          '</div>' +
        '</div>'
      )).join("");

      box.querySelectorAll("[data-fav-remove]").forEach((btn) => {
        btn.addEventListener("click", () => removeById(btn.getAttribute("data-fav-remove")));
      });
    }

    function openDrawer() {
      const dlg = document.getElementById("favDialog");
      if (!dlg) return;
      renderDrawer();
      if (!dlg.open) {
        try {
          dlg.showModal();
        } catch (err) {
          dlg.setAttribute("open", "");
        }
      }
    }

    if (closeBtn && dialog) closeBtn.addEventListener("click", () => dialog.close());
    if (clearBtn) clearBtn.addEventListener("click", clearAll);
    if (dialog && !("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("click", (e) => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        const inside = r.top <= e.clientY && e.clientY <= r.top + r.height && r.left <= e.clientX && e.clientX <= r.left + r.width;
        if (!inside) dialog.close();
      });
    }

    // 捕获阶段全局委托：优先拦截打开收藏夹与卡片内收藏按钮，避免冒泡误触大图灯箱
    document.addEventListener("click", (e) => {
      const openTrigger = e.target.closest("#favDrawerBtn");
      if (openTrigger) {
        e.preventDefault();
        e.stopPropagation();
        openDrawer();
        return;
      }
      const btn = e.target.closest("[data-fav-id]");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      toggle({
        id: btn.getAttribute("data-fav-id"),
        type: btn.getAttribute("data-fav-type") || "收藏",
        title: btn.getAttribute("data-fav-title") || "",
        subtitle: btn.getAttribute("data-fav-subtitle") || "",
        img: btn.getAttribute("data-fav-img") || "assets/2.webp",
        isIcon: btn.getAttribute("data-fav-icon") === "1",
        href: btn.getAttribute("data-fav-href") || ""
      });
    }, true);

    window.QuadrantFavorites = { toggle, has, list: readList, openDrawer, syncButtons };
    syncButtons();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initStarfield();
    initSpotlights();
    initScrambleText();
    initBookmarkNav();
    initMotionEffects();
    initAuthNav();
    initSharedLightbox();
    initSlidingPills();
    initFavorites();
  });
})();
