/* Website behaviour. To change words, edit content.js instead of this file. */
(function () {
  "use strict";

  var S = window.SITE;
  var LANG_KEY = "anaemia-site-language";
  var lang = readLang();
  var plate = {};                                  // chosen item per group, e.g. { grain: "ragi" }
  var quiz = { index: 0, picked: null, score: 0, done: false };
  var group = 0;                                   // survey group shown as 100 people
  var have = { rice: true, pulses: true };         // ticked items in the ration guide
  var guesses = {};                                // true/false guess for each myth
  var sort = newSort();                            // "with the meal, or later?" game
  var timer = null;                                // class timer: { step, left, end, paused }

  function newSort() { return { index: 0, score: 0, last: null, placed: { meal: [], later: [] } }; }
  function $(id) { return document.getElementById(id); }
  function t(item) { return item[lang] || item.en; }
  function other(item) { return lang === "kn" ? item.en : item.kn; }
  function otherLang() { return lang === "kn" ? "en" : "kn"; }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function tx(item) { return esc(t(item)); }
  function fill(s, n, total) { return s.replace("{n}", n).replace("{total}", total); }

  /* ---------------------------- Language ---------------------------- */
  function readLang() {
    var saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch (e) { /* storage blocked */ }
    if (saved === "kn" || saved === "en") return saved;
    return S.settings.defaultLanguage === "en" ? "en" : "kn";
  }
  function setLang(next) {
    lang = next;
    try { localStorage.setItem(LANG_KEY, next); } catch (e) { /* storage blocked */ }
    renderAll();
  }

  /* ---------------------------- Drawings ---------------------------- */
  // Each food is drawn around the point 0,0 and fits in a 100 x 100 box.
  function dots(list, r, color) {
    return list.map(function (p) {
      return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + r + '" ry="' + (r * 0.78) + '" fill="' + color + '"/>';
    }).join("");
  }
  var SEEDS = [[-18, -14], [-4, -20], [12, -17], [22, -4], [-24, 2], [-9, -4], [6, -2], [17, 11], [-15, 15], [0, 13], [8, 23], [-6, 25]];
  function bowl(base, seed, r) {
    return '<circle r="44" fill="#aab2b0"/><circle r="40" fill="#e6eae8"/><circle r="35" fill="' + base + '"/>' + dots(SEEDS, r, seed);
  }
  function tumbler(top) {
    return '<circle r="36" fill="#97a09e"/><circle r="32" fill="#e6eae8"/><circle r="27" fill="' + top + '"/>' +
      '<path d="M-17 -10a20 20 0 0 1 14 -10" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>';
  }
  function leaf(x, y, turn, fillColor, vein) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')"><path d="M0 24C-17 8 -15 -14 0 -26C15 -14 17 8 0 24z" fill="' + fillColor +
      '"/><path d="M0 32V-18M0 8l-8 -9M0 8l8 -9M0 -3l-6 -7M0 -3l6 -7" fill="none" stroke="' + vein + '" stroke-width="2.5" stroke-linecap="round"/></g>';
  }
  function slice(x, y, r, rind, flesh, line) {
    var spokes = "";
    for (var a = 0; a < 360; a += 60) spokes += '<path d="M0 0V' + (-r + 6) + '" transform="rotate(' + a + ')" stroke="' + line + '" stroke-width="2.5"/>';
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" fill="' + rind + '"/><circle r="' + (r - 5) + '" fill="' + flesh + '"/>' + spokes + '</g>';
  }
  var ART = {
    ragi: function () { return '<ellipse cy="6" rx="42" ry="38" fill="#3d2318"/><ellipse cx="-1" cy="1" rx="40" ry="37" fill="#7b4a35"/><path d="M-24 -10c6 -13 18 -18 30 -16" fill="none" stroke="#a87660" stroke-width="6" stroke-linecap="round"/>'; },
    rice: function () { return '<path d="M-44 20C-40 -14 -20 -34 0 -34S40 -14 44 20C30 34 -30 34 -44 20z" fill="#fff" stroke="#cfc8b8" stroke-width="2.5"/>' + dots([[-20, 6], [-8, -12], [8, -18], [18, -2], [2, 4], [-28, 18], [-6, 20], [14, 17], [30, 14]], 5, "#dcd5c4"); },
    jowar: function () { return '<circle r="42" fill="#cdb78a"/><circle r="39" fill="#efe1bd"/>' + dots([[-16, -14], [12, -20], [20, 8], [-6, 8], [-22, 14], [6, 25]], 6, "#cba872"); },
    horsegram: function () { return bowl("#7d4a30", "#b97a55", 6); },
    masoor: function () { return bowl("#b8552a", "#e8925c", 5); },
    bengalgram: function () { return bowl("#7a4c1e", "#c48a46", 8); },
    amaranth: function () { return leaf(-20, 6, -38, "#3c6e35", "#c2435e") + leaf(20, 6, 38, "#8c2f4c", "#e58aa0") + leaf(0, -4, 0, "#2c6330", "#d2516c"); },
    tomato: function () { return slice(-15, -10, 26, "#b3261e", "#e0523f", "#f7c3b4") + slice(16, 13, 26, "#b3261e", "#e0523f", "#f7c3b4"); },
    beans: function () {
      return [[-24, -18], [-10, 8], [4, -10], [16, 20], [-26, 26], [26, -24]].map(function (p, i) {
        return '<path d="M' + (p[0] - 15) + ' ' + p[1] + 'q15 ' + (i % 2 ? 9 : -9) + ' 30 0" fill="none" stroke="' + (i % 2 ? "#5d9a3f" : "#3f7a33") + '" stroke-width="10" stroke-linecap="round"/>';
      }).join("");
    },
    lemon: function () { return slice(0, 0, 36, "#d9a514", "#f8e27a", "#fffbe0"); },
    amla: function () { return '<circle r="33" fill="#9fb84a"/><path d="M0 -33V33M-3 -33C-30 -16 -30 16 -3 33M3 -33C30 -16 30 16 3 33" fill="none" stroke="#7f9836" stroke-width="2.5"/><circle cy="-2" r="4" fill="#5d7324"/>'; },
    guava: function () { return '<circle r="36" fill="#7fa03e"/><circle r="31" fill="#f7ddc9"/><circle r="22" fill="#ea8f86"/>' + dots([[-9, -8], [5, -11], [11, 3], [-3, 4], [-11, 8], [4, 13]], 3, "#fbeeda"); },
    tea: function () { return tumbler("#c08250"); },
    coffee: function () { return tumbler("#6e422a"); },
    water: function () { return tumbler("#bfdde6"); },
    drop: function () { return '<path d="M0 -44C-20 -14 -34 0 -34 16a34 30 0 0 0 68 0C34 0 20 -14 0 -44z" fill="#a3211d"/><path d="M-19 16a19 17 0 0 0 13 16" fill="none" stroke="#f0a08f" stroke-width="6" stroke-linecap="round"/>'; }
  };
  function icon(name) {
    return '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + (ART[name] ? ART[name]() : "") + "</svg>";
  }

  // The plate is used on the home page and in the plate builder.
  var SPOTS = { grain: [100, 160, 1.15], pulse: [188, 98, 0.98], veg: [190, 208, 1], side: [348, 150, 1.05] };
  function plateSvg(chosen, label, lastGroup) {
    var out = '<svg viewBox="0 0 410 300" role="img" aria-label="' + esc(label) + '">' +
      '<circle cx="150" cy="150" r="146" fill="#aab2b0"/><circle cx="150" cy="150" r="141" fill="#eef1ef"/><circle cx="150" cy="150" r="126" fill="#d9dfdd"/>' +
      '<path d="M44 108A114 114 0 0 1 104 46" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>';
    Object.keys(SPOTS).forEach(function (g) {
      var p = SPOTS[g];
      out += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')">' +
        (chosen[g] ? "<g" + (g === lastGroup ? ' class="pop"' : "") + ">" + ART[chosen[g]]() + "</g>"
                   : '<circle r="38" fill="none" stroke="#7d8785" stroke-width="2.5" stroke-dasharray="7 7"/>') + "</g>";
    });
    return out + "</svg>";
  }

  function bloodSvg(cells, color, middle, plasma, label) {
    return '<figure><svg viewBox="0 0 160 160" aria-hidden="true"><rect width="160" height="160" rx="14" fill="' + plasma + '"/>' +
      cells.map(function (c) {
        return '<g transform="translate(' + c[0] + ' ' + c[1] + ') rotate(' + c[2] + ')"><ellipse rx="19" ry="16" fill="' + color + '"/><ellipse rx="8.5" ry="6.5" fill="' + middle + '"/></g>';
      }).join("") + "</svg><figcaption>" + label + "</figcaption></figure>";
  }

  var SKIN = "#b87950", LINE = "#4a2a1b";
  function face(eyes, mouth, extra) {
    return '<path d="M20 48C16 20 34 8 50 8s34 12 30 40v14H20z" fill="#2b1c14"/><circle cx="50" cy="52" r="27" fill="' + SKIN + '"/>' +
      '<path d="M24 46C30 28 42 26 50 26s20 2 26 20C66 38 58 34 50 34S34 38 24 46z" fill="#2b1c14"/>' +
      '<g fill="none" stroke="' + LINE + '" stroke-width="3" stroke-linecap="round">' + eyes + mouth + "</g>" + extra;
  }
  var OPEN_EYES = '<path d="M40 51v3M60 51v3"/>', SAD = '<path d="M43 68q7 -6 14 0"/>';
  function hand(skin, nail) {
    return '<path d="M26 92V56c0-5 7-5 7 0V30c0-6 9-6 9 0v-8c0-6 9-6 9 0v7c0-6 9-6 9 0v9c0-5 8-5 8 0v32c0 12-6 22-6 22z" fill="' + skin + '" stroke="' + LINE + '" stroke-width="2.5"/>' +
      '<path d="M42 30v22M51 29v23M60 38v14" stroke="' + LINE + '" stroke-width="2.5"/>' +
      '<g fill="' + nail + '" stroke="' + LINE + '" stroke-width="1"><rect x="34.5" y="29" width="6" height="8" rx="3"/><rect x="43.5" y="20.500" width="6" height="8" rx="3"/><rect x="52.5" y="27" width="6" height="8" rx="3"/><rect x="61.500" y="37" width="5.500" height="8" rx="2.500"/></g>';
  }
  var SIGN = {
    tired: face('<path d="M35 53q5 4 10 0M55 53q5 4 10 0"/>', '<path d="M44 67h12"/>', '<path d="M80 12h10l-10 12h10M70 2h6l-6 8h6" fill="none" stroke="#2c6330" stroke-width="3" stroke-linejoin="round"/>'),
    dizzy: face('<path d="M36 49l8 7M44 49l-8 7M56 49l8 7M64 49l-8 7"/>', SAD, '<path d="M22 14c14 -16 58 -14 58 0S34 24 34 14s32 -8 32 0" fill="none" stroke="#a3211d" stroke-width="3" stroke-linecap="round"/>'),
    headache: face('<path d="M35 50l9 4M65 50l-9 4"/>', SAD, '<path d="M88 14L76 30h9L73 46M12 14l12 16h-9l12 16" fill="none" stroke="#a3211d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'),
    cold: hand(SKIN, "#e5b89a") + '<path d="M84 12v24M74 18l20 12M94 18l-20 12M14 20v18M6 24.500l16 9M22 24.500l-16 9" stroke="#2f6f8a" stroke-width="3" stroke-linecap="round"/>',
    breath: face(OPEN_EYES, '<ellipse cx="50" cy="68" rx="6" ry="5" fill="#4a2a1b"/>', '<path d="M62 74q8 8 16 2t14 4M60 82q8 8 14 4t12 6" fill="none" stroke="#2f6f8a" stroke-width="3.500" stroke-linecap="round"/>'),
    pale: hand("#e6cbb4", "#ffffff"),
    lungs: '<path d="M44 34C24 32 12 58 14 82c10 6 26 2 30 -6zM56 34c20 -2 32 24 30 48c-10 6 -26 2 -30 -6z" fill="#d9786a"/><path d="M50 10v30M50 36l-14 14M50 36l14 14" fill="none" stroke="#4a2a1b" stroke-width="5" stroke-linecap="round"/><path d="M6 44l-2 14M94 44l2 14" stroke="#a3211d" stroke-width="4" stroke-linecap="round"/>',
    heart: '<path d="M50 88C16 62 8 46 10 32C13 12 40 10 50 30C60 10 87 12 90 32C92 46 84 62 50 88z" fill="#a3211d"/><path d="M14 48h20l7 -14 12 28 8 -14h25" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'
  };
  function signList(items) {
    return items.map(function (s) {
      return '<li><svg viewBox="0 0 100 100" aria-hidden="true">' + (SIGN[s.icon] || "") + "</svg>" + tx(s) + "</li>";
    }).join("");
  }

  /* ------------------------- Text and lists ------------------------- */
  function renderText() {
    document.documentElement.lang = lang;
    document.title = t(S.ui.pageTitle);
    Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function (el) {
      var path = el.getAttribute("data-t").split(".");
      el.textContent = t(S[path[0]][path[1]]);
    });
    $("langBtn").textContent = lang === "kn" ? "English" : "ಕನ್ನಡ";
    $("langBtn").lang = otherLang();
  }

  function renderLists() {
    var current = document.querySelector("#nav a[aria-current]");
    var currentHash = current ? current.getAttribute("href") : "#home";
    $("nav").setAttribute("aria-label", t(S.ui.navLabel));
    $("nav").innerHTML = Object.keys(S.nav).map(function (id) {
      return '<a href="#' + id + '"' + ("#" + id === currentHash ? ' aria-current="true"' : "") + ">" + tx(S.nav[id]) + "</a>";
    }).join("");

    $("heroArt").innerHTML = plateSvg({ grain: "ragi", pulse: "masoor", veg: "amaranth", side: "lemon" }, t(S.home.plateAlt));

    $("blood").innerHTML =
      bloodSvg([[26, 28, 10], [68, 22, -20], [112, 30, 15], [140, 64, 60], [92, 62, -10], [48, 66, 30], [20, 100, 0], [66, 106, -25], [110, 102, 20], [138, 134, -10], [88, 138, 10], [40, 138, 25]], "#a3211d", "#7d1613", "#f6dcd0", tx(S.what.healthy)) +
      bloodSvg([[36, 34, 10], [112, 42, -20], [66, 86, 20], [126, 112, 10], [40, 132, -15]], "#d98a7c", "#f0c4b8", "#f9ebe3", tx(S.what.low));

    $("commonSigns").innerHTML = signList(S.signs.common);
    $("severeSigns").innerHTML = signList(S.signs.severe);
    $("riskGroups").innerHTML = S.risk.groups.map(function (g) { return "<li>" + tx(g) + "</li>"; }).join("");

    $("chart").innerHTML = S.risk.chart.map(function (c, i) {
      return '<li><button type="button" data-group="' + i + '"><span class="row"><span>' + tx(c) + '</span><span class="val">' + c.value + '%</span></span><span class="bar"><span style="width:' + c.value + '%"></span></span></button></li>';
    }).join("");

    $("foodList").innerHTML = S.foods.list.map(function (f) {
      return "<li>" + icon(f.art) + "<div><h3>" + tx(f) + '</h3><div class="other" lang="' + otherLang() + '">' + esc(other(f)) +
        '</div><p class="iron"><b>' + esc(f.iron) + "</b> " + tx(S.foods.unit) + '</p></div><p class="idea">' + tx(f.idea) + "</p></li>";
    }).join("");

    $("have").innerHTML = S.ration.have.map(function (h) {
      return '<button type="button" data-have="' + h.id + '" aria-pressed="' + !!have[h.id] + '">' + icon(h.art) + tx(h) + "</button>";
    }).join("");
    $("rationRules").innerHTML = S.ration.rules.map(function (r) { return "<li>" + tx(r) + "</li>"; }).join("");

    $("lesson").innerHTML = S.school.plan.map(function (p) {
      return '<li><div class="min"><b>' + p.min + "</b>" + tx(S.school.minutes) + "</div><div><h3>" + tx(p.title) + "</h3><p>" + tx(p.text) +
        "</p>" + [p.link, p.link2].filter(Boolean).map(function (id) {
          return '<a href="#' + id + '">' + tx(S.school.open) + " " + tx(S.nav[id]) + "</a>";
        }).join("") + "</div></li>";
    }).join("");

    var a = S.about;
    $("aboutList").innerHTML = [
      [a.teamLabel, S.settings.team.map(esc).join("<br>")],
      [a.guideLabel, esc(S.settings.guide)],
      [a.collegeLabel, tx(a.college)],
      [a.deptLabel, tx(a.dept)],
      [a.courseLabel, tx(a.course)]
    ].map(function (r) { return "<div><dt>" + tx(r[0]) + "</dt><dd>" + r[1] + "</dd></div>"; }).join("");
    $("sourceList").innerHTML = a.sources.map(function (s) {
      return "<li>" + (s.url ? '<a href="' + esc(s.url) + '" rel="noopener">' + tx(s) + "</a>" : "<span>" + tx(s) + "</span>") + "</li>";
    }).join("");
  }

  /* ------------------------- Build your plate ------------------------ */
  function chosenItem(group) {
    return group.items.filter(function (i) { return i.id === plate[group.id]; })[0];
  }
  function renderPlateForm() {
    $("plateForm").innerHTML = S.plate.groups.map(function (g) {
      return "<fieldset><legend>" + tx(g) + '</legend><div class="opts">' + g.items.map(function (i) {
        return '<label class="opt"><input type="radio" name="' + g.id + '" value="' + i.id + '"' + (plate[g.id] === i.id ? " checked" : "") + "><span>" + icon(i.id) + tx(i) + "</span></label>";
      }).join("") + "</div></fieldset>";
    }).join("");
  }
  function renderPlate(lastGroup) {
    var p = S.plate, picked = [], missing = [], tags = {};
    p.groups.forEach(function (g) {
      var item = chosenItem(g);
      if (item) { picked.push(t(item)); if (item.tag) tags[item.tag] = t(item); }
      else missing.push(t(g));
    });
    $("plateArt").innerHTML = plateSvg(plate, picked.length ? t(p.onPlate) + " " + picked.join(", ") : t(p.empty), lastGroup);

    var html = "";
    if (tags.vitc) html += '<p class="msg msg-good">' + tx(p.vitc) + "</p>";
    if (tags.tea) html += '<p class="msg msg-wait">' + esc(tags.tea) + ": " + tx(p.tea) + "</p>";
    if (!picked.length) html += '<p class="msg msg-tip">' + tx(p.start) + "</p>";
    else if (missing.length) html += '<p class="msg msg-tip">' + tx(p.missing) + " " + esc(missing.join(", ")) + "</p>";
    else {
      var tip = tags.tea ? p.tryTea : !tags.vitc ? p.tryVitc : !tags.green ? p.tryGreen : !tags.ragi ? p.tryRagi : p.tryVariety;
      html += '<p class="msg msg-tip"><strong>' + tx(p.tryTitle) + "</strong> " + tx(tip) + "</p>";
    }
    $("plateFeedback").innerHTML = html;
  }

  /* ------------------------------- Quiz ------------------------------ */
  function renderQuiz() {
    var q = S.quiz, total = q.questions.length;
    if (quiz.done) {
      $("quizBox").innerHTML = '<h3 class="score" id="quizHead" tabindex="-1">' + esc(fill(t(q.score), quiz.score, total)) + "</h3><p>" + tx(q.scoreText) +
        '</p><button type="button" class="btn btn-main" data-act="retry">' + tx(q.retry) + "</button>";
      return;
    }
    var item = q.questions[quiz.index], answered = quiz.picked !== null;
    var html = '<div class="qbar"><span style="width:' + (quiz.index + (answered ? 1 : 0)) / total * 100 + '%"></span></div><p class="progress">' + esc(fill(t(q.progress), quiz.index + 1, total)) + '</p><h3 id="quizHead" tabindex="-1">' + tx(item.q) + "</h3>";
    item.options.forEach(function (o, i) {
      var cls = "", mark = "";
      if (answered && i === item.answer) { cls = " is-right"; mark = "<small>" + tx(q.rightMark) + "</small>"; }
      else if (answered && i === quiz.picked) { cls = " is-wrong"; mark = "<small>" + tx(q.wrongMark) + "</small>"; }
      html += '<button type="button" class="option' + cls + '" data-pick="' + i + '"' + (answered ? " disabled" : "") + "><span>" + tx(o) + "</span>" + mark + "</button>";
    });
    if (answered) {
      html += '<p class="why" id="quizWhy" tabindex="-1"><strong>' + tx(quiz.picked === item.answer ? q.right : q.wrong) + "</strong> " + tx(item.why) + "</p>" +
        '<button type="button" class="btn btn-main" data-act="next">' + tx(quiz.index + 1 < total ? q.next : q.finish) + "</button>";
    }
    $("quizBox").innerHTML = html;
  }
  function onQuizClick(e) {
    var b = e.target.closest("button");
    if (!b || b.disabled) return;
    var pick = b.getAttribute("data-pick"), act = b.getAttribute("data-act"), questions = S.quiz.questions;
    if (pick !== null) {
      quiz.picked = Number(pick);
      if (quiz.picked === questions[quiz.index].answer) quiz.score++;
    } else if (act === "next") {
      quiz.picked = null;
      if (quiz.index + 1 < questions.length) quiz.index++; else quiz.done = true;
    } else if (act === "retry") {
      quiz = { index: 0, picked: null, score: 0, done: false };
    }
    renderQuiz();
    // Move focus so that screen readers read the new text
    $(pick !== null ? "quizWhy" : "quizHead").focus({ preventScroll: pick !== null });
  }

  /* --------------------------- Iron slider --------------------------- */
  // Twelve cells are drawn once. The slider changes how many show, their colour and their oxygen.
  function buildVessel() {
    var spots = [[40, 40], [92, 92], [140, 34], [190, 82], [238, 40], [290, 96], [338, 36], [388, 80], [436, 38], [486, 94], [534, 44], [580, 88]];
    var order = [0, 7, 3, 10, 5, 1, 8, 4, 11, 2, 9, 6]; // spreads the first few cells out evenly
    var cells = spots.map(function (p, i) {
      var oxygen = [[-21, -13], [21, -11], [1, 24]].map(function (d, j) {
        return '<circle class="o2" data-min="' + (j * 3 + 1) + '" cx="' + d[0] + '" cy="' + d[1] + '" r="6" fill="#2f6f8a" stroke="#fff" stroke-width="1.5"/>';
      }).join("");
      return '<g class="cell" data-order="' + order.indexOf(i) + '" transform="translate(' + p[0] + " " + p[1] + ')"><ellipse rx="20" ry="17" fill="currentColor"/><ellipse rx="9" ry="7" fill="#000" fill-opacity=".2"/>' + oxygen + "</g>";
    }).join("");
    $("vessel").innerHTML = '<svg viewBox="0 0 600 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="600" height="130" fill="#f6dcd0"/><g class="stream">' +
      cells + '<g transform="translate(-600 0)">' + cells + "</g></g></svg>";
  }
  function renderIron() {
    var v = Number($("ironSlider").value), part = v / 10, low = [217, 138, 124], full = [163, 33, 29];
    var level = S.what.levels[v < 4 ? 0 : v < 8 ? 1 : 2];
    $("vessel").style.color = "rgb(" + low.map(function (c, i) { return Math.round(c + (full[i] - c) * part); }).join(",") + ")";
    each("#vessel .cell", function (c) { c.style.opacity = Number(c.getAttribute("data-order")) < 4 + Math.round(part * 8) ? 1 : 0; });
    each("#vessel .o2", function (o) { o.style.opacity = v >= Number(o.getAttribute("data-min")) ? 1 : 0; });
    if ($("ironText").textContent !== t(level)) $("ironText").textContent = t(level);
    $("ironSlider").setAttribute("aria-valuetext", t(level));
  }
  function each(selector, fn) { Array.prototype.forEach.call(document.querySelectorAll(selector), fn); }

  /* ------------------------- Survey as 100 people --------------------- */
  function buildPeople() {
    var out = "";
    for (var i = 0; i < 100; i++) {
      out += '<g transform="translate(' + (i % 20) * 20 + " " + Math.floor(i / 20) * 34 + ')"><circle cx="10" cy="7" r="5"/><path d="M3 29v-8a7 7 0 0 1 14 0v8z"/></g>';
    }
    $("people").innerHTML = '<svg viewBox="0 0 400 168" aria-hidden="true">' + out + "</svg>";
  }
  function renderPeople() {
    var item = S.risk.chart[group], n = Math.round(item.value);
    each("#people g", function (g, i) { g.setAttribute("class", i < n ? "on" : ""); });
    $("peopleText").innerHTML = "<strong>" + esc(fill(t(S.risk.people), n)) + "</strong> " + tx(item);
    each("#chart button", function (b, i) { b.setAttribute("aria-pressed", String(i === group)); });
  }

  /* --------------------------- Ration guide -------------------------- */
  function renderMeals() {
    var r = S.ration, any = r.have.some(function (h) { return have[h.id]; });
    var found = r.meals.filter(function (m) { return m.needs.every(function (n) { return have[n]; }); }).slice(0, 5);
    $("meals").innerHTML = found.map(function (m) {
      return "<li>" + icon(m.art) + "<div><h3>" + tx(m.title) + "</h3><p>" + tx(m.text) + "</p></div></li>";
    }).join("");
    each("#have button", function (b) { b.setAttribute("aria-pressed", String(!!have[b.getAttribute("data-have")])); });
    $("mealTip").textContent = t(!any ? r.haveNone : !found.length ? r.noMeal : have.lemon ? r.withLemon : r.noLemon);
  }

  /* ------------------ Game: with the meal, or later? ------------------ */
  function sortItem(entry) {
    var g = S.plate.groups.filter(function (x) { return x.id === entry.group; })[0];
    return g.items.filter(function (x) { return x.id === entry.id; })[0];
  }
  function renderSort() {
    var s = S.sort, total = s.items.length, entry = s.items[sort.index];
    var html = "<h3>" + tx(s.title) + "</h3><p>" + tx(s.intro) + "</p>";
    if (entry) {
      html += '<div class="sort-now">' + icon(entry.id) + "<strong>" + tx(sortItem(entry)) + "</strong><span>" + esc(fill(t(s.left), sort.index + 1, total)) + "</span></div>";
    } else {
      html += '<div class="sort-now"><strong id="sortDone" tabindex="-1">' + esc(fill(t(s.done), sort.score, total)) + '</strong><button type="button" class="btn btn-main" data-again="1">' + tx(s.again) + "</button></div>";
    }
    html += '<div class="trays">' + ["meal", "later"].map(function (place) {
      var inside = sort.placed[place].map(icon).join("");
      return '<button type="button" class="tray ' + place + '" data-tray="' + place + '"' + (entry ? "" : " disabled") + "><span>" + tx(s[place]) + '</span><span class="tray-items">' + inside + "</span></button>";
    }).join("") + '</div><p class="sort-msg" role="status">';
    if (sort.last) {
      html += "<strong>" + tx(sort.last.ok ? s.right : s.wrong) + "</strong> " + tx(sortItem(sort.last.entry)) + ": " + tx(sort.last.entry.place === "meal" ? s.whyMeal : s.whyLater);
    }
    $("sortGame").innerHTML = html + "</p>";
  }
  function onSortClick(e) {
    var b = e.target.closest("button");
    if (!b || b.disabled) return;
    var place = b.getAttribute("data-tray");
    if (place) {
      var entry = S.sort.items[sort.index], ok = place === entry.place;
      if (ok) sort.score++;
      sort.placed[entry.place].push(entry.id);     // always lands in the correct place
      sort.last = { ok: ok, entry: entry };
      sort.index++;
    } else sort = newSort();
    renderSort();
    ($("sortDone") || document.querySelector('[data-tray="' + (place || "meal") + '"]')).focus({ preventScroll: true });
  }

  /* -------------------------- Myths: guess first ---------------------- */
  function renderMyths() {
    var m = S.myths;
    $("mythList").innerHTML = m.list.map(function (item, i) {
      var truth = !!item.isTrue, html = "<li><h3>" + tx(item.myth) + "</h3>";
      if (guesses[i] === undefined) {
        return html + '<div class="actions"><button type="button" class="btn btn-line" data-myth="' + i + '" data-guess="1">' + tx(m.trueLabel) +
          '</button><button type="button" class="btn btn-line" data-myth="' + i + '" data-guess="0">' + tx(m.falseLabel) + "</button></div></li>";
      }
      return html + '<p tabindex="-1" id="myth' + i + '"><span class="' + (truth ? "true" : "false") + '">' + tx(truth ? m.trueLabel : m.falseLabel) + "</span><strong>" +
        tx(guesses[i] === truth ? m.guessRight : m.guessWrong) + "</strong> " + tx(item.fact) + "</p></li>";
    }).join("");
  }

  /* ---------------------------- Class timer --------------------------- */
  function timeLeft() { return timer.paused ? timer.left : Math.max(0, timer.end - Date.now()); }
  function startStep(step) {
    var ms = S.school.plan[step].min * 60000;
    timer = { step: step, left: ms, end: Date.now() + ms, paused: false };
    renderTimer();
    $(S.school.plan[step].link).scrollIntoView();
  }
  function setText(id, text) { if ($(id).textContent !== text) $(id).textContent = text; }
  function renderTimer() {
    $("timer").hidden = !timer;
    document.body.classList.toggle("has-timer", !!timer);
    each("#lesson li", function (li, i) { li.classList.toggle("now", !!timer && timer.step === i); });
    if (!timer) return;
    var s = S.school, sec = Math.ceil(timeLeft() / 1000), last = timer.step === s.plan.length - 1;
    var name = (timer.step + 1) + "/" + s.plan.length + " " + t(s.plan[timer.step].title);
    $("timer").setAttribute("aria-label", t(s.timerLabel));
    $("timer").classList.toggle("over", sec === 0);
    setText("timerClock", Math.floor(sec / 60) + ":" + ("0" + sec % 60).slice(-2));
    setText("timerText", sec === 0 ? t(s.timeUp) : name);
    setText("timerPause", t(timer.paused ? s.resume : s.pause));
    setText("timerNext", t(s.nextPart));
    $("timerPause").hidden = sec === 0;
    $("timerNext").hidden = last;
  }

  /* ----------------------------- Read aloud --------------------------- */
  // Shown only when the phone or computer has a voice for the current language.
  var speech = window.speechSynthesis, speaking = null;
  function voiceFor(code) {
    if (!speech || !window.SpeechSynthesisUtterance) return null;
    var found = speech.getVoices().filter(function (v) { return v.lang.toLowerCase().indexOf(code) === 0; });
    return found.filter(function (v) { return /in$/i.test(v.lang); })[0] || found[0] || null;
  }
  function stopSpeaking() { if (speech) speech.cancel(); speaking = null; renderListen(); }
  function renderListen() {
    var canSpeak = !!voiceFor(lang);
    ["what", "signs", "foods", "ration"].forEach(function (id) {
      var b = $("listen-" + id);
      if (!b) {
        b = document.createElement("button");
        b.type = "button"; b.id = "listen-" + id; b.className = "btn btn-line listen";
        b.addEventListener("click", function () { if (speaking === id) stopSpeaking(); else speak(id); });
        $(id).querySelector("h2").insertAdjacentElement("afterend", b);
      }
      b.hidden = !canSpeak;
      b.textContent = t(speaking === id ? S.ui.stop : S.ui.listen);
    });
  }
  function speak(id) {
    stopSpeaking();
    var voice = voiceFor(lang), lines = [];
    each("#" + id + " h2, #" + id + " h3, #" + id + " p, #" + id + " li", function (el) {
      if (el.querySelector("h3, p") || el.closest(".flow") || el.classList.contains("small")) return;
      if (el.textContent.trim()) lines.push(el.textContent.trim());
    });
    speaking = id;
    lines.forEach(function (line, i) {             // short pieces: long ones stop early in Chrome
      var u = new SpeechSynthesisUtterance(line);
      u.voice = voice; u.lang = voice.lang; u.rate = 0.9;
      if (i === lines.length - 1) u.onend = function () { if (speaking === id) { speaking = null; renderListen(); } };
      speech.speak(u);
    });
    renderListen();
  }

  /* ------------------------------- Share ------------------------------ */
  function shareUrl() {
    return S.settings.siteUrl || (/^http/.test(location.protocol) ? location.origin + location.pathname : "");
  }
  function share() {
    var url = shareUrl();
    if (navigator.share) {
      navigator.share({ title: t(S.ui.pageTitle), text: t(S.ui.pageTitle), url: url }).catch(function () { /* closed by the visitor */ });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { $("shareText").textContent = t(S.ui.copied); }, function () { $("shareText").textContent = url; });
    } else $("shareText").textContent = url;
  }

  /* ------------------------------- Menu ------------------------------ */
  function setMenu(open) {
    $("nav").classList.toggle("open", open);
    $("menuBtn").setAttribute("aria-expanded", String(open));
  }
  function markCurrent() {
    var line = window.innerHeight * 0.35, now = "home";
    Object.keys(S.nav).forEach(function (id) {
      if ($(id).getBoundingClientRect().top <= line) now = id;
    });
    Array.prototype.forEach.call($("nav").children, function (a) {
      if (a.getAttribute("href") === "#" + now) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  function renderAll() {
    renderText();
    renderLists();
    renderPlateForm();
    renderPlate();
    renderQuiz();
    renderIron();
    renderPeople();
    renderMeals();
    renderSort();
    renderMyths();
    renderTimer();
    stopSpeaking();
    $("shareBtn").hidden = !shareUrl();
    $("shareText").textContent = "";
  }
  buildVessel();
  buildPeople();

  $("ironSlider").addEventListener("input", renderIron);
  $("chart").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) { group = Number(b.getAttribute("data-group")); renderPeople(); }
  });
  $("have").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) { have[b.getAttribute("data-have")] = !have[b.getAttribute("data-have")]; renderMeals(); }
  });
  $("sortGame").addEventListener("click", onSortClick);
  $("mythList").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var i = b.getAttribute("data-myth");
    guesses[i] = b.getAttribute("data-guess") === "1";
    renderMyths();
    $("myth" + i).focus({ preventScroll: true });
  });
  $("plateSurprise").addEventListener("click", function () {
    S.plate.groups.forEach(function (g) { plate[g.id] = g.items[Math.floor(Math.random() * g.items.length)].id; });
    renderPlateForm();
    renderPlate();
  });
  $("startClass").addEventListener("click", function () { startStep(0); });
  $("timerNext").addEventListener("click", function () { startStep(timer.step + 1); });
  $("timerEnd").addEventListener("click", function () { timer = null; renderTimer(); $("startClass").focus(); });
  $("timerPause").addEventListener("click", function () {
    if (timer.paused) timer.end = Date.now() + timer.left; else timer.left = timeLeft();
    timer.paused = !timer.paused;
    renderTimer();
  });
  setInterval(function () { if (timer && !timer.paused) renderTimer(); }, 250);
  $("shareBtn").addEventListener("click", share);
  if (speech && speech.addEventListener) speech.addEventListener("voiceschanged", renderListen);
  window.addEventListener("pagehide", function () { if (speech) speech.cancel(); });

  $("langBtn").addEventListener("click", function () { setLang(otherLang()); });
  $("menuBtn").addEventListener("click", function () { setMenu(!$("nav").classList.contains("open")); });
  $("nav").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("nav").classList.contains("open")) { setMenu(false); $("menuBtn").focus(); }
  });
  $("plateForm").addEventListener("change", function (e) { plate[e.target.name] = e.target.value; renderPlate(e.target.name); });
  $("plateForm").addEventListener("submit", function (e) { e.preventDefault(); });
  $("plateReset").addEventListener("click", function () { plate = {}; renderPlateForm(); renderPlate(); });
  $("quizBox").addEventListener("click", onQuizClick);

  var waiting = false;
  window.addEventListener("scroll", function () {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(function () { waiting = false; markCurrent(); });
  }, { passive: true });

  renderAll();
  // Sections are filled in after loading, so jump again if the link had a #section
  if (location.hash.length > 1 && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
  markCurrent();

  // Offline use. Browsers allow this only on https:// or localhost.
  if ("serviceWorker" in navigator && /^http/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* site still works online */ });
  }
})();
