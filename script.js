(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const boot = document.getElementById("boot-screen");
  const bootProgress = document.getElementById("boot-progress");
  const bootPercent = document.getElementById("boot-percent");
  const bootLine = document.getElementById("boot-line");
  let bootFinished = false;

  function finishBoot() {
    if (bootFinished) return;
    bootFinished = true;
    boot.classList.add("booting");
  }

  function runBoot() {
    if (reducedMotion) {
      boot.classList.add("reduced");
      finishBoot();
      return;
    }

    const messages = [
      [12, "POWER SYSTEMS STANDBY"],
      [38, "ARC REACTOR PULSE DETECTED"],
      [67, "LOADING J.A.R.V.I.S."],
      [91, "SECURITY PROTOCOLS VERIFIED"],
      [100, "ACCESS GRANTED"]
    ];
    const start = performance.now();
    const duration = 4200;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(100, Math.round((elapsed / duration) * 100));
      bootProgress.style.transform = `scaleX(${progress / 100})`;
      bootPercent.textContent = `${String(progress).padStart(2, "0")}%`;
      const message = [...messages].reverse().find((item) => progress >= item[0]);
      if (message) bootLine.textContent = message[1];
      if (progress < 100) requestAnimationFrame(tick);
      else window.setTimeout(finishBoot, 650);
    };
    window.setTimeout(() => requestAnimationFrame(tick), 900);
  }

  document.getElementById("skip-intro").addEventListener("click", finishBoot);
  window.setTimeout(finishBoot, 9000);
  runBoot();

  // Boot-screen HUD stroke field.
  function drawBootCanvas() {
    const canvas = document.getElementById("boot-canvas");
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext("2d");
    let frame = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(innerWidth * ratio);
      canvas.height = Math.floor(innerHeight * ratio);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    addEventListener("resize", resize, { passive: true });

    const animate = () => {
      if (bootFinished) return;
      frame++;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.save();
      ctx.translate(innerWidth / 2, innerHeight / 2);
      ctx.strokeStyle = "rgba(225,6,0,.38)";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#e10600";
      ctx.lineWidth = 1;
      const reveal = Math.min(1, frame / 130);
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.setLineDash([4 + i * 3, 10]);
        ctx.lineDashOffset = -frame * (0.15 + i * 0.03);
        ctx.arc(0, 0, 108 + i * 24, -Math.PI * reveal, Math.PI * 2 * reveal - Math.PI);
        ctx.stroke();
      }
      ctx.restore();
      requestAnimationFrame(animate);
    };
    animate();
  }
  drawBootCanvas();

  // Lightweight 2D particle and connecting-line field.
  function initParticles() {
    const canvas = document.getElementById("particle-field");
    if (!canvas || reducedMotion) return;
    const ctx = canvas.getContext("2d");
    const coarse = matchMedia("(pointer:coarse)").matches;
    let particles = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(innerWidth * ratio);
      canvas.height = Math.floor(innerHeight * ratio);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = innerWidth < 620 ? 32 : coarse ? 45 : 90;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        vx: (Math.random() - .5) * .12,
        vy: (Math.random() - .5) * .12,
        gold: Math.random() > .72
      }));
    };
    resize();
    addEventListener("resize", resize, { passive: true });

    const animate = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
        if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
        ctx.beginPath();
        ctx.fillStyle = p.gold ? "rgba(255,215,0,.7)" : "rgba(225,6,0,.65)";
        ctx.arc(p.x, p.y, p.gold ? 1.2 : 1, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 105) {
            ctx.strokeStyle = `rgba(225,6,0,${(1 - distance / 105) * .12})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      });
      requestAnimationFrame(animate);
    };
    animate();
  }
  initParticles();

  // Clock and status widgets.
  function updateClock() {
    const now = new Date();
    const time = document.getElementById("hud-clock");
    const date = document.getElementById("hud-date");
    if (time) time.textContent = now.toLocaleTimeString([], { hour12: false });
    if (date) date.textContent = now.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "2-digit", year: "2-digit" }).toUpperCase();
  }
  updateClock();
  setInterval(updateClock, 1000);
  document.getElementById("year").textContent = new Date().getFullYear();

  // Mobile navigation and resilient internal anchor scrolling.
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    nav.classList.toggle("open", open);
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      const offset = innerWidth <= 620 ? 78 : 92;
      const destination = Math.max(0, target.offsetTop - offset);
      scrollTo({ top: destination, behavior: reducedMotion ? "auto" : "smooth" });
      history.replaceState(null, "", hash);
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });

  const sections = [...document.querySelectorAll("main section[id]")];
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-38% 0px -55% 0px" });
  sections.forEach((section) => sectionObserver.observe(section));

  // Scroll reveals and counter meters.
  const revealItems = document.querySelectorAll(".reveal");
  if (reducedMotion) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  document.querySelectorAll("[data-count]").forEach((counter) => {
    const goal = Number(counter.dataset.count);
    if (reducedMotion) {
      counter.textContent = String(goal).padStart(2, "0");
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      const start = performance.now();
      const animate = (now) => {
        const progress = Math.min(1, (now - start) / 900);
        counter.textContent = String(Math.round(goal * (1 - Math.pow(1 - progress, 3)))).padStart(2, "0");
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
      observer.disconnect();
    }, { threshold: .8 });
    observer.observe(counter);
  });

  // Hero 3D parallax and project tilt.
  const holo = document.getElementById("holo-stage");
  if (!reducedMotion && matchMedia("(pointer:fine)").matches) {
    holo.addEventListener("pointermove", (event) => {
      const rect = holo.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      holo.style.transform = `rotateY(${x * 11}deg) rotateX(${-y * 11}deg)`;
    });
    holo.addEventListener("pointerleave", () => { holo.style.transform = ""; });
    document.querySelectorAll(".tilt-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-3px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  // Reticle cursor.
  if (!reducedMotion && matchMedia("(pointer:fine)").matches) {
    const cursor = document.querySelector(".reticle");
    const trail = document.querySelector(".reticle-trail");
    let px = -40, py = -40, tx = -40, ty = -40;
    document.body.classList.add("cursor-ready");
    addEventListener("pointermove", (event) => { px = event.clientX; py = event.clientY; }, { passive: true });
    const move = () => {
      cursor.style.transform = `translate3d(${px - 4}px,${py - 4}px,0)`;
      tx += (px - tx) * .16;
      ty += (py - ty) * .16;
      trail.style.transform = `translate3d(${tx - 17}px,${ty - 17}px,0)`;
      requestAnimationFrame(move);
    };
    move();
  }

  // Typewriter title.
  const typedRole = document.getElementById("typed-role");
  const roles = ["FRONTEND DEVELOPER", "UI DESIGNER", "TECH CREATOR", "FREELANCER"];
  if (!reducedMotion) {
    let index = 0;
    const cycle = () => {
      index = (index + 1) % roles.length;
      let position = typedRole.textContent.length;
      const erase = () => {
        if (position > 0) {
          typedRole.textContent = typedRole.textContent.slice(0, --position);
          setTimeout(erase, 32);
        } else write();
      };
      let nextPosition = 0;
      const write = () => {
        if (nextPosition < roles[index].length) {
          typedRole.textContent += roles[index][nextPosition++];
          setTimeout(write, 58);
        } else setTimeout(cycle, 1500);
      };
      setTimeout(erase, 1400);
    };
    setTimeout(cycle, 1500);
  }

  // Secure terminal mail transfer.
  document.getElementById("contact-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const subject = encodeURIComponent(`Portfolio transmission from ${data.get("name")}`);
    const body = encodeURIComponent(`${data.get("message")}\n\nFROM: ${data.get("name")}\nADDRESS: ${data.get("email")}`);
    document.getElementById("form-status").textContent = "TRANSMISSION READY // OPENING SECURE EMAIL CLIENT...";
    location.href = `mailto:onlyvishnuxcvv@gmail.com?subject=${subject}&body=${body}`;
  });

  // Optional muted-by-default Web Audio power hum.
  const soundToggle = document.getElementById("sound-toggle");
  let audioContext, humGain, humOscillator;
  soundToggle.addEventListener("click", () => {
    const enabled = soundToggle.getAttribute("aria-pressed") !== "true";
    soundToggle.setAttribute("aria-pressed", String(enabled));
    soundToggle.textContent = enabled ? "AUDIO / ON" : "AUDIO / OFF";
    if (enabled) {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      humOscillator = audioContext.createOscillator();
      humGain = audioContext.createGain();
      humOscillator.type = "sine";
      humOscillator.frequency.value = 48;
      humGain.gain.value = .018;
      humOscillator.connect(humGain).connect(audioContext.destination);
      humOscillator.start();
    } else if (humOscillator) {
      humOscillator.stop();
      humOscillator.disconnect();
      humOscillator = null;
    }
  });

  // Lazy-load Three.js and create a procedural red/gold arc-reactor hologram.
  function loadThree() {
    if (reducedMotion || innerWidth < 620) return;
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    script.onload = initThreeReactor;
    script.onerror = () => { document.getElementById("three-reactor").hidden = true; };
    document.head.appendChild(script);
  }

  function initThreeReactor() {
    if (!window.THREE) return;
    const canvas = document.getElementById("three-reactor");
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
    camera.position.z = 7.2;
    const group = new THREE.Group();
    scene.add(group);

    const red = new THREE.MeshBasicMaterial({ color: 0xe10600, transparent: true, opacity: .82, wireframe: true });
    const gold = new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: .72, wireframe: true });
    [1.95, 1.55, 1.15].forEach((radius, index) => {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, .025 + index * .012, 5, 64), index === 1 ? gold : red);
      torus.rotation.x = index * .35;
      torus.rotation.z = index * .7;
      group.add(torus);
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.48, 1), gold);
    group.add(core);

    const lineMaterial = new THREE.LineBasicMaterial({ color: 0xe10600, transparent: true, opacity: .42 });
    for (let i = 0; i < 14; i++) {
      const angle = i / 14 * Math.PI * 2;
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.cos(angle) * 1.1, Math.sin(angle) * 1.1, 0),
        new THREE.Vector3(Math.cos(angle) * 2.45, Math.sin(angle) * 2.45, -.2)
      ]);
      group.add(new THREE.Line(geometry, lineMaterial));
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    resize();
    addEventListener("resize", resize, { passive: true });

    const animate = () => {
      group.rotation.z += .0018;
      group.rotation.y += .002;
      core.rotation.x -= .004;
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();
  }
  window.addEventListener("load", () => window.setTimeout(loadThree, 2200), { once: true });
})();
