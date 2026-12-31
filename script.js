/* Website behaviour. To change words, edit content.js instead of this file. */
(function () {
  "use strict";

  var S = window.SITE;
  var LANG_KEY = "anaemia-site-language";
  var lang = readLang();
  var plate = {};                                  // chosen items per group, see "Build your plate"
  var quiz = { index: 0, picked: null, score: 0, done: false };
  var stage = 0;                                   // stage shown in the science section
  var plateStep = 0;                               // food group shown in the plate builder
  var group = 0;                                   // survey group shown as 100 people
  var have = { rice: true, pulses: true };         // ticked items in the ration guide
  var lastHave = "";                               // item tapped last in the ration guide
  var guesses = {};                                // true/false guess for each myth
  var timer = null;                                // self-running class, see startStep()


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
  function disc(edge, base, spots) {
    return '<circle r="42" fill="' + edge + '"/><circle r="39" fill="' + base + '"/>' + dots([[-16, -14], [12, -20], [20, 8], [-6, 8], [-22, 14], [6, 25]], 6, spots);
  }
  function slice(x, y, r, rind, flesh, line) {
    var spokes = "";
    for (var a = 0; a < 360; a += 60) spokes += '<path d="M0 0V' + (-r + 6) + '" transform="rotate(' + a + ')" stroke="' + line + '" stroke-width="2.5"/>';
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="' + r + '" fill="' + rind + '"/><circle r="' + (r - 5) + '" fill="' + flesh + '"/>' + spokes + '</g>';
  }
  var ART = {
    mealplate: function () { return '<circle r="46" fill="#aab2b0"/><circle r="42" fill="#eef1ef"/><g transform="translate(-13 6) scale(.48)">' + ART.ragi() + '</g><g transform="translate(16 12) scale(.42)">' + ART.amaranth() + '</g><g transform="translate(8 -19) scale(.4)">' + ART.horsegram() + "</g>"; },
    gut: function () { return '<path d="M-32 -30H22a10 10 0 0 1 0 20H-22a10 10 0 0 0 0 20H22a10 10 0 0 1 0 20H-30" fill="none" stroke="#b5584a" stroke-width="17" stroke-linecap="round"/><path d="M-32 -30H22a10 10 0 0 1 0 20H-22a10 10 0 0 0 0 20H22a10 10 0 0 1 0 20H-30" fill="none" stroke="#eda997" stroke-width="11" stroke-linecap="round"/>' + dots([[-20, -30], [6, -30], [18, -10], [-10, -10], [2, 10]], 3.5, "#4a2a1b"); },
    marrow: function () { return '<g transform="rotate(-45)"><path d="M-26 -10H26C22 -26 44 -28 44 -12C52 -8 52 8 44 12C44 28 22 26 26 10H-26C-22 26 -44 28 -44 12C-52 8 -52 -8 -44 -12C-44 -28 -22 -26 -26 -10z" fill="#f6ead2" stroke="#b79b72" stroke-width="2.5"/><rect x="-28" y="-5" width="56" height="10" rx="5" fill="#a3211d"/></g>'; },
    redcells: function () { return [[-20, -16], [20, -6], [-8, 24]].map(function (p) { return '<g transform="translate(' + p[0] + " " + p[1] + ')"><ellipse rx="21" ry="17" fill="#a3211d"/><ellipse rx="9" ry="6.5" fill="#7d1613"/><circle cx="-15" cy="-13" r="5" fill="#2f6f8a" stroke="#fff" stroke-width="1.5"/><circle cx="17" cy="9" r="5" fill="#2f6f8a" stroke="#fff" stroke-width="1.5"/></g>'; }).join(""); },
    reuse: function () { return '<ellipse rx="17" ry="14" fill="#c4665b"/><ellipse rx="7" ry="5" fill="#a3211d"/><g fill="none" stroke="#2c6330" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-34 -10A36 36 0 0 1 28 -22M34 10A36 36 0 0 1 -28 22"/><path d="M30 -38V-21H13M-30 38V21H-13"/></g>'; },
    milk: function () { return tumbler("#ffffff"); },    none: function () { return '<circle r="36" fill="none" stroke="#7d8785" stroke-width="5"/><path d="M-25 25L25 -25" stroke="#7d8785" stroke-width="5" stroke-linecap="round"/>'; },
    noodles: function () { return '<circle r="44" fill="#aab2b0"/><circle r="40" fill="#e6eae8"/><circle r="35" fill="#e8b84a"/><path d="M-28 -12q7 -9 14 0t14 0t14 0t10 -2M-31 1q8 -9 15 0t15 0t15 0t14 0M-28 14q7 -9 14 0t14 0t14 0t10 0" fill="none" stroke="#fbe6a2" stroke-width="5" stroke-linecap="round"/>'; },
    bread: function () { return '<path d="M-34 34V-6C-46 -16 -38 -36 -18 -36H18C38 -36 46 -16 34 -6V34z" fill="#b9793a"/><path d="M-28 28V-9C-37 -17 -31 -30 -17 -30H17C31 -30 37 -17 28 -9V28z" fill="#fbf1dc"/>'; },
    mixture: function () { return bowl("#d99a2b", "#f3cf63", 4) + dots([[-10, -12], [14, 4], [-4, 18]], 5, "#a8432a"); },
    chips: function () { return [[-16, -14, -20], [17, -10, 25], [-6, 16, 10], [20, 20, -30]].map(function (p) { return '<g transform="translate(' + p[0] + " " + p[1] + ") rotate(" + p[2] + ')"><ellipse rx="25" ry="17" fill="#c98a1e"/><ellipse cy="-2" rx="24" ry="15" fill="#f4cf5e"/><path d="M-12 -4q12 6 24 0" fill="none" stroke="#d9a432" stroke-width="3"/></g>'; }).join(""); },
    pickle: function () { return bowl("#a8321c", "#d9762b", 7); },
    softdrink: function () { return '<path d="M-24 -32H24L17 42H-17z" fill="#e6eae8" stroke="#97a09e" stroke-width="3"/><path d="M-21 -16H21L15 38H-15z" fill="#4a1d14"/><path d="M4 -16L14 -46" stroke="#a3211d" stroke-width="6" stroke-linecap="round"/>' + dots([[-7, 0], [6, 10], [-3, 22]], 3, "#c98f7c"); },
    biscuit: function () { return '<rect x="-36" y="-26" width="58" height="42" rx="7" fill="#b9793a"/><rect x="-22" y="-14" width="58" height="42" rx="7" fill="#9a5f28"/><rect x="-22" y="-17" width="58" height="42" rx="7" fill="#dca45c"/>' + dots([[-10, -6], [7, -6], [24, -6], [-10, 13], [7, 13], [24, 13]], 3, "#9a5f28"); },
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
    ragirotti: function () { return disc("#5e3526", "#8a5a42", "#6d4230"); },
    ragidosa: function () { return '<path d="M-44 14C-40 -22 -10 -38 30 -32C46 -20 46 8 34 24C6 34 -26 32 -44 14z" fill="#6d4230"/><path d="M-38 12C-32 -14 -8 -28 26 -24C36 -14 36 6 28 17C4 25 -22 24 -38 12z" fill="#94634a"/><path d="M-30 12C-10 2 10 -8 32 -12" fill="none" stroke="#6d4230" stroke-width="3"/>'; },
    navane: function () { return '<path d="M-44 20C-40 -14 -20 -34 0 -34S40 -14 44 20C30 34 -30 34 -44 20z" fill="#f3dc8c" stroke="#d1b45c" stroke-width="2.5"/>' + dots([[-20, 6], [-8, -12], [8, -18], [18, -2], [2, 4], [-28, 18], [-6, 20], [14, 17], [30, 14]], 4, "#d9b84e"); },
    chapati: function () { return disc("#b98a55", "#e3bd85", "#b57d45"); },
    akkirotti: function () { return disc("#cfc8b8", "#fbf8ee", "#6f9a55"); },
    idli: function () { return [[-17, -14], [18, -8], [0, 17]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + (p[1] + 4) + '" rx="25" ry="20" fill="#c9c3b4"/><ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="25" ry="19" fill="#fffdf6" stroke="#b5ad9a" stroke-width="2.5"/>'; }).join(""); },
    toor: function () { return bowl("#e0a92e", "#f2cf6e", 5); },
    moong: function () { return bowl("#4d6b2c", "#8aac52", 6); },
    cowpea: function () { return bowl("#a98258", "#ecd9b6", 7); },
    avare: function () { return bowl("#7f9a48", "#cfe09a", 8); },
    peanut: function () { return bowl("#8a5a34", "#d9a878", 8); },
    spinach: function () { return leaf(-20, 6, -38, "#2f7a35", "#a9d59b") + leaf(20, 6, 38, "#3f8a3f", "#a9d59b") + leaf(0, -4, 0, "#246029", "#a9d59b"); },
    nugge: function () {
      return '<path d="M0 42V-32M0 22L-28 6M0 22L28 6M0 0L-26 -16M0 0L26 -16" stroke="#6f8a3a" stroke-width="3.5" stroke-linecap="round"/>' +
        [[-30, 4], [30, 4], [-16, 12], [16, 12], [-28, -18], [28, -18], [-14, -9], [14, -9], [0, -36], [-10, -24], [10, -24]].map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="9" ry="8" fill="#4f9440"/>'; }).join("");
    },
    methi: function () {
      return [[-20, -8], [20, -8], [0, 16]].map(function (p) {
        return '<path d="M' + p[0] + " " + p[1] + 'L0 42" stroke="#7aa35a" stroke-width="3.5"/><g fill="#5aa048"><ellipse cx="' + (p[0] - 9) + '" cy="' + p[1] + '" rx="10" ry="8"/><ellipse cx="' + (p[0] + 9) + '" cy="' + p[1] + '" rx="10" ry="8"/><ellipse cx="' + p[0] + '" cy="' + (p[1] - 12) + '" rx="8" ry="10"/></g>';
      }).join("");
    },
    capsicum: function () { return '<path d="M0 -20C-20 -36 -44 -18 -36 12C-32 34 -14 42 0 32C14 42 32 34 36 12C44 -18 20 -36 0 -20z" fill="#3f8a3f"/><path d="M-14 -20C-22 0 -18 20 -10 30M14 -20C22 0 18 20 10 30" fill="none" stroke="#2c6330" stroke-width="3"/><path d="M0 -20C0 -32 4 -38 12 -42" fill="none" stroke="#2c6330" stroke-width="7" stroke-linecap="round"/>'; },
    carrot: function () { return '<path d="M-6 -20C10 -26 24 -14 20 0C8 22 -14 38 -32 42C-32 22 -22 -6 -6 -20z" fill="#e07b28"/><path d="M-14 2l10 6M-22 18l9 5M0 -10l10 7" stroke="#b85c14" stroke-width="3" stroke-linecap="round"/><path d="M12 -18L18 -44M14 -18L34 -38M16 -16L42 -24" stroke="#3f8a3f" stroke-width="6" stroke-linecap="round"/>'; },
    beetroot: function () { return '<path d="M0 -14C28 -18 38 4 26 22C16 34 6 32 0 46C-6 32 -16 34 -26 22C-38 4 -28 -18 0 -14z" fill="#8c2f4c"/><path d="M-14 4C-10 14 -8 18 0 22" fill="none" stroke="#c46a86" stroke-width="4" stroke-linecap="round"/><path d="M0 -14V-42M-3 -14L-20 -36M3 -14L20 -36" stroke="#5a8a3a" stroke-width="6" stroke-linecap="round"/>'; },
    pumpkin: function () { return '<ellipse cy="6" rx="42" ry="32" fill="#d9822b"/><ellipse cy="6" rx="26" ry="32" fill="#e89a45"/><ellipse cy="6" rx="10" ry="32" fill="#f0ae60"/><path d="M0 -26C0 -34 4 -38 10 -42" fill="none" stroke="#5a7a34" stroke-width="8" stroke-linecap="round"/>'; },
    brinjal: function () { return '<path d="M6 -20C30 -14 40 12 24 32C8 46 -20 40 -28 20C-32 2 -14 -10 6 -20z" fill="#5b2a66"/><path d="M-18 14C-16 2 -8 -4 0 -6" fill="none" stroke="#9a6aa6" stroke-width="4" stroke-linecap="round"/><path d="M-8 -14C0 -30 18 -28 24 -8C14 -12 4 -14 -8 -14z" fill="#5a8a3a"/><path d="M10 -26L16 -42" stroke="#5a8a3a" stroke-width="7" stroke-linecap="round"/>'; },
    orange: function () { return slice(0, 0, 37, "#e07b1c", "#f6a94a", "#fdebcf"); },
    papaya: function () { return '<path d="M0 -44C20 -36 34 -8 28 16C22 38 -22 38 -28 16C-34 -8 -20 -36 0 -44z" fill="#c9922c"/><path d="M0 -37C16 -30 28 -6 23 14C18 32 -18 32 -23 14C-28 -6 -16 -30 0 -37z" fill="#ee8644"/><ellipse cy="6" rx="10" ry="18" fill="#c9602a"/>' + dots([[-3, -4], [4, 0], [-3, 8], [4, 13], [-1, 19]], 3, "#2b1c14"); },
    mango: function () { return '<path d="M-6 -30C22 -36 42 -8 32 16C22 38 -14 42 -30 22C-42 2 -30 -24 -6 -30z" fill="#6a9a3a"/><path d="M-22 10C-24 -4 -16 -16 -4 -20" fill="none" stroke="#b4d27c" stroke-width="5" stroke-linecap="round"/><path d="M-6 -30L-10 -42" stroke="#6b4a2a" stroke-width="6" stroke-linecap="round"/>'; },
    banana: function () { return '<path d="M-38 -14C-26 20 10 34 38 12C42 8 38 2 32 4C10 12 -14 2 -26 -24C-30 -32 -42 -26 -38 -14z" fill="#f0cc3a"/><path d="M-32 -12C-20 14 10 26 34 9" fill="none" stroke="#c9a21c" stroke-width="3"/><path d="M-34 -24L-36 -34" stroke="#7a5a1c" stroke-width="7" stroke-linecap="round"/>'; },
    drop: function () { return '<path d="M0 -44C-20 -14 -34 0 -34 16a34 30 0 0 0 68 0C34 0 20 -14 0 -44z" fill="#a3211d"/><path d="M-19 16a19 17 0 0 0 13 16" fill="none" stroke="#f0a08f" stroke-width="6" stroke-linecap="round"/>'; }
  };
  function icon(name) {
    return '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + (ART[name] ? ART[name]() : "") + "</svg>";
  }

  // The plate is used on the home page and in the plate builder.
  var SPOTS = { grain: [100, 160, 1.15], pulse: [188, 98, 0.98], veg: [190, 208, 1], side: [348, 150, 1.05] };
  function plateSvg(chosen, label, lastItem) {
    var out = '<svg viewBox="0 0 410 300" role="img" aria-label="' + esc(label) + '">' +
      '<circle cx="150" cy="150" r="146" fill="#aab2b0"/><circle cx="150" cy="150" r="141" fill="#eef1ef"/><circle cx="150" cy="150" r="126" fill="#d9dfdd"/>' +
      '<path d="M44 108A114 114 0 0 1 104 46" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>';
    Object.keys(SPOTS).forEach(function (g) {
      var p = SPOTS[g], list = [].concat(chosen[g] || []), cols = Math.ceil(Math.sqrt(list.length)), rows = Math.ceil(list.length / cols);
      out += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')">';
      if (!list.length) out += '<circle r="38" fill="none" stroke="#7d8785" stroke-width="2.5" stroke-dasharray="7 7"/>';
      var size = cols > 1 ? 1.12 / cols : 1;       // several foods share the space in a small grid
      list.forEach(function (id, i) {
        var row = Math.floor(i / cols), inRow = Math.min(cols, list.length - row * cols);
        out += '<g transform="translate(' + ((i % cols) - (inRow - 1) / 2) * 96 * size + " " + (row - (rows - 1) / 2) * 96 * size + ") scale(" + size + ')"><g' + (id === lastItem ? ' class="pop"' : "") + ">" + ART[id]() + "</g></g>";
      });
      out += "</g>";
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

    $("journey").innerHTML = S.science.journey.map(function (j) { return "<li>" + icon(j.art) + "<h4>" + tx(j.title) + "</h4><p>" + tx(j.text) + "</p></li>"; }).join("");
    $("ironMix").innerHTML = S.science.mix.map(function (m) {
      return '<li class="' + (m.helps ? "helps" : "slows") + '">' + icon(m.art) + "<div><h4>" + tx(m.title) + "</h4><p>" + tx(m.text) + "</p></div></li>";
    }).join("");
    renderStages();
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

    ["wifsWhy", "wifsHow"].forEach(function (id) {
      $(id).innerHTML = S.school[id].map(function (w) { return "<li>" + tx(w) + "</li>"; }).join("");
    });

    $("careParts").innerHTML = S.care.parts.map(function (p) {
      return "<div><h3>" + tx(p.title) + "</h3><ul>" + p.items.map(function (i) { return "<li>" + tx(i) + "</li>"; }).join("") + "</ul></div>";
    }).join("");

    var openRecipes = Array.prototype.map.call($("recipeList").children, function (d) { return d.open; });
    $("recipeList").innerHTML = S.recipes.list.map(function (r, i) {
      return "<details" + (openRecipes[i] ? " open" : "") + "><summary>" + icon(r.art) + "<span>" + tx(r) + "</span></summary><h4>" + tx(S.recipes.need) + "</h4><p>" + tx(r.need) +
        "</p><h4>" + tx(S.recipes.steps) + "</h4><ol>" + r.steps.map(function (s) { return "<li>" + tx(s) + "</li>"; }).join("") + "</ol></details>";
    }).join("");

    $("helpPlaces").innerHTML = S.help.places.map(function (p) { return "<li><h3>" + tx(p.title) + "</h3><p>" + tx(p.text) + "</p></li>"; }).join("");
    $("helpPhones").innerHTML = S.help.phones.map(function (p) { return '<li><a href="tel:' + p.number + '"><b>' + p.number + "</b> " + tx(p) + "</a></li>"; }).join("");
    $("helpAsk").innerHTML = S.help.ask.map(function (q) { return "<li>" + tx(q) + "</li>"; }).join("");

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

  /* -------------------- Stages of low iron (science) ------------------ */
  function renderStages() {
    var s = S.science;
    if (!$("stageBtns").children.length) {
      $("stageBtns").innerHTML = s.stages.map(function (x, i) { return '<button type="button" data-stage="' + i + '"></button>'; }).join("");
      $("stageBars").innerHTML = s.bars.map(function () { return '<div><p><span></span> <b></b></p><div class="bar"><span></span></div></div>'; }).join("");
    }
    each("#stageBtns button", function (b, i) { b.textContent = t(s.stages[i]); b.setAttribute("aria-pressed", String(i === stage)); });
    each("#stageBars > div", function (d, i) {
      var level = s.stages[stage].levels[i];
      d.querySelector("p span").textContent = t(s.bars[i]);
      d.querySelector("b").textContent = t(s.words[level >= 80 ? 0 : level >= 30 ? 1 : 2]);
      d.querySelector(".bar span").style.width = level + "%";
    });
    setText("stageText", t(s.stages[stage].text));
  }
  /* ------------------------- Build your plate ------------------------ */
  // plate = { grain: ["ragi", "rice"], pulse: ["none"] }. A group that is not in it is still to be picked.
  function picks(group) {
    return (plate[group.id] || []).map(function (id) {
      return id === "none" ? { id: "none", en: S.plate.none.en, kn: S.plate.none.kn } : group.items.filter(function (i) { return i.id === id; })[0];
    });
  }
  function renderPlateForm() {
    var groups = S.plate.groups;
    $("plateForm").innerHTML = '<div class="steps">' + groups.map(function (g, i) {
      return '<button type="button" data-step="' + i + '">' + tx(g) + "<small></small></button>";
    }).join("") + "</div>" + groups.map(function (g, i) {
      var next = groups[i + 1], none = { id: "none", en: S.plate.none.en, kn: S.plate.none.kn };
      return "<fieldset hidden><legend>" + tx(g) + '</legend><p class="pick-many">' + tx(S.plate.pickMany) + '</p><div class="opts">' + g.items.concat(none).map(function (item) {
        return '<label class="opt' + (item.id === "none" ? " opt-none" : "") + '"><input type="checkbox" name="' + g.id + '" value="' + item.id + '"' + ((plate[g.id] || []).indexOf(item.id) >= 0 ? " checked" : "") + "><span>" + icon(item.id) + tx(item) + "</span></label>";
      }).join("") + "</div>" + (next ? '<button type="button" class="btn btn-main next-group" data-step="' + (i + 1) + '">' + tx(S.plate.nextGroup) + " " + tx(next) + "</button>" : "") + "</fieldset>";
    }).join("");
    showStep();
  }
  function onPlateChange(e) {
    var id = e.target.name, value = e.target.value, list = plate[id] || [];
    if (!e.target.checked) list = list.filter(function (x) { return x !== value; });
    else if (value === "none") list = ["none"];                                     // "None" clears the others
    else list = list.filter(function (x) { return x !== "none"; }).concat(value);   // any food clears "None"
    if (list.length) plate[id] = list; else delete plate[id];
    each('#plateForm input[name="' + id + '"]', function (box) { box.checked = list.indexOf(box.value) >= 0; });
    renderPlate(e.target.checked ? value : "");
  }
  function showStep() {      // one food group at a time
    each("#plateForm fieldset", function (f, i) { f.hidden = i !== plateStep; });
    each("#plateForm .steps button", function (b, i) {
      var list = picks(S.plate.groups[i]);
      b.lastChild.textContent = list.length ? t(list[0]) + (list.length > 1 ? " +" + (list.length - 1) : "") : "";
      if (i === plateStep) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
  }
  function onStepClick(e) {
    var b = e.target.closest("[data-step]");
    if (!b) return;
    plateStep = Number(b.getAttribute("data-step"));
    showStep();
    document.querySelectorAll("#plateForm .steps button")[plateStep].focus({ preventScroll: true });
  }
  function renderPlate(lastItem) {
    var p = S.plate, names = [], missing = [], tags = {}, notes = "", less = "", html = "";
    p.groups.forEach(function (g) {
      var list = picks(g);
      if (!list.length) missing.push(t(g));
      list.forEach(function (item) {
        if (item.id === "none") return;
        names.push(t(item));
        if (item.tag) (tags[item.tag] = tags[item.tag] || []).push(t(item));
        if (g.id === "pulse" && item.tag !== "less") tags.pulse = true;
        var line = "<li><strong>" + tx(item) + ":</strong> " + tx(item.note) + "</li>";
        if (item.tag === "less") less += line; else notes += line;
      });
    });
    $("plateNotes").innerHTML = notes ? "<h3>" + tx(p.notesTitle) + "</h3><ul>" + notes + "</ul>" : "";
    showStep();
    $("plateArt").innerHTML = plateSvg(plate, names.length ? t(p.onPlate) + " " + names.join(", ") : t(p.empty), lastItem);

    function box(cls, title, items) {
      return items ? '<div class="msg ' + cls + '"><strong>' + tx(title) + "</strong><ul>" + items + "</ul></div>" : "";
    }
    function row(item) { return "<li>" + tx(item) + "</li>"; }
    if (missing.length === p.groups.length) html = '<p class="msg msg-tip">' + tx(p.start) + "</p>";
    else {
      html += box("msg-good", p.goodTitle, (tags.ragi ? row(p.goodRagi) : "") + (tags.pulse ? row(p.goodPulse) : "") + (tags.green ? row(p.goodGreen) : "") + (tags.vitc ? row(p.vitc) : ""));
      if (tags.tea) html += '<p class="msg msg-wait">' + esc(tags.tea.join(", ")) + ": " + tx(p.tea) + "</p>";
      // Advice is given only about groups that are already picked
      var tips = (tags.tea ? row(p.tryTea) : "") + (plate.pulse && !tags.pulse ? row(p.tryPulse) : "") + (plate.veg && !tags.green ? row(p.tryGreen) : "") +
        (plate.veg && plate.side && !tags.vitc && !tags.tea ? row(p.tryVitc) : "") + (plate.grain && !tags.ragi ? row(p.tryRagi) : "");
      html += box("msg-tip", p.tryTitle, tips);
      html += box("msg-less", p.lessTitle, less);
      if (missing.length) html += '<p class="msg msg-tip">' + tx(p.missing) + " " + esc(missing.join(", ")) + "</p>";
      else if (!tips && !less) html += '<p class="msg msg-tip"><strong>' + tx(p.tryVariety) + "</strong></p>";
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
    var found = r.meals.filter(function (m) { return m.needs.every(function (n) { return have[n]; }); });
    var fresh = found.filter(function (m) { return m.needs.indexOf(lastHave) >= 0; });
    found = fresh.concat(found.filter(function (m) { return fresh.indexOf(m) < 0; })).slice(0, 6);
    $("meals").innerHTML = found.map(function (m) {
      return "<li>" + icon(m.art) + "<div><h3>" + tx(m.title) + "</h3><p>" + tx(m.text) + "</p></div></li>";
    }).join("");
    each("#have button", function (b) { b.setAttribute("aria-pressed", String(!!have[b.getAttribute("data-have")])); });
    $("mealTip").textContent = t(!any ? r.haveNone : !found.length ? r.noMeal : have.lemon ? r.withLemon : have.tomato || have.amla ? r.withVitc : r.noLemon);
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

  /* ------------------------- Self-running class ------------------------- */
  // The lesson script is S.school.cues in content.js. timer.t = seconds spent in the current part.
  var DO = {
    film: function () { film.time = 0; playFilm(); },
    slide: function (cue, part) { $("ironSlider").value = 1 + Math.round(9 * Math.min(1, part * 1.25)); renderIron(); },
    vote: function (cue) { plateStep = cue.group; showStep(); },
    pick: function (cue) { var now = plate[S.plate.groups[cue.group].id]; if (!now || now[0] === "none") DO.force(cue); },   // keeps the class's own choice
    force: function (cue) {
      var id = S.plate.groups[cue.group].id;
      plate[id] = [cue.item]; plateStep = cue.group;
      renderPlateForm(); renderPlate(cue.item);
    },
    ask: function (cue) { quiz = { index: cue.question, picked: null, score: 0, done: false }; renderQuiz(); },
    answer: function (cue) { if (quiz.picked === null) { quiz.picked = S.quiz.questions[cue.question].answer; renderQuiz(); } }
  };
  function partLength() { return S.school.plan[timer.step].min * 60; }
  function cueNow() {
    var list = S.school.cues[timer.step], start = 0;
    for (var i = 0; i < list.length - 1 && timer.t >= start + list[i].sec; i++) start += list[i].sec;
    return { cue: list[i], index: i, start: start };
  }
  function cueText(cue) {
    if (cue.run === "ask") return t(S.school.handsUp);
    if (cue.run === "answer") return t(S.quiz.questions[cue.question].why);
    return t(cue);
  }
  function sayCue(cue) {
    var voice = voiceFor(lang);
    if (!voice || !film.sound || cue.run === "film") return;
    speech.cancel();
    var q = cue.run === "ask" ? S.quiz.questions[cue.question] : null;
    (q ? [t(q.q)].concat(q.options.map(t)) : [cueText(cue)]).forEach(function (line) {
      speech.speak(utter(line));
    });
  }
  function clearSpot() { each(".spot", function (el) { el.classList.remove("spot"); }); }
  function runCue() {
    var now = cueNow(), cue = now.cue, part = (timer.t - now.start) / cue.sec, fresh = timer.cue !== now.index;
    if (fresh) timer.cue = now.index;
    if (cue.run && (fresh || cue.run === "slide")) DO[cue.run](cue, part);
    if (fresh) { renderTimer(); sayCue(cue); }
    var found = document.querySelectorAll(cue.at), n = cue.each ? Math.min(found.length - 1, Math.floor(part * found.length)) : 0;
    var el = found[n], key = now.index + "-" + n;
    if (!el.classList.contains("spot")) { clearSpot(); el.classList.add("spot"); }
    if (timer.spot !== key) {
      timer.spot = key;
      document.documentElement.style.scrollPaddingBottom = $("timer").offsetHeight + "px";
      var room = window.innerHeight - $("timer").offsetHeight - 80;
      el.scrollIntoView({ block: el.offsetHeight > room ? "start" : "center" });
    }
  }
  function startStep(step) {
    pauseFilm();
    stopSpeaking();
    if (step === 2) { plate = {}; plateStep = 0; renderPlateForm(); renderPlate(); }
    timer = { step: step, t: 0, cue: -1, spot: "", last: performance.now(), paused: false, done: false };
    renderTimer();
    runCue();
    keepAwake();
  }
  function tickClass() {
    if (!timer || timer.paused || timer.done) return;
    var now = performance.now(), step = Math.min((now - timer.last) / 1000, 2), at = cueNow();
    timer.last = now;
    if (at.cue.run === "film" && film.playing && timer.t + step >= at.start + at.cue.sec) { renderTimer(); return; }   // let the film finish
    timer.t += step;
    if (timer.t >= partLength()) {
      if (timer.step < S.school.plan.length - 1) startStep(timer.step + 1);
      else { timer.t = partLength(); timer.done = true; clearSpot(); renderTimer(); }
      return;
    }
    runCue();
    renderTimer();
  }
  function pauseClass(stop) {
    if (!timer || timer.done || timer.paused === stop) return;
    timer.paused = stop;
    timer.last = performance.now();
    var cue = cueNow().cue;
    if (stop) { if (cue.run === "film") pauseFilm(); if (speech) speech.cancel(); }
    else { if (cue.run === "film" && film.time < filmTotal()) playFilm(); timer.spot = ""; runCue(); keepAwake(); }
    renderTimer();
  }
  function endClass() {
    timer = null;
    pauseFilm(); stopSpeaking(); clearSpot();
    document.documentElement.style.scrollPaddingBottom = "";
    quiz = { index: 0, picked: null, score: 0, done: false };
    renderQuiz(); renderTimer(); keepAwake();
    $("startClass").focus();
  }
  // Stops the screen from turning off during the class, on browsers that allow it.
  var awake = null;
  function keepAwake() {
    if (!timer) { if (awake) awake.release(); awake = null; return; }
    if (awake || !navigator.wakeLock) return;
    navigator.wakeLock.request("screen").then(function (lock) {
      awake = lock;
      lock.addEventListener("release", function () { awake = null; });
      if (!timer) lock.release();
    }).catch(function () { /* not allowed, for example on low battery */ });
  }
  function setText(id, text) { if ($(id).textContent !== text) $(id).textContent = text; }
  function renderTimer() {
    $("timer").hidden = !timer;
    document.body.classList.toggle("has-timer", !!timer);
    each("#lesson li", function (li, i) { li.classList.toggle("now", !!timer && timer.step === i); });
    if (!timer) return;
    var s = S.school, sec = Math.ceil(partLength() - timer.t), total = 0, spent = timer.t;
    s.plan.forEach(function (p, i) { total += p.min * 60; if (i < timer.step) spent += p.min * 60; });
    $("timer").setAttribute("aria-label", t(s.timerLabel));
    $("timerBar").style.width = spent / total * 100 + "%";
    setText("timerClock", Math.floor(sec / 60) + ":" + ("0" + sec % 60).slice(-2));
    setText("timerText", (timer.step + 1) + "/" + s.plan.length + " " + t(s.plan[timer.step].title));
    setText("timerCue", timer.done ? t(s.finished) : cueText(cueNow().cue));
    setText("timerPause", t(timer.paused ? s.resume : s.pause));
    setText("timerNext", t(s.nextPart));
    setText("timerSound", t(film.sound ? S.film.soundOn : S.film.soundOff));
    $("timerPause").hidden = timer.done;
    $("timerNext").hidden = timer.step === s.plan.length - 1;
    $("timerSound").hidden = timer.done || !voiceFor(lang);
  }

  /* ----------------------------- Read aloud --------------------------- */
  // Shown only when the phone or computer has a voice for the current language.
  var speech = window.speechSynthesis, speaking = null;
  // Best voice first: Microsoft Mark (chosen by the team for English), then female before male, natural before robotic, Indian accent before others.
  // Browsers do not say if a voice is male or female, so known names are used.
  var FEMALE = /female|sapna|neerja|heera|kalpana|swara|veena|isha|aditi|raveena|kajal|zira|aria|jenny|michelle|\bana\b|emma|\bava\b|sonia|libby|natasha|hazel|susan|linda|catherine|samantha|karen|moira|tessa|fiona|soumya/i;
  var MALE = /\bmale\b|gagan|prabhat|ravi|hemant|madhur|rishi|aarav|david|mark|guy|george|james|richard|ryan|william|daniel|\balex\b|fred|thomas|christopher|\beric\b|roger|steffan|andrew|brian|sean|liam|connor|mitchell/i;
  var myVoice = {};                                // voice picked by the teacher, for each language
  try { myVoice = JSON.parse(localStorage.getItem("anaemia-voice")) || {}; } catch (e) { /* storage not allowed */ }
  function voiceScore(v) {
    return (/^Microsoft Mark\b/.test(v.name) ? 40 : 0) + (FEMALE.test(v.name) ? 8 : MALE.test(v.name) ? -8 : 0) + (/natural|neural|enhanced|premium/i.test(v.name) ? 5 : 0) +
      (/google/i.test(v.name) ? 2 : 0) + (/in$/i.test(v.lang) ? 3 : 0);
  }
  function voicesFor(code) {
    if (!speech || !window.SpeechSynthesisUtterance) return [];
    return speech.getVoices().filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf(code) === 0 && (v.localService || navigator.onLine !== false);   // online voices need internet
    }).sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
  }
  function voiceFor(code) {
    var list = voicesFor(code);
    return list.filter(function (v) { return v.name === myVoice[code]; })[0] || list[0] || null;
  }
  function utter(text) {
    var voice = voiceFor(lang), u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang;
    u.rate = /natural|neural/i.test(voice.name) ? 1 : 0.92;
    return u;
  }
  function renderVoices() {
    var list = voicesFor(lang), now = voiceFor(lang), s = S.school;
    $("voiceRow").hidden = !list.length;
    $("voicePick").innerHTML = list.map(function (v) {
      return '<option value="' + esc(v.name) + '"' + (v === now ? " selected" : "") + ">" + esc(v.name.replace(/^Microsoft | Online| - .*$/g, "")) + " (" + esc(v.lang) + ")</option>";
    }).join("");
    setText("voiceHelp", t(list.length ? s.voiceHelp : s.voiceNone));
  }
  function stopSpeaking() { if (speech) speech.cancel(); speaking = null; renderListen(); }
  function renderListen() {
    var canSpeak = !!voiceFor(lang);
    ["what", "signs", "care", "foods", "science", "ration", "help"].forEach(function (id) {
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
    pauseFilm();
    stopSpeaking();
    var lines = [];
    each("#" + id + " h2, #" + id + " h3, #" + id + " h4, #" + id + " p, #" + id + " li", function (el) {
      if (el.querySelector("h3, p") || el.closest(".flow, details") || el.classList.contains("small")) return;
      if (el.textContent.trim()) lines.push(el.textContent.trim());
    });
    speaking = id;
    lines.forEach(function (line, i) {             // short pieces: long ones stop early in Chrome
      var u = utter(line);
      if (i === lines.length - 1) u.onend = function () { if (speaking === id) { speaking = null; renderListen(); } };
      speech.speak(u);
    });
    renderListen();
  }

  /* ---------------------------- Learn more --------------------------- */
  function renderMore() {
    each("[data-more]", function (box) {
      var open = Array.prototype.map.call(box.children, function (d) { return d.open; });
      box.innerHTML = S.more[box.getAttribute("data-more")].map(function (m, i) {
        return "<details" + (open[i] ? " open" : "") + "><summary>" + tx(m.q) + "</summary><p>" + tx(m.a) + "</p></details>";
      }).join("");
    });
  }

  /* ---------------------------- Short film ---------------------------- */
  // An animation drawn with SVG, so it is tiny, works offline and has captions in both languages.
  // Every moving part has a delay "--d". Seeking shifts all delays together with "--seek".
  var film = { time: 0, playing: false, scene: -1, last: 0, held: 0, sound: true };
  var SMILE = '<path d="M41 65q9 8 18 0"/>', SLEEPY = '<path d="M35 53q5 4 10 0M55 53q5 4 10 0"/>';

  function put(x, y, size, inner) { return '<g transform="translate(' + x + " " + y + ") scale(" + size + ')">' + inner + "</g>"; }
  function move(kind, delay, inner) { return '<g class="f-' + kind + '" style="--d:' + delay + 's">' + inner + "</g>"; }
  function person(x, y, size, eyes, mouth, clothes, braids) {
    return put(x, y, size, '<path d="M8 150c0-44 16-66 42-66s42 22 42 66z" fill="' + clothes + '"/>' +
      (braids ? '<path d="M22 50v40M78 50v40" stroke="#2b1c14" stroke-width="10" stroke-linecap="round"/><path d="M15 90l14 8M29 90l-14 8M71 90l14 8M85 90l-14 8" stroke="#a3211d" stroke-width="5" stroke-linecap="round"/>' : "") +
      face(eyes, mouth, ""));
  }
  function room(wall, floor) { return '<rect width="640" height="360" fill="' + wall + '"/><rect y="280" width="640" height="80" fill="' + floor + '"/>'; }
  function tick(x, y) { return put(x, y, 1, '<circle r="24" fill="#2c6330"/><path d="M-11 1l8 9 15 -18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'); }
  function bigPlate(x, y) { return put(x, y, 1, '<circle r="140" fill="#aab2b0"/><circle r="135" fill="#eef1ef"/><circle r="118" fill="#d9dfdd"/>'); }
  function bloodStream(list, color, oxygen, slow) {
    var cells = list.map(function (p) {
      var o = [[-30, -18], [30, -16], [2, 34]].slice(0, oxygen).map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="9" fill="#2f6f8a" stroke="#fff" stroke-width="2"/>'; }).join("");
      return put(p[0], p[1], 1, '<ellipse rx="30" ry="25" fill="' + color + '"/><ellipse rx="13" ry="10" fill="#000" fill-opacity=".2"/>' + o);
    }).join("");
    return '<rect width="640" height="360" fill="#d9786a"/><rect y="50" width="640" height="260" fill="#f6dcd0"/><g class="f-stream' + (slow ? " slow" : "") + '">' + cells + put(-640, 0, 1, cells) + "</g>";
  }
  var FILM_ART = [
    function () {   // classroom
      return room("#cfe3e6", "#c9a27c") + '<rect x="170" y="36" width="300" height="130" rx="6" fill="#2c5a3a" stroke="#7b4a35" stroke-width="8"/>' +
        '<path d="M205 76h120M205 104h190M205 132h90" stroke="#e9f0df" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/>' +
        person(60, 130, 1.25, OPEN_EYES, SMILE, "#2f6f8a") + move("nod", 0, person(255, 120, 1.4, SLEEPY, '<path d="M44 67h12"/>', "#2f6f8a", true)) + person(460, 130, 1.25, OPEN_EYES, SMILE, "#2f6f8a") +
        '<rect x="30" y="282" width="580" height="24" rx="4" fill="#7b4a35"/><rect x="50" y="306" width="540" height="54" fill="#5e3526"/>' +
        [0, 1, 2].map(function (i) { return move("rise", 1 + i * 1.2, put(392 + i * 22, 150 - i * 30, 1 + i * 0.25, '<path d="M0 0h16l-16 20h16" fill="none" stroke="#f8e27a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>')); }).join("");
    },
    function () { return bloodStream([[60, 110], [150, 230], [240, 120], [330, 240], [420, 115], [510, 235], [590, 125]], "#a3211d", 3); },
    function () {
      return bloodStream([[70, 110], [270, 225], [480, 120]], "#d98a7c", 1, true) + move("in", 2, '<circle cx="540" cy="262" r="92" fill="#fff"/>' + person(475, 178, 1.3, SLEEPY, SAD, "#2f6f8a", true));
    },
    function () {   // health centre
      return room("#e6eff0", "#b9c4bd") + '<rect x="235" y="28" width="170" height="56" rx="8" fill="#fff" stroke="#2c6330" stroke-width="5"/><text x="320" y="68" text-anchor="middle" font-size="34" font-weight="700" fill="#2c6330">PHC</text>' +
        person(70, 140, 1.45, OPEN_EYES, '<path d="M44 67h12"/>', "#2f6f8a", true) + move("left", 0.5, person(425, 125, 1.55, OPEN_EYES, SMILE, "#ffffff")) +
        move("pop", 2.5, put(320, 215, 1, '<path d="M-22 -80h44M-16 -78V44a16 16 0 0 0 32 0V-78" fill="#fff" stroke="#4a2a1b" stroke-width="5" stroke-linecap="round"/><path d="M-13 -10V44a13 13 0 0 0 26 0V-10z" fill="#a3211d"/>')) +
        move("pop", 4.5, tick(372, 160));
    },
    function () {   // food
      return room("#f4e6d4", "#c9a27c") + bigPlate(320, 185) + move("pop", 0.8, put(262, 205, 1.25, ART.ragi())) + move("pop", 2.6, put(352, 125, 1.05, ART.horsegram())) + move("pop", 4.4, put(378, 232, 1.15, ART.amaranth())) +
        person(20, 150, 1.25, OPEN_EYES, SMILE, "#2f6f8a", true) + person(495, 145, 1.3, OPEN_EYES, SMILE, "#8c2f4c");
    },
    function () {   // lemon now, tea later
      return room("#f4e6d4", "#c9a27c") + bigPlate(210, 185) + put(155, 205, 1.2, ART.ragi()) + put(238, 118, 1, ART.horsegram()) + put(262, 232, 1.1, ART.amaranth()) +
        move("pop", 0.8, put(395, 110, 1.15, ART.lemon())) + move("pop", 2.2, tick(440, 66)) +
        move("away", 4.2, put(410, 255, 1.2, ART.tea())) +
        move("in", 5.2, put(560, 150, 1, '<circle r="46" fill="#fff" stroke="#4a2a1b" stroke-width="6"/><path d="M0 -26V0l18 12" fill="none" stroke="#a3211d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'));
    },
    function () {   // tablets through school
      return room("#cfe3e6", "#c9a27c") + person(90, 105, 1.7, OPEN_EYES, SMILE, "#8c2f4c") + person(405, 140, 1.45, OPEN_EYES, SMILE, "#2f6f8a", true) +
        move("pop", 1.2, put(325, 190, 1, '<rect x="-48" y="-32" width="96" height="64" rx="10" fill="#dfe5e3" stroke="#7d8785" stroke-width="4"/>' + [-26, 0, 26].map(function (x) { return '<circle cx="' + x + '" cy="-12" r="9" fill="#a3211d"/><circle cx="' + x + '" cy="13" r="9" fill="#a3211d"/>'; }).join(""))) +
        move("pop", 3, tick(325, 118));
    },
    function () {   // ending
      return room("#cfe3e6", "#8fb06f") + person(60, 150, 1.35, OPEN_EYES, SMILE, "#8c2f4c") + move("nod", 0, person(250, 125, 1.55, OPEN_EYES, SMILE, "#2f6f8a", true)) + person(445, 150, 1.35, OPEN_EYES, SMILE, "#2f6f8a") +
        move("pop", 0.6, put(140, 80, 0.9, ART.lemon())) + move("pop", 1.4, put(320, 66, 0.95, ART.drop())) + move("pop", 2.2, put(500, 80, 0.9, ART.amaranth()));
    }
  ];

  function filmTotal() { return S.film.scenes.reduce(function (sum, s) { return sum + s.sec; }, 0); }
  function sceneAt(time) {
    var start = 0, list = S.film.scenes;
    for (var i = 0; i < list.length; i++) {
      if (time < start + list[i].sec || i === list.length - 1) return { index: i, start: start, end: start + list[i].sec };
      start += list[i].sec;
    }
  }
  function clock(sec) { sec = Math.floor(sec); return Math.floor(sec / 60) + ":" + ("0" + sec % 60).slice(-2); }
  function drawScene() {
    var at = sceneAt(film.time), cover = film.time === 0 && !film.playing;
    film.scene = at.index;
    film.held = 0;
    $("filmStage").style.setProperty("--seek", (cover ? 4 : film.time - at.start) + "s");
    $("filmStage").innerHTML = '<svg viewBox="0 0 640 360" aria-hidden="true">' + FILM_ART[at.index]() + "</svg>";
    $("filmCaption").textContent = t(S.film.scenes[at.index]);
  }
  function sayScene() {
    if (!speech) return;
    speech.cancel();
    var voice = voiceFor(lang);
    if (!film.playing || !film.sound || !voice) return;
    speech.speak(utter(t(S.film.scenes[film.scene])));
  }
  function renderFilmControls() {
    var f = S.film, total = filmTotal(), ended = film.time >= total;
    $("film-box").classList.toggle("paused", !film.playing);
    $("filmBig").hidden = film.playing;
    $("filmBig").setAttribute("aria-label", t(ended ? f.replay : f.play));
    setText("filmPlay", t(film.playing ? f.pause : ended ? f.replay : f.play));
    setText("filmSound", t(film.sound ? f.soundOn : f.soundOff));
    $("filmSound").hidden = !voiceFor(lang);
    $("filmFull").hidden = !document.fullscreenEnabled;
    $("filmSeek").max = total;
    $("filmSeek").value = film.time;
    $("filmSeek").setAttribute("aria-valuetext", clock(film.time) + " / " + clock(total));
    setText("filmTime", clock(film.time) + " / " + clock(total));
  }
  function filmLoop(now) {
    if (!film.playing) return;
    var step = Math.min((now - film.last) / 1000, 1), at = sceneAt(film.time), total = filmTotal();
    film.last = now;
    if (film.time + step >= at.end && film.sound && speech && speech.speaking && film.held < 6) film.held += step; // let the voice finish
    else film.time = Math.min(film.time + step, total);
    if (film.time >= total) { film.playing = false; renderFilmControls(); return; }
    if (sceneAt(film.time).index !== film.scene) { drawScene(); sayScene(); }
    renderFilmControls();
    requestAnimationFrame(filmLoop);
  }
  function playFilm() {
    stopSpeaking();
    if (film.time >= filmTotal()) film.time = 0;
    film.playing = true;
    film.last = performance.now();
    drawScene(); sayScene(); renderFilmControls();
    requestAnimationFrame(filmLoop);
  }
  function pauseFilm() {
    if (!film.playing) return;
    film.playing = false;
    if (speech) speech.cancel();
    renderFilmControls();
  }
  function toggleFilm() { if (film.playing) pauseFilm(); else playFilm(); }
  function startFilm() {
    $("filmBig").addEventListener("click", function () { playFilm(); $("filmPlay").focus({ preventScroll: true }); });
    $("filmStage").addEventListener("click", toggleFilm);
    document.addEventListener("visibilitychange", function () { if (document.hidden) pauseFilm(); });
    $("filmPlay").addEventListener("click", toggleFilm);
    $("filmSound").addEventListener("click", function () { film.sound = !film.sound; sayScene(); renderFilmControls(); });
    $("filmSeek").addEventListener("input", function () { film.time = Number($("filmSeek").value); drawScene(); sayScene(); renderFilmControls(); });
    $("filmFull").addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen(); else $("film-box").requestFullscreen().catch(function () { /* not allowed here */ });
    });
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
    renderMyths();
    renderTimer();
    renderMore();
    renderVoices();
    stopSpeaking();
    $("filmSeek").setAttribute("aria-label", t(S.film.seek));
    drawScene();
    sayScene();
    renderFilmControls();
    $("shareBtn").hidden = !shareUrl();
    $("shareText").textContent = "";
  }
  buildVessel();
  buildPeople();
  startFilm();
  $("stageBtns").addEventListener("click", function (e) {
    var b = e.target.closest("[data-stage]");
    if (b) { stage = Number(b.getAttribute("data-stage")); renderStages(); }
  });
  $("plateForm").addEventListener("click", onStepClick);

  $("ironSlider").addEventListener("input", renderIron);
  $("chart").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) { group = Number(b.getAttribute("data-group")); renderPeople(); }
  });
  $("have").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) { lastHave = b.getAttribute("data-have"); have[lastHave] = !have[lastHave]; renderMeals(); }
  });
  $("mythList").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var i = b.getAttribute("data-myth");
    guesses[i] = b.getAttribute("data-guess") === "1";
    renderMyths();
    $("myth" + i).focus({ preventScroll: true });
  });
  $("plateSurprise").addEventListener("click", function () {
    plateStep = 0;
    S.plate.groups.forEach(function (g) {        // one or two foods from each group
      var a = Math.floor(Math.random() * g.items.length), b = Math.floor(Math.random() * g.items.length);
      plate[g.id] = a === b || Math.random() < 0.5 ? [g.items[a].id] : [g.items[a].id, g.items[b].id];
    });
    renderPlateForm();
    renderPlate();
  });
  $("startClass").addEventListener("click", function () { startStep(0); });
  $("voicePick").addEventListener("change", function () {
    myVoice[lang] = $("voicePick").value;
    try { localStorage.setItem("anaemia-voice", JSON.stringify(myVoice)); } catch (e) { /* storage not allowed */ }
    $("voiceTest").click();
  });
  $("voiceTest").addEventListener("click", function () { pauseFilm(); stopSpeaking(); speech.speak(utter(t(S.school.voiceSample))); });
  ["online", "offline"].forEach(function (name) { window.addEventListener(name, function () { renderVoices(); renderListen(); renderFilmControls(); }); });
  $("timerNext").addEventListener("click", function () { startStep(timer.step + 1); });
  $("timerEnd").addEventListener("click", endClass);
  $("timerPause").addEventListener("click", function () { pauseClass(!timer.paused); });
  $("timerSound").addEventListener("click", function () {
    film.sound = !film.sound;
    if (!film.sound && speech) speech.cancel();
    if (film.playing) sayScene(); else if (film.sound && !timer.paused) sayCue(cueNow().cue);
    renderFilmControls(); renderTimer();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) pauseClass(true); });
  setInterval(tickClass, 250);
  $("shareBtn").addEventListener("click", share);
  if (speech && speech.addEventListener) speech.addEventListener("voiceschanged", function () { renderListen(); renderFilmControls(); renderVoices(); renderTimer(); });
  window.addEventListener("pagehide", function () { if (speech) speech.cancel(); });

  $("langBtn").addEventListener("click", function () { setLang(otherLang()); });
  $("menuBtn").addEventListener("click", function () { setMenu(!$("nav").classList.contains("open")); });
  $("nav").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("nav").classList.contains("open")) { setMenu(false); $("menuBtn").focus(); }
  });
  $("plateForm").addEventListener("change", onPlateChange);
  $("plateForm").addEventListener("submit", function (e) { e.preventDefault(); });
  $("plateReset").addEventListener("click", function () { plate = {}; plateStep = 0; renderPlateForm(); renderPlate(); });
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
