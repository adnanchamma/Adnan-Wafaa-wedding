/* Adnan & Wafaa — Katb Kitab invitation
   All behaviour for the page. Settings (date, WhatsApp, Whish, RSVP endpoint) live in js/config.js.
   Sections: envelope · music · countdown sketch · program timeline · page dots · RSVP · gift */
(() => {
  "use strict";
  const CONFIG = window.SITE_CONFIG;
  const $ = (id) => document.getElementById(id);

  /* envelope */
  const env = $("env");
  let started = false;
  const openEnv = () => {
    if (env.classList.contains("open")) return;
    env.classList.add("open");
    setTimeout(() => {
      env.classList.add("gone");
      document.body.classList.remove("sealed");
    }, 750);
    setTimeout(() => {
      env.style.display = "none";
      $("top").focus({ preventScroll: true });
      started = true;
    }, 2400);
  };
  $("seal").addEventListener("click", openEnv);
  setTimeout(() => {
    try {
      $("seal").focus({ preventScroll: true });
    } catch (e) {}
  }, 300);

  /* music: starts with the tap on the seal; the round button pauses and resumes */
  const bgm = $("bgm"),
    mus = $("mus");
  bgm.addEventListener("loadedmetadata", () => mus.classList.add("ok"));
  bgm.addEventListener("error", () => mus.classList.remove("ok"));
  const setMus = (on) => {
    mus.classList.toggle("on", on);
    mus.setAttribute("aria-pressed", String(on));
    mus.setAttribute("aria-label", on ? "Pause music" : "Play music");
  };
  bgm.addEventListener("play", () => setMus(true));
  bgm.addEventListener("pause", () => setMus(false));
  const startMusic = () => {
    bgm.volume = 0.7;
    const r = bgm.play();
    if (r) r.catch(() => {});
  };
  mus.addEventListener("click", () => {
    if (bgm.paused) startMusic();
    else bgm.pause();
  });
  $("seal").addEventListener("click", startMusic);

  /* countdown: a line sketch; the couple stand closer as the day nears, and "Play our story" shows the wedding: they meet, he lifts her, she raises her bouquet, Just Married */
  const [y, m, d] = CONFIG.date.split("-").map(Number);
  const [hh, mm] = CONFIG.time.split(":").map(Number);
  const target = new Date(y, m - 1, d, hh, mm);
  const SPAN = 180,
    D0 = 56,
    T1 = 2800,
    END = T1 + 3400;
  const sb = $("sb"),
    sg = $("sg"),
    lift = $("lift"),
    arm = $("arm"),
    jm = $("jm"),
    hearts = $("hearts"),
    scene = $("scene");
  const draws = [...lift.querySelectorAll(".draw")];
  const pad = (n) => String(n).padStart(2, "0");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (k) => 1 - (1 - k) ** 3;
  const back = (k) => {
    const c = 1.7;
    return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
  };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  let playing = false;
  const progress = () => clamp(1 - (target - new Date()) / 86400000 / SPAN);
  const render = (t, p) => {
    // walking (t < T1) or resting at progress p (t === null)
    const k = t === null ? p : ease(seg(t, 0, T1));
    const D = D0 * (1 - k);
    const bob = t !== null && t < T1 ? Math.abs(Math.sin(t / 190)) * 2.4 : 0;
    const bob2 =
      t !== null && t < T1 ? Math.abs(Math.sin(t / 190 + 1.2)) * 2.4 : 0;
    sb.setAttribute("transform", "translate(" + (60 - D) + " " + -bob + ")");
    sg.setAttribute("transform", "translate(" + (122 + D) + " " + -bob2 + ")");
    const tt = t === null ? -1 : t;
    const swap = seg(tt, T1, T1 + 500);
    sb.style.opacity = sg.style.opacity = 1 - swap;
    lift.setAttribute("opacity", swap);
    draws.forEach((g) =>
      g.style.setProperty("--d", 1 - ease(seg(tt, T1, T1 + 1600))),
    );
    const ka = seg(tt, T1 + 1400, T1 + 2150);
    arm.style.opacity = ka > 0 ? 1 : 0;
    arm.style.transform = "rotate(" + 120 * (1 - back(ka)) + "deg)";
    const kj = seg(tt, T1 + 2250, T1 + 2950);
    jm.setAttribute("opacity", clamp(kj * 1.6));
    jm.style.transform = "scale(" + (0.6 + 0.4 * back(kj)) + ")";
    const kh = seg(tt, T1 + 2500, T1 + 3400);
    hearts.setAttribute("opacity", kh > 0 ? Math.sin(kh * Math.PI) : 0);
    hearts.setAttribute("transform", "translate(0 " + -16 * kh + ")");
  };
  const married = () => target - new Date() <= 0;
  const rest = () => {
    if (married()) render(END - 400, 1);
    else render(null, progress());
  };
  const play = () => {
    if (playing) return;
    playing = true;
    const t0 = performance.now();
    const step = (now) => {
      const t = now - t0;
      render(Math.min(t, END), 1);
      if (t < END) {
        requestAnimationFrame(step);
        return;
      }
      setTimeout(() => {
        if (married()) {
          playing = false;
          return;
        }
        scene.style.transition = "opacity .5s";
        scene.style.opacity = 0;
        setTimeout(() => {
          rest();
          scene.style.opacity = 1;
          playing = false;
        }, 520);
      }, 2600);
    };
    requestAnimationFrame(step);
  };
  $("play").addEventListener("click", play);
  const tick = () => {
    const ms = Math.max(0, target - new Date());
    const days = ms / 86400000;
    $("cd-d").textContent = Math.floor(days);
    $("cd-h").textContent = pad(Math.floor(ms / 3600000) % 24);
    $("cd-m").textContent = pad(Math.floor(ms / 60000) % 60);
    $("cd-s").textContent = pad(Math.floor(ms / 1000) % 60);
    $("cd-note").textContent =
      ms === 0
        ? "Hand in hand, at last"
        : days < 14
          ? "Almost there, just a few steps apart"
          : "Every day brings us one step closer";
  };
  rest();
  tick();
  setInterval(tick, 1000);
  setInterval(() => {
    if (!playing) rest();
  }, 60000);
  let seen = false;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const watch = new IntersectionObserver(
    (es) => {
      if (es[0].isIntersecting && started && !seen && !still) {
        seen = true;
        setTimeout(play, 400);
      }
    },
    { threshold: 0.5 },
  );
  watch.observe(scene);

  /* program timeline: draws in when it comes into view; tap a step to open it */
  const tl = $("tl"),
    stepsLi = [...tl.querySelectorAll("li")];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !calm) {
    tl.classList.add("pre");
    const tlo = new IntersectionObserver(
      (es) => {
        if (
          es[0].isIntersecting &&
          !document.body.classList.contains("sealed")
        ) {
          tl.classList.remove("pre");
          tlo.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    tlo.observe(tl);
  }
  const placeLine = () => {
    const n = tl.querySelector(".node").getBoundingClientRect(),
      t = tl.getBoundingClientRect();
    if (n.width)
      tl.style.setProperty("--lx", n.left - t.left + n.width / 2 - 0.5 + "px");
  };
  placeLine();
  const tro = new ResizeObserver(placeLine);
  tro.observe(tl);
  stepsLi.forEach((li) =>
    li.querySelector(".step").addEventListener("click", () => {
      const open = !li.classList.contains("on");
      stepsLi.forEach((o) => {
        o.classList.remove("on");
        o.querySelector(".step").setAttribute("aria-expanded", "false");
      });
      if (open) {
        li.classList.add("on");
        li.querySelector(".step").setAttribute("aria-expanded", "true");
      }
    }),
  );
  const markNow = () => {
    const n = new Date();
    if (
      n.getFullYear() !== target.getFullYear() ||
      n.getMonth() !== target.getMonth() ||
      n.getDate() !== target.getDate()
    )
      return;
    const mins = n.getHours() * 60 + n.getMinutes();
    let cur = null;
    stepsLi.forEach((li) => {
      const [a, b] = li.dataset.t.split(":").map(Number);
      if (mins >= a * 60 + b) cur = li;
    });
    stepsLi.forEach((li) => li.classList.toggle("now", li === cur));
  };
  markNow();
  setInterval(markNow, 60000);

  /* page dots */
  const links = [...document.querySelectorAll(".dots a")];
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (e.isIntersecting)
          links.forEach((a) =>
            a.classList.toggle("on", a.hash === "#" + e.target.id),
          );
      });
    },
    { rootMargin: "-45% 0px -45% 0px" },
  );
  document.querySelectorAll("main section").forEach((s) => io.observe(s));

  /* RSVP */
  const select = $("r-count");
  // the picklist takes the same look as the name field
  const look = getComputedStyle($("r-name"));
  [
    "display",
    "boxSizing",
    "width",
    "margin",
    "padding",
    "font",
    "color",
    "background",
    "borderTop",
    "borderRight",
    "borderBottom",
    "borderLeft",
    "borderRadius",
  ].forEach((p) => {
    select.style[p] = look[p];
  });

  const attending = () => $("r-yes").checked;
  const guestLabel = (n) => n + (n === 1 ? " guest" : " guests");
  const setOptions = (max, chosen) => {
    select.replaceChildren(
      ...Array.from(
        { length: max },
        (_, i) => new Option(guestLabel(i + 1), i + 1),
      ),
    );
    select.value = String(Math.min(max, Math.max(1, chosen || 1)));
  };
  const showCount = () => {
    $("r-count-wrap").hidden = !attending();
  };

  const message = () => {
    const lines = [
      "RSVP · Katb Kitab of Adnan & Wafaa · 10 July 2027",
      "Name: " + $("r-name").value.trim(),
      attending()
        ? "Joyfully accepts · " + guestLabel(Number(select.value))
        : "Regretfully declines",
    ];
    const msg = $("r-msg").value.trim();
    if (msg) lines.push("", "Message for the newlyweds:", msg);
    return lines.join("\n");
  };
  const refresh = () => {
    const num = CONFIG.whatsapp.replace(/\D/g, "");
    $("r-send").href =
      !CONFIG.rsvpEndpoint && num
        ? "https://wa.me/" + num + "?text=" + encodeURIComponent(message())
        : "#rsvp";
  };
  document
    .querySelectorAll("input[name=att]")
    .forEach((r) => r.addEventListener("change", showCount));
  ["input", "change"].forEach((ev) => $("rf").addEventListener(ev, refresh));
  $("rf").addEventListener("submit", (e) => e.preventDefault());

  /* personal link: https://site/?i=TOKEN */
  const token = new URLSearchParams(location.search).get("i");
  const ERRORS = {
    invalid_link: "This invitation link is not valid",
    closed: "Replies are now closed",
    invalid_guest_count: "Please choose the number of guests again",
    message_too_long: "Your message is too long",
  };
  const FAILED = "Something went wrong, please try again";
  let guest = null,
    loadError = "",
    sending = false;

  const loadInvite = async () => {
    if (!token) {
      loadError = "Please open the personal link you received";
      return;
    }
    loadError = "Loading your invitation…";
    try {
      const url =
        CONFIG.rsvpEndpoint.replace(/rsvp$/, "invite") +
        "?i=" +
        encodeURIComponent(token);
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      guest = data;
      loadError = "";
      $("r-name").value = guest.name;
      $("r-name").readOnly = true;
      const prev = guest.response;
      setOptions(guest.maxGuests, prev && prev.guests);
      if (prev) {
        $(prev.attending ? "r-yes" : "r-no").checked = true;
        $("r-msg").value = prev.message;
        $("r-err").textContent = "We have your reply, you can update it here";
      }
      if (guest.closed) $("r-err").textContent = ERRORS.closed;
      showCount();
    } catch (err) {
      loadError = ERRORS[err.message] || FAILED;
      $("r-err").textContent = loadError;
    }
  };

  const sendToBackend = async () => {
    sending = true;
    $("r-err").textContent = "Sending…";
    try {
      const res = await fetch(CONFIG.rsvpEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          attending: attending(),
          guests: attending() ? Number(select.value) : 0,
          message: $("r-msg").value.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      $("r-err").textContent = "Thank you, your reply has been received";
    } catch (err) {
      $("r-err").textContent = ERRORS[err.message] || FAILED;
    } finally {
      sending = false;
    }
  };

  $("r-send").addEventListener("click", (e) => {
    refresh();
    if (CONFIG.rsvpEndpoint) {
      e.preventDefault();
      if (!guest) {
        $("r-err").textContent = loadError || FAILED;
        if (token && loadError === FAILED) loadInvite();
        return;
      }
      if (guest.closed) {
        $("r-err").textContent = ERRORS.closed;
        return;
      }
      if (!sending) sendToBackend();
      return;
    }
    if (!$("r-name").value.trim()) {
      e.preventDefault();
      $("r-err").textContent = "Please add your name";
      $("r-name").focus();
      return;
    }
    if (!CONFIG.whatsapp) {
      e.preventDefault();
      $("r-err").textContent = "RSVP replies open soon";
      return;
    }
    $("r-err").textContent = "";
  });
  if (CONFIG.rsvpEndpoint) loadInvite();
  refresh();

  /* gift */
  if (CONFIG.whishName) $("w-name").textContent = CONFIG.whishName;
  if (CONFIG.whishNumber) $("w-num").textContent = CONFIG.whishNumber;
  $("w-copy").addEventListener("click", async () => {
    if (!CONFIG.whishNumber) {
      $("w-done").textContent = "Number coming soon";
      return;
    }
    try {
      await navigator.clipboard.writeText(CONFIG.whishNumber);
      $("w-done").textContent = "Copied";
    } catch (err) {
      $("w-done").textContent = "Press and hold the number to copy it";
    }
  });
})();
