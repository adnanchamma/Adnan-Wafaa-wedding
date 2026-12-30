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

  /* countdown: a line sketch; the couple stand closer as the day nears, and the animation shows the wedding: they meet, he lifts her, she raises her bouquet, Just Married */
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
  // plays the story "times" times in a row, then stays at rest
  const play = (times) => {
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
        // after the wedding day the last run stays on the final picture
        if (married() && times === 1) {
          playing = false;
          return;
        }
        scene.style.transition = "opacity .5s";
        scene.style.opacity = 0;
        setTimeout(() => {
          rest();
          scene.style.opacity = 1;
          playing = false;
          if (times > 1) setTimeout(() => play(times - 1), 700);
        }, 520);
      }, 2600);
    };
    requestAnimationFrame(step);
  };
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
          : "Every day brings us one step closer to forever";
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
        setTimeout(() => play(3), 400);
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

  /* language of the RSVP and gift blocks: English comes from index.html, Arabic from here */
  const AR = {
    due: "يرجى الردّ قبل ١ حزيران",
    rsvpTitle: "تأكيد الحضور",
    rsvpLede: "واتركوا بضع كلمات للعروسين",
    dear: "حضرة",
    namePh: "الاسم الكامل",
    attend: "هل ستحضرون؟",
    yes: "يسعدنا الحضور",
    no: "نعتذر عن الحضور",
    count: "اختاروا عدد الحاضرين",
    msg: "رسالتكم لعدنان ووفاء",
    msgPh: "أمنياتكم…",
    send: "إرسال الردّ",
    gifts: "الهدايا",
    giftTitle: "حضوركم هو هديّتنا",
    giftLede:
      "كلّ ما نتمنّاه هو أن تكونوا معنا. وإن رغبتم بتقديم هديّة، يمكنكم إرسالها عبر Whish Money.",
    account: "حساب Whish",
    copy: "نسخ الرقم",
  };
  const TEXT = {
    en: {
      thanks: "Thank you",
      received: "Your reply has been received",
      change: "Change my reply",
      there: "See you there",
      missed: "You will be missed",
      invalid_link:
        "An error occurred, please contact the person who sent you the link",
      closed: "Replies are now closed",
      invalid_guest_count: "Please choose the number of guests again",
      message_too_long: "Your message is too long",
      failed: "Something went wrong, please try again",
      noToken: "Please open the personal link you received",
      loading: "Loading your invitation…",
      sending: "Sending…",
      addName: "Please add your name",
      soon: "RSVP replies open soon",
      numberSoon: "Number coming soon",
      copied: "Copied",
      hold: "Press and hold the number to copy it",
    },
    ar: {
      thanks: "شكرًا لكم",
      received: "وصلنا ردّكم",
      change: "تعديل الردّ",
      there: "نراكم هناك",
      missed: "سنفتقدكم",
      invalid_link: "حدث خطأ، يرجى التواصل مع الشخص الذي أرسل لكم الرابط",
      closed: "انتهت مهلة الردّ",
      invalid_guest_count: "يرجى اختيار عدد الحاضرين من جديد",
      message_too_long: "الرسالة طويلة جدًا",
      failed: "حدث خطأ، يرجى المحاولة مجددًا",
      noToken: "يرجى فتح الرابط الشخصي الذي وصلكم",
      loading: "جارٍ تحميل دعوتكم…",
      sending: "جارٍ الإرسال…",
      addName: "يرجى كتابة الاسم",
      soon: "يُفتح باب الردّ قريبًا",
      numberSoon: "الرقم قريبًا",
      copied: "تمّ النسخ",
      hold: "اضغطوا مطوّلًا على الرقم لنسخه",
    },
  };
  let lang = "en";
  try {
    if (localStorage.getItem("lang") === "ar") lang = "ar";
  } catch (e) {}
  const t = (key) => TEXT[lang][key];
  // status lines remember their key, so they follow the toggle
  const say = (id, key) => {
    $(id).dataset.key = key;
    $(id).textContent = key ? t(key) : "";
  };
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
  const guestLabel = (n) => {
    if (lang === "en") return n + (n === 1 ? " guest" : " guests");
    if (n === 1) return "شخص واحد";
    if (n === 2) return "شخصان";
    return n + (n <= 10 ? " أشخاص" : " شخصًا");
  };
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
  let guest = null,
    loadError = "",
    sending = false;

  const loadInvite = async () => {
    if (!token) {
      loadError = "noToken";
      return;
    }
    loadError = "loading";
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
      }
      if (guest.closed) say("r-err", "closed");
      showCount();
      // already replied: show the confirmation card instead of the form
      if (prev) {
        fillRecap();
        // once replies are closed, the answer can no longer be changed
        if (guest.closed) thanks.querySelector("button").style.display = "none";
        showThanks(true);
      }
    } catch (err) {
      loadError = TEXT.en[err.message] ? err.message : "failed";
      // an unknown link is only reported when the guest presses send
      if (loadError !== "invalid_link") say("r-err", loadError);
    }
  };

  /* confirmation card shown in place of the form once the reply is saved */
  const thanks = document.createElement("div");
  thanks.setAttribute("role", "status");
  thanks.tabIndex = -1;
  thanks.style.cssText =
    "display:none;margin:18px 0 0;padding:28px 18px;border:1px solid var(--dgold);text-align:center;outline:none";
  thanks.innerHTML =
    '<svg width="72" height="72" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:0 auto;color:var(--dgold)"><circle cx="36" cy="36" r="33"/><path d="M22 37l10 10 19-21"/></svg>' +
    '<h3 class="title" style="margin:14px 0 6px"></h3>' +
    '<p class="lede"></p>' +
    '<p data-recap style="margin:8px 0 18px;font-size:19px"></p>' +
    '<button type="button" class="btn"></button>';
  $("rf").after(thanks);
  const fine = document.querySelector("#rsvp .fine");

  const showThanks = (show) => {
    $("rf").style.display = show ? "none" : "";
    if (fine) fine.style.display = show ? "none" : "";
    thanks.style.display = show ? "block" : "none";
  };
  const fillRecap = () => {
    thanks.querySelector("[data-recap]").textContent = attending()
      ? t("there") + " · " + guestLabel(Number(select.value))
      : t("missed");
  };
  const celebrate = () => {
    fillRecap();
    say("r-err", "");
    showThanks(true);
    thanks.focus({ preventScroll: true });
    thanks.scrollIntoView({ block: "center", behavior: "smooth" });
    if (
      thanks.animate &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      thanks.animate(
        [
          { opacity: 0, transform: "scale(.85)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 500, easing: "cubic-bezier(.2,1.4,.4,1)" },
      );
    }
  };
  thanks.querySelector("button").addEventListener("click", () => {
    showThanks(false);
  });

  const setBusy = (busy) => {
    sending = busy;
    const btn = $("r-send");
    btn.setAttribute("aria-disabled", String(busy));
    btn.style.opacity = busy ? "0.5" : "";
    btn.style.pointerEvents = busy ? "none" : "";
  };

  const sendToBackend = async () => {
    setBusy(true);
    say("r-err", "sending");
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
      celebrate();
    } catch (err) {
      say("r-err", TEXT.en[err.message] ? err.message : "failed");
    } finally {
      setBusy(false);
    }
  };

  $("r-send").addEventListener("click", (e) => {
    refresh();
    if (CONFIG.rsvpEndpoint) {
      e.preventDefault();
      if (!guest) {
        say("r-err", loadError || "failed");
        if (token && loadError === "failed") loadInvite();
        return;
      }
      if (guest.closed) {
        say("r-err", "closed");
        return;
      }
      if (!sending) sendToBackend();
      return;
    }
    if (!$("r-name").value.trim()) {
      e.preventDefault();
      say("r-err", "addName");
      $("r-name").focus();
      return;
    }
    if (!CONFIG.whatsapp) {
      e.preventDefault();
      say("r-err", "soon");
      return;
    }
    say("r-err", "");
  });

  /* EN / AR toggle, added to both blocks */
  // swaps an element's own text (icons and fields inside it are left alone)
  const translated = [
    ["#rsvp .label", "due"],
    ["#rsvp .title", "rsvpTitle"],
    ["#rsvp .lede", "rsvpLede"],
    ['label[for="r-name"]', "dear"],
    ["#rf legend", "attend"],
    ["#r-yes", "yes", true],
    ["#r-no", "no", true],
    ['label[for="r-count"]', "count"],
    ['label[for="r-msg"]', "msg"],
    ["#r-send", "send"],
    ["#gift .label", "gifts"],
    ["#gift .title", "giftTitle"],
    ["#gift .lede", "giftLede"],
    ["#gift .tag .label", "account"],
    ["#w-copy", "copy"],
  ]
    .map(([selector, key, useParent]) => {
      let el = document.querySelector(selector);
      if (useParent) el = el && el.parentNode;
      const node =
        el &&
        [...el.childNodes].find(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        );
      return node && { node, key, en: node.textContent };
    })
    .filter(Boolean);

  const cards = [...document.querySelectorAll("#rsvp .card, #gift .card")];
  const toggles = cards.map((card) => {
    const box = document.createElement("div");
    box.className = "lang";
    box.dir = "ltr";
    box.innerHTML =
      '<button type="button" data-lang="en">EN</button><button type="button" data-lang="ar" lang="ar">العربية</button>';
    box.addEventListener("click", (e) => {
      const chosen = e.target.dataset.lang;
      if (chosen) setLang(chosen);
    });
    card.prepend(box);
    return box;
  });

  const setLang = (next) => {
    lang = next;
    try {
      localStorage.setItem("lang", lang);
    } catch (e) {}
    cards.forEach((card) => {
      card.dir = lang === "ar" ? "rtl" : "ltr";
      card.lang = lang;
    });
    toggles.forEach((box) =>
      box
        .querySelectorAll("button")
        .forEach((btn) =>
          btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang)),
        ),
    );
    translated.forEach(({ node, key, en }) => {
      node.textContent = lang === "ar" ? AR[key] : en;
    });
    $("r-name").placeholder = lang === "ar" ? AR.namePh : "Full name";
    $("r-msg").placeholder = lang === "ar" ? AR.msgPh : "Your wishes…";
    $("w-num").dir = "ltr";
    thanks.querySelector(".title").textContent = t("thanks");
    thanks.querySelector(".lede").textContent = t("received");
    thanks.querySelector("button").textContent = t("change");
    [...select.options].forEach((o) => (o.text = guestLabel(Number(o.value))));
    fillRecap();
    ["r-err", "w-done"].forEach((id) => {
      const key = $(id).dataset.key;
      if (key) $(id).textContent = t(key);
    });
  };
  setLang(lang);

  if (CONFIG.rsvpEndpoint) loadInvite();
  refresh();

  /* gift */
  if (CONFIG.whishName && $("w-name"))
    $("w-name").textContent = CONFIG.whishName;
  if (CONFIG.whishNumber) $("w-num").textContent = CONFIG.whishNumber;
  $("w-copy").addEventListener("click", async () => {
    if (!CONFIG.whishNumber) {
      say("w-done", "numberSoon");
      return;
    }
    try {
      await navigator.clipboard.writeText(CONFIG.whishNumber);
      say("w-done", "copied");
    } catch (err) {
      say("w-done", "hold");
    }
  });
})();
