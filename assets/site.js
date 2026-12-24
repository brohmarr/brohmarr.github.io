// Theme switch, the room animation and the profile summary for brohmarr.github.io

(function () {
  "use strict";

  var root = document.documentElement;
  var strings = JSON.parse(document.getElementById("strings").textContent);
  var base = root.getAttribute("data-root") || "";

  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked: the choice lasts until the page closes */ }
  }

  // ------------------------------------------------------------ theme switch
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  var themeButton = document.getElementById("theme-switch");
  var onTheme = [];

  function activeTheme() {
    var set = root.getAttribute("data-theme");
    if (set === "dark" || set === "light") return set;
    return media.matches ? "dark" : "light";
  }

  function showTheme() {
    var theme = activeTheme();
    root.setAttribute("data-active-theme", theme);
    if (themeButton) {
      themeButton.setAttribute("aria-label", theme === "dark" ? strings.toLight : strings.toDark);
      themeButton.title = themeButton.getAttribute("aria-label");
    }
    onTheme.forEach(function (fn) { fn(theme); });
  }

  if (themeButton) {
    themeButton.hidden = false; // the switch needs this script, so it only appears with it
    themeButton.addEventListener("click", function () {
      var next = activeTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      save("theme", next);
      showTheme();
    });
  }
  if (media.addEventListener) media.addEventListener("change", showTheme);
  // Keep everything in step with the theme on screen, whatever changed it.
  if (window.MutationObserver) {
    new MutationObserver(showTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  }

  // ------------------------------------------------------------ language
  var langLink = document.getElementById("lang-switch");
  if (langLink) {
    langLink.addEventListener("click", function () { save("lang", langLink.getAttribute("data-lang")); });
  }

  // ------------------------------------------------------------ the room
  // A 130 x 80 pixel scene, drawn from frame sheets at a whole-number scale.
  // Every room: the lake's water lapping (4 frames, one every 500 ms) and
  // steam from the mug (8 frames, 1/3 s).
  // Night: rain splashing on the lake (24 frames) and rain (4 frames), both
  // 1/6 s. Morning: cherry blossom petals (32 frames, 250 ms).
  // Christmas, from 1 November to 1 January (the visitor's own date): the
  // decorated room, snow instead of the rain and the petals (32 frames,
  // 250 ms; lighter by day, thicker at night) and, at night only, the string
  // of lights taking turns (2 frames, 4/3 s); by day the lights are off.
  // Every layer lines up again every 8 seconds.
  // Still when reduce motion is on: one frame with every layer in it.
  var scene = document.querySelector(".scene");
  var motionButton = document.getElementById("motion-switch");
  var W = 130, H = 80, MAX_SCALE = 4;

  // Frames per second of each kind of layer, as exact fractions of 8 s.
  var RATE = { water: 2, splash: 6, rain: 6, petals: 4, snow: 4, steam: 3, lights: 0.75 };

  function isChristmas(date) {
    var month = date.getMonth(); // 0 = January
    return month === 10 || month === 11 || (month === 0 && date.getDate() === 1);
  }

  function startRoom() {
    var still = scene.querySelector(".scene-still");
    var canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var christmas = isChristmas(new Date());
    var names = ["water", "steam"].concat(christmas
      ? ["xmas-night", "xmas-morning", "xmas-snow-night", "xmas-snow-day", "xmas-lights"]
      : ["night", "morning", "splashes", "rain", "petals", "edge-night"]);
    var art = {};
    var loaded = names.map(function (name) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { art[name] = img; resolve(); };
        img.onerror = reject;
        img.src = base + "assets/img/room/" + name + ".png";
      });
    });

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    var saved = load("motion");
    var paused = saved ? saved === "paused" : reduce.matches;
    var scale = 0, wide = W, offset = 0, elapsed = 0, last = null, shown = "";

    function fit() {
      var room = scene.clientWidth;
      if (!room) return;
      scale = 1;
      // Up to 2 pixels may be cut from each side to reach the next whole step.
      for (var s = MAX_SCALE; s >= 1; s--) { if ((W - 4) * s <= room) { scale = s; break; } }
      wide = Math.max(W - 4, Math.ceil(room / scale));
      offset = Math.round((wide - W) / 2);
      canvas.width = wide;
      canvas.style.width = wide * scale + "px";
      canvas.style.height = H * scale + "px";
      canvas.style.marginLeft = (room - wide * scale) / 2 + "px";
      draw();
    }

    function frameOf(rate) { return Math.floor(elapsed * rate / 1000); }

    // One moving layer: a sheet of 130 x 80 frames side by side.
    function layer(sheet, rate) {
      var frames = sheet.width / W;
      var frame = frameOf(rate) % frames;
      ctx.drawImage(sheet, frame * W, 0, W, H, offset, 0, W, H);
    }

    function draw() {
      var night = activeTheme() === "dark";
      var key = (christmas ? "xmas-" : "") + (night ? "night" : "morning");
      var bg = art[key];
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, wide, H);
      if (offset > 0) {
        // Wider than the picture: carry the wall and the desk on to the edges,
        // and let the lamp's glow reach past the left edge as the wider rooms do.
        ctx.drawImage(bg, W - 1, 0, 1, H, 0, 0, offset, H);
        ctx.drawImage(bg, W - 1, 0, 1, H, offset + W, 0, wide - offset - W, H);
        var edge = art["edge-" + key];
        if (edge) ctx.drawImage(edge, offset - edge.width, 0);
      }
      ctx.drawImage(bg, offset, 0);
      // Laid in order: water first, steam and the lights on top.
      layer(art.water, RATE.water);
      if (christmas) layer(art[night ? "xmas-snow-night" : "xmas-snow-day"], RATE.snow);
      else if (night) { layer(art.splashes, RATE.splash); layer(art.rain, RATE.rain); }
      else layer(art.petals, RATE.petals);
      layer(art.steam, RATE.steam);
      // The lights take turns at night only; by day they are off, drawn into the background.
      if (christmas && night) layer(art["xmas-lights"], RATE.lights);
    }

    // Redraw only when some layer moves on to its next frame.
    function step() {
      return [2, 3, 4, 6, 0.75].map(frameOf).join();
    }

    function tick(now) {
      if (paused) { last = null; return; }
      if (last !== null) elapsed += Math.min(now - last, 1000);
      last = now;
      var current = step();
      if (current !== shown) { shown = current; draw(); }
      requestAnimationFrame(tick);
    }

    function showMotion() {
      if (!motionButton) return;
      motionButton.setAttribute("data-state", paused ? "paused" : "playing");
      motionButton.querySelector(".label").textContent = paused ? strings.play : strings.pause;
      motionButton.setAttribute("aria-label", paused ? strings.playLong : strings.pauseLong);
    }

    function describe(theme) {
      var night = theme === "dark";
      canvas.setAttribute("aria-label", christmas
        ? (night ? strings.altXmasNight : strings.altXmasMorning)
        : (night ? strings.altNight : strings.altMorning));
    }

    Promise.all(loaded).then(function () {
      if (still) still.hidden = true;
      scene.appendChild(canvas);
      describe(activeTheme());
      fit();
      onTheme.push(function (theme) { describe(theme); draw(); });
      window.addEventListener("resize", fit);
      if (motionButton) {
        motionButton.hidden = false;
        motionButton.addEventListener("click", function () {
          paused = !paused;
          save("motion", paused ? "paused" : "playing");
          showMotion();
          if (!paused) requestAnimationFrame(tick);
        });
      }
      reduce.addEventListener && reduce.addEventListener("change", function (e) {
        if (load("motion")) return; // a choice made with the button wins
        paused = e.matches;
        showMotion();
        if (!paused) requestAnimationFrame(tick);
      });
      showMotion();
      if (!paused) requestAnimationFrame(tick);
    }).catch(function () { /* the still picture stays */ });
  }

  if (scene) startRoom();
  showTheme();

  // ------------------------------------------------------------ photo
  // It comes from GitHub. If it can't load, the name block goes on without it.
  var photo = document.getElementById("photo");
  function dropPhoto() {
    photo.hidden = true;
    photo.parentNode.classList.add("no-photo");
  }
  if (photo) {
    if (photo.complete && !photo.naturalWidth) dropPhoto();
    else photo.addEventListener("error", dropPhoto);
  }

  // ------------------------------------------------------------ profile summary
  var bio = document.getElementById("bio");
  var stats = document.getElementById("stats");
  var pinnedBlock = document.getElementById("pinned-block");
  if (!stats && !pinnedBlock) return;
  var numbers = new Intl.NumberFormat(strings.locale);

  function getJSON(path) {
    return fetch(base + path, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    });
  }

  function safeURL(value) {
    try {
      var url = new URL(value, location.href);
      return url.protocol === "https:" ? url.href : null;
    } catch (e) { return null; }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // "{n}" in a string becomes the number in bold.
  function stat(template, value) {
    var item = el("li");
    var parts = template.split("{n}");
    item.appendChild(document.createTextNode(parts[0]));
    item.appendChild(el("strong", null, value));
    item.appendChild(document.createTextNode(parts[1] || ""));
    return item;
  }

  function isCount(n) { return typeof n === "number" && isFinite(n) && n >= 0; }

  var wantDescriptions = strings.descriptions
    ? getJSON(strings.descriptions).catch(function () { return {}; })
    : Promise.resolve({});

  var wantBio = strings.bio
    ? getJSON(strings.bio).catch(function () { return {}; })
    : Promise.resolve({});

  // Two bios count as the same when only spaces, capitals or the last period differ.
  function plain(text) { return String(text || "").trim().replace(/\s+/g, " ").replace(/\.$/, "").toLowerCase(); }

  Promise.all([getJSON("data/profile.json"), wantDescriptions, wantBio]).then(function (results) {
    var data = results[0] || {};
    var descriptions = results[1] || {};
    var translation = results[2] || {};

    // The translation shows only while it belongs to the bio that's on GitHub.
    if (bio && data.bio) {
      bio.textContent = translation.pt && plain(translation.github) === plain(data.bio) ? translation.pt : data.bio;
      bio.hidden = false;
    }

    var s = data.stats || {};
    var items = [];
    if (isCount(s.repositories)) items.push(stat(s.repositories === 1 ? strings.repo : strings.repos, numbers.format(s.repositories)));
    if (isCount(s.stars)) items.push(stat(s.stars === 1 ? strings.star : strings.stars, numbers.format(s.stars)));
    if (isCount(s.since) && s.since > 2000) items.push(stat(strings.since, String(s.since)));
    if (stats && items.length) {
      items.forEach(function (i) { stats.appendChild(i); });
      stats.hidden = false;
    }

    var list = document.getElementById("pinned");
    var rows = (data.pinned || []).map(function (repo) {
      var url = safeURL(repo.url);
      if (!url || !repo.name) return null;
      var item = el("li");
      var link = el("a", null, repo.name);
      link.href = url;
      item.appendChild(link);
      var description = descriptions[repo.name] || repo.description;
      if (description) item.appendChild(el("span", "desc", description));
      return item;
    }).filter(Boolean);
    if (pinnedBlock && rows.length) {
      rows.forEach(function (r) { list.appendChild(r); });
      pinnedBlock.hidden = false;
    }
  }).catch(function () { /* no summary yet: the card still links to the profile */ });
})();
