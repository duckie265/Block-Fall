/* Falling Blocks (2D canvas)
 *
 * Game types:
 * - Tag mode: one player is "it", touch to swap. Tagger loses after 60s. No lava.
 * - Survival mode: lava rises, avoid airborne blocks.
 *
 * Modes: 1–4 player.
 */

/** @typedef {{x:number,y:number,w:number,h:number}} Rect */
/** @typedef {"tag"|"survival"|"pvp"|"race"} GameType */
/** @typedef {"solo"|"duo"|"trio"|"quad"} GameMode */
/** @typedef {"menu"|"playing"} Screen */

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d", { alpha: false });

const scoreEl = document.getElementById("score");
const highscoreEl = document.getElementById("highscore");
const scoreBoxEl = document.getElementById("scoreBox");
const highscoreBoxEl = document.getElementById("highscoreBox");
const tagTimerEl = document.getElementById("tagTimer");
const tagTimeLeftEl = document.getElementById("tagTimeLeft");
const tagTimeCenterEl = document.getElementById("tagTimeCenter");
const questsEl = document.getElementById("quests");
const questsMenuEl = document.getElementById("questsMenu");
const questsMenuListEl = document.getElementById("questsMenuList");
const cosmeticsMenuEl = document.getElementById("cosmeticsMenu");
const cosmeticsMenuListEl = document.getElementById("cosmeticsMenuList");
const shopMenuEl = document.getElementById("shopMenu");
const shopListEl = document.getElementById("shopList");
const shopWalletsEl = document.getElementById("shopWallets");

const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlayTitle");
const overlayBodyEl = document.getElementById("overlayBody");
const gameTypeMenuEl = document.getElementById("gameTypeMenu");
const tagOptionsMenuEl = document.getElementById("tagOptionsMenu");
const reversedMenuEl = document.getElementById("reversedMenu");
const taggerMenuEl = document.getElementById("taggerMenu");
const pvpMenuEl = document.getElementById("pvpMenu");
const modeMenuEl = document.getElementById("modeMenu");
const gameOverActionsEl = document.getElementById("gameOverActions");
const playAgainBtn = document.getElementById("playAgainBtn");
const menuBtn = document.getElementById("menuBtn");
const tagBtn = document.getElementById("tagBtn");
const survivalBtn = document.getElementById("survivalBtn");
const pvpBtn = document.getElementById("pvpBtn");
const taggerWinsBtn = document.getElementById("taggerWinsBtn");
const taggerLosesBtn = document.getElementById("taggerLosesBtn");
const reversedBtn = document.getElementById("reversedBtn");
const reversed23Btn = document.getElementById("reversed23Btn");
const reversed34Btn = document.getElementById("reversed34Btn");
const taggerPickManualBtn = document.getElementById("taggerPickManualBtn");
const taggerPickRandomBtn = document.getElementById("taggerPickRandomBtn");
const tagTime30Btn = document.getElementById("tagTime30Btn");
const tagTime60Btn = document.getElementById("tagTime60Btn");
const tagTime90Btn = document.getElementById("tagTime90Btn");
const tagLavaToggle = document.getElementById("tagLavaToggle");
const tagDeadlyToggle = document.getElementById("tagDeadlyToggle");
const tagOptionsBackBtn = document.getElementById("tagOptionsBackBtn");
const reversedBackBtn = document.getElementById("reversedBackBtn");
const taggerP1Btn = document.getElementById("taggerP1Btn");
const taggerP2Btn = document.getElementById("taggerP2Btn");
const taggerP3Btn = document.getElementById("taggerP3Btn");
const taggerP4Btn = document.getElementById("taggerP4Btn");
const taggerBackBtn = document.getElementById("taggerBackBtn");
const pvp2Btn = document.getElementById("pvp2Btn");
const pvp3Btn = document.getElementById("pvp3Btn");
const pvp4Btn = document.getElementById("pvp4Btn");
const pvpTeamsBtn = document.getElementById("pvpTeamsBtn");
const pvpGunToggle = document.getElementById("pvpGunToggle");
const pvpSwordToggle = document.getElementById("pvpSwordToggle");
const pvpLavaToggle = document.getElementById("pvpLavaToggle");
const pvpDeadlyToggle = document.getElementById("pvpDeadlyToggle");
const pvpBackBtn = document.getElementById("pvpBackBtn");
const pvpKothBtn = document.getElementById("pvpKothBtn");
const infectionBtn = document.getElementById("infectionBtn");
const raceBtn = document.getElementById("raceBtn");
const raceMenuEl = document.getElementById("raceMenu");
const race2Btn = document.getElementById("race2Btn");
const race3Btn = document.getElementById("race3Btn");
const race4Btn = document.getElementById("race4Btn");
const raceBackBtn = document.getElementById("raceBackBtn");
const questsBtn = document.getElementById("questsBtn");
const questsBackBtn = document.getElementById("questsBackBtn");
const cosmeticsBtn = document.getElementById("cosmeticsBtn");
const cosmeticsBackBtn = document.getElementById("cosmeticsBackBtn");
const shopBtn = document.getElementById("shopBtn");
const shopBackBtn = document.getElementById("shopBackBtn");
const mode1Btn = document.getElementById("mode1Btn");
const mode2Btn = document.getElementById("mode2Btn");
const mode3Btn = document.getElementById("mode3Btn");
const mode4Btn = document.getElementById("mode4Btn");
const modeBackBtn = document.getElementById("modeBackBtn");
const mainMenuBtn = document.getElementById("mainMenuBtn");
const survivalOptionsRow = document.getElementById("survivalOptionsRow");
const survivalDeadlyToggle = document.getElementById("survivalDeadlyToggle");

const STORAGE_KEY = "falling_blocks_highscore";

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function aabbIntersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function aabbOverlap(a, b) {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return { ox, oy };
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function segIntersectsSeg(ax, ay, bx, by, cx, cy, dx, dy) {
  const abx = bx - ax;
  const aby = by - ay;
  const cdx = dx - cx;
  const cdy = dy - cy;
  const denom = abx * cdy - aby * cdx;
  if (denom === 0) return false;
  const acx = cx - ax;
  const acy = cy - ay;
  const t = (acx * cdy - acy * cdx) / denom;
  const u = (acx * aby - acy * abx) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

function segIntersectsRect(ax, ay, bx, by, r) {
  if (pointInRect(ax, ay, r) || pointInRect(bx, by, r)) return true;
  const x1 = r.x;
  const y1 = r.y;
  const x2 = r.x + r.w;
  const y2 = r.y + r.h;
  return (
    segIntersectsSeg(ax, ay, bx, by, x1, y1, x2, y1) ||
    segIntersectsSeg(ax, ay, bx, by, x2, y1, x2, y2) ||
    segIntersectsSeg(ax, ay, bx, by, x2, y2, x1, y2) ||
    segIntersectsSeg(ax, ay, bx, by, x1, y2, x1, y1)
  );
}

function drawRoundedRect(ctxRef, x, y, w, h, r, fill, stroke) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctxRef.beginPath();
  ctxRef.moveTo(x + radius, y);
  ctxRef.lineTo(x + w - radius, y);
  ctxRef.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctxRef.lineTo(x + w, y + h - radius);
  ctxRef.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctxRef.lineTo(x + radius, y + h);
  ctxRef.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctxRef.lineTo(x, y + radius);
  ctxRef.quadraticCurveTo(x, y, x + radius, y);
  ctxRef.closePath();
  if (fill) ctxRef.fill();
  if (stroke) ctxRef.stroke();
}

function drawEyeStyle(ctxRef, eyeStyle, x, y, face = 1) {
  ctxRef.save();
  let eyeColor = "rgba(255,255,255,0.9)";
  if (eyeStyle === "red") eyeColor = "rgba(239,68,68,0.95)";
  if (eyeStyle === "glow") {
    ctxRef.shadowBlur = 10;
    ctxRef.shadowColor = "rgba(34,211,238,0.8)";
  }
  if (eyeStyle === "rainbow") {
    const grad = ctxRef.createLinearGradient(x, y, x + 4, y + 4);
    grad.addColorStop(0, "#f43f5e");
    grad.addColorStop(0.33, "#f59e0b");
    grad.addColorStop(0.66, "#22d3ee");
    grad.addColorStop(1, "#a855f7");
    ctxRef.fillStyle = grad;
  } else {
    ctxRef.fillStyle = eyeColor;
  }
  ctxRef.fillRect(x, y, 4, 4);
  if (eyeStyle === "angry") {
    const leftY = face < 0 ? y - 4 : y - 2;
    const rightY = face < 0 ? y - 2 : y - 4;
    ctxRef.strokeStyle = "rgba(0,0,0,0.7)";
    ctxRef.lineWidth = 2;
    ctxRef.beginPath();
    ctxRef.moveTo(x - 1, leftY);
    ctxRef.lineTo(x + 5, rightY);
    ctxRef.stroke();
  } else if (eyeStyle === "wink") {
    ctxRef.strokeStyle = "rgba(0,0,0,0.6)";
    ctxRef.lineWidth = 2;
    ctxRef.beginPath();
    ctxRef.moveTo(x - 1, y + 2);
    ctxRef.lineTo(x + 5, y + 2);
    ctxRef.stroke();
  } else if (eyeStyle === "happy") {
    ctxRef.strokeStyle = "rgba(0,0,0,0.55)";
    ctxRef.lineWidth = 1.5;
    ctxRef.beginPath();
    ctxRef.arc(x + 2, y + 3, 3, 0, Math.PI, false);
    ctxRef.stroke();
  } else if (eyeStyle === "scar") {
    ctxRef.strokeStyle = "rgba(255,255,255,0.8)";
    ctxRef.lineWidth = 1.5;
    ctxRef.beginPath();
    ctxRef.moveTo(x - 1, y + 5);
    ctxRef.lineTo(x + 6, y - 2);
    ctxRef.stroke();
  }
  ctxRef.restore();
}

function nowMs() {
  return performance.now();
}

function randInt(min, max) {
  return Math.floor(lerp(min, max + 1, Math.random()));
}

function readHighscore() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function writeHighscore(v) {
  localStorage.setItem(STORAGE_KEY, String(Math.max(0, Math.floor(v))));
}

function ensureCosmetics(playerId, baseColor) {
  if (!state.cosmetics[playerId]) {
    state.cosmetics[playerId] = {
      colorsUnlocked: new Set([baseColor]),
      eyesUnlocked: new Set(),
      color: baseColor,
      eye: null,
    };
  }
}

function availableCosmeticColors(playerId) {
  const palette = COSMETIC_COLORS.map((c) => c.value);
  const unlocked = state.cosmetics[playerId].colorsUnlocked;
  return palette.filter((c) => !unlocked.has(c));
}

function availableEyes(playerId) {
  const eyes = COSMETIC_EYES.map((e) => e.value);
  const unlocked = state.cosmetics[playerId].eyesUnlocked;
  return eyes.filter((e) => !unlocked.has(e));
}

function pickQuestReward(playerId) {
  const colors = availableCosmeticColors(playerId);
  const eyes = availableEyes(playerId);
  if (!colors.length && !eyes.length) return null;
  if (!eyes.length || (colors.length && Math.random() < 0.7)) {
    return { type: "color", value: colors[Math.floor(Math.random() * colors.length)] };
  }
  return { type: "eye", value: eyes[Math.floor(Math.random() * eyes.length)] };
}

function createQuestForActor(actor) {
  if (!state.questsEnabled) return null;
  const typePool = ["walk", "jump", "double", "wall"];
  const type = typePool[Math.floor(Math.random() * typePool.length)];
  let goal = 0;
  let label = "";
  if (type === "walk") {
    const seq = [1000, 2000, 3000, 5000];
    const idx = state.walkQuestIndex[actor.id] ?? 0;
    goal = seq[idx % seq.length];
    state.walkQuestIndex[actor.id] = idx + 1;
    label = `Walk ${goal}m`;
  } else if (type === "jump") {
    goal = randInt(CONFIG.quests.jumpMin, CONFIG.quests.jumpMax);
    label = `Jump ${goal}x`;
  } else if (type === "double") {
    goal = 1;
    label = "Use double jump";
  } else if (type === "wall") {
    goal = randInt(CONFIG.quests.wallMin, CONFIG.quests.wallMax);
    label = `Touch wall ${goal}x`;
  }
  return {
    type,
    label,
    goal,
    progress: 0,
    reward: pickQuestReward(actor.id),
  };
}

function applyReward(actor, reward) {
  if (!reward) return;
  const cosmetics = state.cosmetics[actor.id];
  if (reward.type === "color") {
    cosmetics.colorsUnlocked.add(reward.value);
    cosmetics.color = reward.value;
    actor.color = reward.value;
  } else if (reward.type === "eye") {
    cosmetics.eyesUnlocked.add(reward.value);
    cosmetics.eye = reward.value;
    actor.eye = reward.value;
  }
}

function colorName(hex) {
  const c = hex.toLowerCase();
  if (c === "#ef4444") return "red";
  if (c === "#38bdf8") return "blue";
  if (c === "#f472b6") return "pink";
  if (c === "#a3e635") return "lime green";
  if (c === "#facc15") return "yellow";
  if (c === "#34d399") return "green";
  if (c === "#22d3ee") return "cyan";
  if (c === "#a855f7") return "purple";
  if (c === "#fb923c") return "orange";
  if (c === "#f59e0b") return "amber";
  if (c === "#f8fafc") return "white";
  if (c === "#111827") return "black";
  return "color";
}

function eyeName(eye) {
  if (eye === "red") return "red eye";
  if (eye === "angry") return "angry brow";
  if (eye === "wink") return "wink";
  if (eye === "happy") return "happy eye";
  if (eye === "glow") return "glow eye";
  if (eye === "scar") return "scar";
  if (eye === "rainbow") return "rainbow eye";
  return "eye";
}

const SHOP_RARITIES = {
  common: { label: "Common", price: 10, color: "rgba(255,255,255,0.7)" },
  uncommon: { label: "Uncommon", price: 20, color: "rgba(34,197,94,0.9)" },
  rare: { label: "Rare", price: 35, color: "rgba(59,130,246,0.9)" },
  epic: { label: "Epic", price: 50, color: "rgba(168,85,247,0.95)" },
  legendary: { label: "Legendary", price: 80, color: "rgba(245,158,11,0.95)" },
};

const COSMETIC_COLORS = [
  { value: "#ef4444", rarity: "common" },
  { value: "#38bdf8", rarity: "common" },
  { value: "#34d399", rarity: "common" },
  { value: "#facc15", rarity: "common" },
  { value: "#f472b6", rarity: "common" },
  { value: "#a3e635", rarity: "uncommon" },
  { value: "#22d3ee", rarity: "uncommon" },
  { value: "#fb923c", rarity: "uncommon" },
  { value: "#a855f7", rarity: "rare" },
  { value: "#f59e0b", rarity: "rare" },
  { value: "#f8fafc", rarity: "epic" },
  { value: "#111827", rarity: "epic" },
];

const COSMETIC_EYES = [
  { value: "red", rarity: "common" },
  { value: "angry", rarity: "common" },
  { value: "wink", rarity: "uncommon" },
  { value: "happy", rarity: "uncommon" },
  { value: "scar", rarity: "rare" },
  { value: "glow", rarity: "epic" },
  { value: "rainbow", rarity: "legendary" },
];

function restockShopForPlayer(playerId) {
  const pickUnique = (pool, count) => {
    const copy = pool.slice();
    const picks = [];
    while (copy.length && picks.length < count) {
      const idx = Math.floor(Math.random() * copy.length);
      picks.push(copy.splice(idx, 1)[0]);
    }
    return picks;
  };
  if (!state.cosmetics[playerId]) ensureCosmetics(playerId, baseColorForId(playerId));
  const cosmetics = state.cosmetics[playerId];
  const colorPool =
    cosmetics && cosmetics.colorsUnlocked.size
      ? COSMETIC_COLORS.filter((entry) => !cosmetics.colorsUnlocked.has(entry.value))
      : COSMETIC_COLORS;
  const eyePool =
    cosmetics && cosmetics.eyesUnlocked.size
      ? COSMETIC_EYES.filter((entry) => !cosmetics.eyesUnlocked.has(entry.value))
      : COSMETIC_EYES;
  const items = [];
  const colorPicks = pickUnique(colorPool.length ? colorPool : COSMETIC_COLORS, 3);
  const eyePicks = pickUnique(eyePool.length ? eyePool : COSMETIC_EYES, 2);
  colorPicks.forEach((entry, i) => {
    const rarityInfo = SHOP_RARITIES[entry.rarity];
    items.push({
      id: `${playerId}-color-${entry.value}-${i}`,
      type: "color",
      value: entry.value,
      rarity: entry.rarity,
      price: rarityInfo.price,
    });
  });
  eyePicks.forEach((entry, i) => {
    const rarityInfo = SHOP_RARITIES[entry.rarity];
    items.push({
      id: `${playerId}-eye-${entry.value}-${i}`,
      type: "eye",
      value: entry.value,
      rarity: entry.rarity,
      price: rarityInfo.price,
    });
  });
  state.shop.byPlayer[playerId] = {
    items,
    nextRestockAt: nowMs() + 3 * 60 * 1000,
    lastUiSecond: null,
  };
}

function buyShopItem(playerId, itemIndex) {
  const stock = state.shop.byPlayer[playerId];
  if (!stock) return;
  const item = stock.items[itemIndex];
  if (!item) return;
  if ((state.money[playerId] || 0) < item.price) return;
  if (!state.cosmetics[playerId]) ensureCosmetics(playerId, baseColorForId(playerId));
  const cosmetics = state.cosmetics[playerId];
  if (!cosmetics) return;
  const alreadyOwned =
    item.type === "color" ? cosmetics.colorsUnlocked.has(item.value) : cosmetics.eyesUnlocked.has(item.value);
  if (alreadyOwned) return;
  if (item.type === "color") cosmetics.colorsUnlocked.add(item.value);
  if (item.type === "eye") cosmetics.eyesUnlocked.add(item.value);
  state.money[playerId] -= item.price;
  updateShopUI();
  updateCosmeticsMenuUI();
}

function updateShopUI() {
  if (!shopListEl || !shopWalletsEl) return;
  const ids = ["p1", "p2", "p3", "p4"];
  shopWalletsEl.innerHTML = "Each player has their own stock.";
  const sections = ids.map((id) => {
    if (!state.shop.byPlayer[id]) restockShopForPlayer(id);
    const stock = state.shop.byPlayer[id];
    const restockIn = Math.max(0, Math.ceil((stock.nextRestockAt - nowMs()) / 1000));
    stock.lastUiSecond = restockIn;
    const cosmetics = state.cosmetics[id];
    const currentColor = cosmetics?.color || baseColorForId(id);
    const currentEye = cosmetics?.eye || null;
    const itemsHtml = stock.items
      .map((item, itemIndex) => {
        const label = item.type === "color" ? `Color ${colorName(item.value)}` : `Eye ${eyeName(item.value)}`;
        const owned =
          item.type === "color" ? cosmetics?.colorsUnlocked.has(item.value) : cosmetics?.eyesUnlocked.has(item.value);
        const canAfford = (state.money[id] || 0) >= item.price;
        const disabled = owned || !canAfford;
        const btnLabel = owned ? "Owned" : canAfford ? `Buy $${item.price}` : `Need $${item.price}`;
        const rarity = SHOP_RARITIES[item.rarity]?.label || "Common";
        const previewColor = item.type === "color" ? item.value : currentColor;
        const previewEye = item.type === "eye" ? item.value : (currentEye || "default");
        const preview = `<div class="cosmetics-preview"><div class="cosmetics-preview__actor" style="--actor-color: ${previewColor};"><div class="cosmetics-preview__eye cosmetics-preview__eye--${previewEye}"></div></div></div>`;
        return `<div class="shop-item">
          <div class="shop-item__row">
            ${preview}
            <div class="shop-item__info">
              <div class="shop-item__title">${label}</div>
              <div class="shop-item__meta">
                <span class="rarity-badge rarity-${item.rarity}">${rarity}</span>
                <span class="shop-item__price">$${item.price}</span>
              </div>
            </div>
          </div>
          <div class="shop-item__actions">
            <button class="shop-buy ${disabled ? "shop-buy--disabled" : "shop-buy--can"}" ${
          disabled ? "disabled" : `data-player="${id}" data-item-index="${itemIndex}"`
        }>${btnLabel}</button>
          </div>
        </div>`;
      })
      .join("");
    return `<section class="shop-player">
      <div class="shop-player__header">
        <div class="shop-player__name">Player ${id[1]}</div>
        <div class="shop-player__wallet">$${state.money[id] || 0}</div>
        <div class="shop-player__timer">Restock in ${restockIn}s</div>
      </div>
      <div class="shop-player__items">${itemsHtml}</div>
    </section>`;
  });
  shopListEl.innerHTML = sections.join("");
  shopListEl.querySelectorAll(".shop-buy[data-player]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const playerId = btn.dataset.player;
      const itemIndex = Number(btn.dataset.itemIndex);
      if (!playerId || Number.isNaN(itemIndex)) return;
      buyShopItem(playerId, itemIndex);
    });
  });
}

function updateShopTimer() {
  const ids = ["p1", "p2", "p3", "p4"];
  let changed = false;
  for (const id of ids) {
    const stock = state.shop.byPlayer[id];
    if (!stock || nowMs() >= stock.nextRestockAt) {
      restockShopForPlayer(id);
      changed = true;
      continue;
    }
    const restockIn = Math.max(0, Math.ceil((stock.nextRestockAt - nowMs()) / 1000));
    if (stock.lastUiSecond !== restockIn) {
      stock.lastUiSecond = restockIn;
      changed = true;
    }
  }
  if (state.screen === "menu" && changed) updateShopUI();
}

function applyCosmeticsToActor(actor) {
  const cosmetics = state.cosmetics[actor.id];
  if (!cosmetics) return;
  actor.color = cosmetics.color;
  actor.eye = cosmetics.eye;
}

function formatQuestProgress(q) {
  if (q.pending) return `Next quest in ${Math.max(0, Math.ceil(q.pendingSeconds))}s`;
  if (q.type === "walk") return `${Math.min(Math.floor(q.progress), q.goal)}/${q.goal}m`;
  if (q.type === "double") return `${Math.min(q.progress, q.goal)}/${q.goal}`;
  return `${Math.min(q.progress, q.goal)}/${q.goal}`;
}

function updateQuestUI() {
  if (!questsEl) return;
  const items = [];
  for (const a of state.actors) {
    if (!a.quest) continue;
    const rewardLabel = a.quest.reward
      ? a.quest.reward.type === "color"
        ? `Reward: ${colorName(a.quest.reward.value)}`
        : `Reward: ${eyeName(a.quest.reward.value)}`
      : "Reward: none";
    items.push(
      `<div class="quest"><div class="quest__title">${a.name}: ${a.quest.label}</div><div>${formatQuestProgress(a.quest)}</div><div class="quest__reward">${rewardLabel}</div></div>`
    );
  }
  questsEl.innerHTML = items.join("");
}

function ensureQuestPreview() {
  if (state.questPreview) return;
  const bases = {
    p1: "#ef4444",
    p2: "#38bdf8",
    p3: "#34d399",
    p4: "#facc15",
  };
  const names = { p1: "Player 1", p2: "Player 2", p3: "Player 3", p4: "Player 4" };
  for (const id of Object.keys(bases)) {
    ensureCosmetics(id, bases[id]);
  }
  state.questPreview = Object.keys(bases).map((id) => {
    const actor = { id, name: names[id] };
    return { name: names[id], quest: createQuestForActor(actor) };
  });
}

function ensureCosmeticsPreview() {
  const bases = {
    p1: "#ef4444",
    p2: "#38bdf8",
    p3: "#34d399",
    p4: "#facc15",
  };
  for (const id of Object.keys(bases)) {
    ensureCosmetics(id, bases[id]);
  }
}

function baseColorForId(id) {
  if (id === "p1") return "#ef4444";
  if (id === "p2") return "#38bdf8";
  if (id === "p3") return "#34d399";
  return "#facc15";
}

function updateCosmeticsMenuUI() {
  if (!cosmeticsMenuListEl) return;
  const rows = [];
  const ids = ["p1", "p2", "p3", "p4"];
  const names = { p1: "Player 1", p2: "Player 2", p3: "Player 3", p4: "Player 4" };
  const allColors = COSMETIC_COLORS.map((c) => c.value);
  const allEyes = COSMETIC_EYES.map((e) => e.value);
  for (const id of ids) {
    const cosmetics = state.cosmetics[id];
    if (!cosmetics) continue;
    const eyeLabel = cosmetics.eye ? cosmetics.eye : "default";
    const preview = `<div class="cosmetics-preview"><div class="cosmetics-preview__actor" style="--actor-color: ${cosmetics.color};"><div class="cosmetics-preview__eye cosmetics-preview__eye--${eyeLabel}"></div></div></div>`;
    const colorButtons = allColors.map((c) => {
      const unlocked = cosmetics.colorsUnlocked.has(c);
      const locked = !unlocked;
      const active = c === cosmetics.color;
      const label = `${colorName(c)}${locked ? " (locked)" : ""}`;
      return `<button class="cosmetics-chip ${active ? "cosmetics-chip--active" : ""} ${locked ? "cosmetics-chip--locked" : ""}" data-player="${id}" data-type="color" data-value="${c}" data-locked="${locked}">${label}</button>`;
    });
    const eyeButtons = ["default", ...allEyes].map((e) => {
      const unlocked = e === "default" ? true : cosmetics.eyesUnlocked.has(e);
      const locked = !unlocked;
      const label = e === "default" ? "Default eye" : `${eyeName(e)}${locked ? " (locked)" : ""}`;
      const active = (e === "default" && !cosmetics.eye) || cosmetics.eye === e;
      return `<button class="cosmetics-chip ${active ? "cosmetics-chip--active" : ""} ${locked ? "cosmetics-chip--locked" : ""}" data-player="${id}" data-type="eye" data-value="${e}" data-locked="${locked}">${label}</button>`;
    });
    rows.push(
      `<div class="cosmetics-row">${preview}<div class="cosmetics-row__title">${names[id]}</div><div class="cosmetics-row__buttons">${colorButtons.join(
        ""
      )}</div><div class="cosmetics-row__buttons">${eyeButtons.join("")}</div></div>`
    );
  }
  cosmeticsMenuListEl.innerHTML = `<div class="cosmetics-list">${rows.join("")}</div>`;
}

function updateQuestMenuUI() {
  if (!questsMenuListEl) return;
  const items = [];
  const source = state.actors.length
    ? state.actors.filter((a) => a.quest).map((a) => ({ name: a.name, quest: a.quest }))
    : (ensureQuestPreview(), state.questPreview || []);
  for (const entry of source) {
    const q = entry.quest;
    if (!q) continue;
    const rewardLabel = q.reward
      ? q.reward.type === "color"
        ? `Reward: ${colorName(q.reward.value)}`
        : `Reward: ${eyeName(q.reward.value)}`
      : "Reward: none";
    items.push(
      `<div class="quest"><div class="quest__title">${entry.name}: ${q.label}</div><div>${formatQuestProgress(q)}</div><div class="quest__reward">${rewardLabel}</div></div>`
    );
  }
  questsMenuListEl.innerHTML = items.join("");
}

function updateQuests(dt) {
  if (!state.questsEnabled) return;
  const now = nowMs();
  for (const a of state.actors) {
    if (!a.alive && state.gameType !== "tag") continue;
    if (!a.quest) a.quest = createQuestForActor(a);
    const q = a.quest;
    if (q.pending) {
      q.pendingSeconds = Math.max(0, (q.readyAt - now) / 1000);
      if (now >= q.readyAt) {
        a.quest = createQuestForActor(a);
      }
      continue;
    }
    if (q.type === "walk") {
      q.progress += Math.abs(a.x - (a.prevX ?? a.x));
    } else if (q.type === "jump") {
      q.progress = a.jumpCount;
    } else if (q.type === "double") {
      q.progress = a.doubleJumpCount;
    } else if (q.type === "wall") {
      const { W } = worldRects();
      const touching = a.x <= CONFIG.wallW || a.x >= W - CONFIG.wallW - CONFIG.actor.w;
      if (touching && now - a.lastWallTouchAt > 450) {
        a.lastWallTouchAt = now;
        q.progress += 1;
      }
    }
    a.prevX = a.x;
    if (q.progress >= q.goal) {
      applyReward(a, q.reward);
      a.jumpCount = 0;
      a.doubleJumpCount = 0;
      a.quest = {
        pending: true,
        readyAt: now + 5 * 60 * 1000,
        pendingSeconds: 5 * 60,
        label: "New quest incoming",
        reward: null,
      };
    }
  }
  updateQuestUI();
  if (state.screen === "menu") updateQuestMenuUI();
}

function fitCanvasToCSSSize() {
  const dpr = Math.max(1, Math.floor(window.devicePixelRatio || 1));
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, Math.floor(rect.width * dpr));
  const h = Math.max(240, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

window.addEventListener("resize", () => fitCanvasToCSSSize());

const CONFIG = {
  groundH: 28,
  wallW: 14,
  actor: {
    w: 26,
    h: 34,
    accel: 2400,
    maxSpeed: 280,
    friction: 2600,
    jumpV: 700,
    gravity: 1800,
    maxFall: 980,
    coyoteMs: 90,
    doubleJumpCooldownMs: 3000,
    doubleJumpBoost: 1.18,
  },
  blocks: {
    minSize: 64,
    maxSize: 96,
    gravity: 1800,
    maxFall: 1400,
  },
  lava: {
    risePxPerSec: 6,
    riseRampPxPerSec: 12,
    rampSeconds: 140,
    glow: 10,
  },
  tag: {
    durationSeconds: 60,
  },
  pvp: {
    bulletSpeed: 620,
    bulletSize: 6,
    gunCooldownMs: 260,
    boomCooldownMs: 2500,
    boomRadius: 120,
    boomDurationMs: 200,
    attackKnockback: 320,
  },
  quests: {
    walkMin: 700,
    walkMax: 1400,
    jumpMin: 4,
    jumpMax: 9,
    wallMin: 2,
    wallMax: 5,
  },
};

const keys = new Set();
const pressed = new Set();
const frame = { dt: 0 };

const state = {
  tPrev: nowMs(),
  screen: "menu",
  gameType: null,
  mode: null,
  tagRule: "taggerLoses",
  tagVariant: "normal",
  reversedTaggers: 0,
  taggerPick: "random",
  manualTaggerId: null,
  pendingMode: null,
  tagDurationSeconds: CONFIG.tag.durationSeconds,
  tagLavaEnabled: false,
  tagDeadlyBlocks: false,
  survivalDeadlyBlocks: true,
  pvpWeapon: "gun",
  pvpLavaEnabled: false,
  pvpDeadlyBlocks: false,
  pvpTeams: false,
  pvpKoth: false,
  kothZone: null,
  kothScores: {},
  kothTarget: 100,
  projectiles: [],
  explosions: [],
  cosmetics: {},
  questPreview: null,
  walkQuestIndex: {},
  questsEnabled: false,
  money: { p1: 0, p2: 0, p3: 0, p4: 0 },
  shop: { byPlayer: {} },
  lastSurvivorId: null,
  score: 0,
  high: readHighscore(),
  seconds: 0,
  lava: { h: 0 },
  blocks: [],
  nextBlockId: 1,
  actors: [],
  taggerId: null,
  taggers: [],
  tagTimeLeft: 0,
  lastTagSwapAt: 0,
  cameraX: 0,
  raceLength: 0,
  raceFinished: false,
};

function worldRects() {
  const W = state.gameType === "race" ? state.raceLength : canvas.width;
  const H = canvas.height;
  const ground = { x: 0, y: H - CONFIG.groundH, w: W, h: CONFIG.groundH };
  const leftWall = state.gameType === "race"
    ? { x: -100, y: 0, w: 1, h: 0 }
    : { x: 0, y: 0, w: CONFIG.wallW, h: H };
  const rightWall = state.gameType === "race"
    ? { x: W + 100, y: 0, w: 1, h: 0 }
    : { x: W - CONFIG.wallW, y: 0, w: CONFIG.wallW, h: H };
  return { W, H, ground, leftWall, rightWall };
}

function lavaRect() {
  const { W, H } = worldRects();
  return { x: 0, y: H - state.lava.h, w: W, h: state.lava.h };
}

function blockRect(b) {
  return { x: b.x, y: b.y, w: b.w, h: b.h };
}

function actorRect(a) {
  return { x: a.x, y: a.y, w: CONFIG.actor.w, h: CONFIG.actor.h };
}

function updateHUD() {
  scoreEl.textContent = String(state.score);
  highscoreEl.textContent = String(state.high);
  if (state.gameType === "tag") {
    scoreBoxEl.classList.add("hud__stat--hidden");
    highscoreBoxEl.classList.add("hud__stat--hidden");
    tagTimerEl.classList.add("hud__stat--hidden");
    tagTimeLeftEl.textContent = String(Math.ceil(state.tagTimeLeft));
    tagTimeCenterEl.classList.remove("tag-time--hidden");
    tagTimeCenterEl.textContent = String(Math.ceil(state.tagTimeLeft));
    if (state.tagTimeLeft <= 10) tagTimeCenterEl.classList.add("tag-time--danger");
    else tagTimeCenterEl.classList.remove("tag-time--danger");
  } else if (state.gameType === "survival") {
    scoreBoxEl.classList.remove("hud__stat--hidden");
    highscoreBoxEl.classList.remove("hud__stat--hidden");
    tagTimerEl.classList.add("hud__stat--hidden");
    tagTimeCenterEl.classList.add("tag-time--hidden");
  } else {
    scoreBoxEl.classList.add("hud__stat--hidden");
    highscoreBoxEl.classList.add("hud__stat--hidden");
    tagTimerEl.classList.add("hud__stat--hidden");
    tagTimeCenterEl.classList.add("tag-time--hidden");
  }
}

function showOverlay(title, body) {
  overlayTitleEl.textContent = title;
  overlayBodyEl.textContent = body;
  overlayEl.classList.remove("overlay--hidden");
}

function hideOverlay() {
  overlayEl.classList.add("overlay--hidden");
}

function hideAllMenus() {
  gameTypeMenuEl.classList.add("overlay__menu--hidden");
  tagOptionsMenuEl.classList.add("overlay__menu--hidden");
  reversedMenuEl.classList.add("overlay__menu--hidden");
  taggerMenuEl.classList.add("overlay__menu--hidden");
  pvpMenuEl.classList.add("overlay__menu--hidden");
  modeMenuEl.classList.add("overlay__menu--hidden");
  if (questsMenuEl) questsMenuEl.classList.add("overlay__menu--hidden");
  cosmeticsMenuEl.classList.add("overlay__menu--hidden");
  shopMenuEl.classList.add("overlay__menu--hidden");
  if (raceMenuEl) raceMenuEl.classList.add("overlay__menu--hidden");
  gameOverActionsEl.classList.add("overlay__actions--hidden");
}

function showGameTypeMenu() {
  state.screen = "menu";
  state.gameType = null;
  state.mode = null;
  showOverlay("Choose game type", "");
  hideAllMenus();
  gameTypeMenuEl.classList.remove("overlay__menu--hidden");
}

function tagOptionsSummary() {
  const taggerLabel = state.taggerPick === "manual" ? "Pick tagger" : "Random tagger";
  const lavaLabel = state.tagLavaEnabled ? "on" : "off";
  const deadlyLabel = state.tagDeadlyBlocks ? "on" : "off";
  return `Tagger: ${taggerLabel}\nTag time: ${state.tagDurationSeconds}s\nLava rises: ${lavaLabel}\nDeadly blocks: ${deadlyLabel}`;
}

function showTagOptionsMenu() {
  state.screen = "menu";
  showOverlay("Tag mode options", tagOptionsSummary());
  tagLavaToggle.checked = state.tagLavaEnabled;
  tagDeadlyToggle.checked = state.tagDeadlyBlocks;
  hideAllMenus();
  tagOptionsMenuEl.classList.remove("overlay__menu--hidden");
}

function showReversedMenu() {
  state.screen = "menu";
  showOverlay("Reversed options", "");
  hideAllMenus();
  reversedMenuEl.classList.remove("overlay__menu--hidden");
}

function showModeMenu(title, body, forTag) {
  state.screen = "menu";
  showOverlay(title, body);
  hideAllMenus();
  modeMenuEl.classList.remove("overlay__menu--hidden");
  mode1Btn.style.display = forTag ? "none" : "";
  modeBackBtn.style.display = "";
  if (state.gameType === "survival") {
    survivalOptionsRow.style.display = "";
    survivalDeadlyToggle.checked = state.survivalDeadlyBlocks;
  } else {
    survivalOptionsRow.style.display = "none";
  }
}

function showTaggerMenu(mode) {
  state.screen = "menu";
  state.pendingMode = mode;
  showOverlay("Choose tagger", "");
  hideAllMenus();
  taggerMenuEl.classList.remove("overlay__menu--hidden");
  taggerP1Btn.style.display = "";
  taggerP2Btn.style.display = mode === "duo" || mode === "trio" || mode === "quad" ? "" : "none";
  taggerP3Btn.style.display = mode === "trio" || mode === "quad" ? "" : "none";
  taggerP4Btn.style.display = mode === "quad" ? "" : "none";
}

function showGameOverMenu(title, body) {
  state.screen = "menu";
  showOverlay(title, body);
  hideAllMenus();
  gameOverActionsEl.classList.remove("overlay__actions--hidden");
}

function showPvpMenu() {
  state.screen = "menu";
  showOverlay("PVP mode options", "");
  pvpGunToggle.checked = state.pvpWeapon === "gun";
  pvpSwordToggle.checked = state.pvpWeapon === "boom";
  pvpLavaToggle.checked = state.pvpLavaEnabled;
  pvpDeadlyToggle.checked = state.pvpDeadlyBlocks;
  hideAllMenus();
  pvpMenuEl.classList.remove("overlay__menu--hidden");
}

function showQuestsMenu() {
  if (!questsMenuEl || !questsMenuListEl) return;
  state.screen = "menu";
  showOverlay("Quests", "");
  hideAllMenus();
  questsMenuEl.classList.remove("overlay__menu--hidden");
  updateQuestMenuUI();
}

function showShopMenu() {
  state.screen = "menu";
  showOverlay("Shop", "");
  hideAllMenus();
  shopMenuEl.classList.remove("overlay__menu--hidden");
  ensureCosmeticsPreview();
  ["p1", "p2", "p3", "p4"].forEach((id) => {
    if (!state.shop.byPlayer[id]) restockShopForPlayer(id);
  });
  updateShopUI();
}

function showCosmeticsMenu() {
  state.screen = "menu";
  showOverlay("Cosmetics", "");
  hideAllMenus();
  cosmeticsMenuEl.classList.remove("overlay__menu--hidden");
  ensureCosmeticsPreview();
  updateCosmeticsMenuUI();
}

function showRaceMenu() {
  state.screen = "menu";
  showOverlay("Race", "Race to the finish flag! Dodge the falling blocks.");
  hideAllMenus();
  raceMenuEl.classList.remove("overlay__menu--hidden");
}

function clearInput() {
  keys.clear();
  pressed.clear();
}

function startGame(gameType, mode) {
  state.gameType = gameType;
  state.mode = mode;
  state.pendingMode = null;
  state.screen = "playing";
  hideOverlay();
  gameTypeMenuEl.classList.add("overlay__menu--hidden");
  modeMenuEl.classList.add("overlay__menu--hidden");
  gameOverActionsEl.classList.add("overlay__actions--hidden");
  clearInput();
  resetWorldForMode(gameType, mode);
}

function endGame(title, reason) {
  if (state.score > state.high) {
    state.high = state.score;
    writeHighscore(state.high);
  }
  updateHUD();
  const scoreLine = state.gameType === "survival" ? `\nScore: ${state.score}  Highscore: ${state.high}` : "";
  showGameOverMenu(title, `${reason}${scoreLine}`);
}

function modeLabel() {
  if (state.gameType === "tag") return state.tagVariant === "infection" ? "Infection" : "Tag";
  if (state.gameType === "pvp") return state.pvpKoth ? "King of the Hill" : "PVP";
  if (state.gameType === "race") return "Race";
  return "Survival";
}

function awardMoney(ids, amount) {
  for (const id of ids) {
    if (!(id in state.money)) state.money[id] = 0;
    state.money[id] += amount;
  }
}

function winGame(winnerName, winnerIds = []) {
  if (winnerIds.length) awardMoney(winnerIds, 10);
  updateHUD();
  const bonus = winnerIds.length ? " +$10" : "";
  showGameOverMenu(`${winnerName.toUpperCase()} WON${bonus}`, `Mode: ${modeLabel()}`);
  if (state.screen === "menu") updateShopUI();
}

function resetWorldForMode(gameType, mode) {
  state.score = 0;
  state.seconds = 0;
  state.lava.h = 0;
  state.blocks.length = 0;
  state.cameraX = 0;
  state.raceFinished = false;
  state.kothZone = null;
  state.kothScores = {};
  state.projectiles.length = 0;
  state.explosions.length = 0;
  state.nextBlockId = 1;
  state.actors.length = 0;
  state.taggerId = null;
  state.taggers = [];
  state.tagTimeLeft = gameType === "tag"
    ? (state.tagVariant === "infection" ? 30 : state.tagDurationSeconds)
    : 0;
  state.lastTagSwapAt = 0;

  const { W, H, ground } = worldRects();
  const y0 = ground.y - CONFIG.actor.h - 2;

  state.actors.push({
    id: "p1",
    kind: "p1",
    name: "Player 1",
    color: "#ef4444",
    x: CONFIG.wallW + 46,
    y: y0,
    vx: 0,
    vy: 0,
    onGround: true,
    coyote: CONFIG.actor.coyoteMs,
    lastJumpAtMs: 0,
    doubleCooldownUntil: 0,
    didAirJump: false,
    alive: true,
    face: 1,
    team: 1,
    lastAttackAtMs: 0,
    jumpCount: 0,
    doubleJumpCount: 0,
    lastWallTouchAt: 0,
    prevX: null,
    quest: null,
    eye: null,
  });
  ensureCosmetics("p1", "#ef4444");

  if (mode === "duo" || mode === "trio" || mode === "quad") {
    state.actors.push({
      id: "p2",
      kind: "p2",
      name: "Player 2",
      color: "#38bdf8",
      x: CONFIG.wallW + 130,
      y: y0,
      vx: 0,
      vy: 0,
      onGround: true,
      coyote: CONFIG.actor.coyoteMs,
      lastJumpAtMs: 0,
      doubleCooldownUntil: 0,
      didAirJump: false,
      alive: true,
      face: 1,
      team: 1,
      lastAttackAtMs: 0,
      jumpCount: 0,
      doubleJumpCount: 0,
      lastWallTouchAt: 0,
      prevX: null,
      quest: null,
      eye: null,
    });
    ensureCosmetics("p2", "#38bdf8");
  }

  if (mode === "trio" || mode === "quad") {
    state.actors.push({
      id: "p3",
      kind: "p3",
      name: "Player 3",
      color: "#34d399",
      x: CONFIG.wallW + 214,
      y: y0,
      vx: 0,
      vy: 0,
      onGround: true,
      coyote: CONFIG.actor.coyoteMs,
      lastJumpAtMs: 0,
      doubleCooldownUntil: 0,
      didAirJump: false,
      alive: true,
      face: 1,
      team: 1,
      lastAttackAtMs: 0,
      jumpCount: 0,
      doubleJumpCount: 0,
      lastWallTouchAt: 0,
      prevX: null,
      quest: null,
      eye: null,
    });
    ensureCosmetics("p3", "#34d399");
  }

  if (mode === "quad") {
    state.actors.push({
      id: "p4",
      kind: "p4",
      name: "Player 4",
      color: "#facc15",
      x: CONFIG.wallW + 298,
      y: y0,
      vx: 0,
      vy: 0,
      onGround: true,
      coyote: CONFIG.actor.coyoteMs,
      lastJumpAtMs: 0,
      doubleCooldownUntil: 0,
      didAirJump: false,
      alive: true,
      face: 1,
      team: 1,
      lastAttackAtMs: 0,
      jumpCount: 0,
      doubleJumpCount: 0,
      lastWallTouchAt: 0,
      prevX: null,
      quest: null,
      eye: null,
    });
    ensureCosmetics("p4", "#facc15");
  }

  if (gameType === "tag") {
    const humans = state.actors;
    if (state.tagVariant === "reversed" && state.reversedTaggers > 0) {
      const shuffled = humans.slice().sort(() => Math.random() - 0.5);
      state.taggers = shuffled.slice(0, state.reversedTaggers).map((a) => a.id);
      state.taggerId = state.taggers[0] || null;
    } else if (state.taggerPick === "manual" && state.manualTaggerId) {
      const picked = humans.find((a) => a.id === state.manualTaggerId);
      if (picked) {
        state.taggerId = picked.id;
        state.taggers = [picked.id];
      } else {
        const idx = Math.floor(Math.random() * humans.length);
        state.taggerId = humans[idx].id;
        state.taggers = [state.taggerId];
      }
    } else {
      const idx = Math.floor(Math.random() * humans.length);
      state.taggerId = humans[idx].id;
      state.taggers = [state.taggerId];
    }
  }

  state.lastSurvivorId = null;
  if (gameType === "pvp") {
    const leftX = CONFIG.wallW + 46;
    const rightX = W - CONFIG.wallW - CONFIG.actor.w - 46;
    const midX = Math.floor((leftX + rightX) / 2);
    const p4X = Math.floor(lerp(leftX, rightX, 1 / 3));
    const p3X = Math.floor(lerp(leftX, rightX, 2 / 3));
    const teamGap = 52;
    const teamLeftA = leftX;
    const teamLeftB = leftX + teamGap;
    const teamRightB = rightX;
    const teamRightA = rightX - teamGap;
    for (const a of state.actors) {
      if (state.pvpTeams && mode === "quad") {
        if (a.id === "p1") a.x = teamLeftA;
        if (a.id === "p2") a.x = teamLeftB;
        if (a.id === "p3") a.x = teamRightA;
        if (a.id === "p4") a.x = teamRightB;
      } else {
        if (a.id === "p1") a.x = leftX;
        if (a.id === "p2") a.x = rightX;
        if (a.id === "p3") a.x = mode === "trio" ? midX : p3X;
        if (a.id === "p4") a.x = p4X;
      }
      a.face = a.x < W / 2 ? 1 : -1;
    }
  }

  if (gameType === "pvp") {
    if (state.pvpTeams) {
      for (const a of state.actors) {
        if (a.id === "p3" || a.id === "p4") a.team = 2;
        else a.team = 1;
      }
    } else {
      for (const a of state.actors) a.team = a.id;
    }
  }

  if (gameType === "pvp" && state.pvpKoth) {
    const zoneW = 120;
    const zoneH = 100;
    state.kothZone = {
      x: Math.floor(W / 2 - zoneW / 2),
      y: ground.y - zoneH,
      w: zoneW,
      h: zoneH,
    };
    state.kothScores = {};
    for (const a of state.actors) state.kothScores[a.id] = 0;
  }

  if (gameType === "race") {
    state.raceLength = 5000;
    state.cameraX = 0;
    for (const a of state.actors) {
      a.x = 60;
      a.face = 1;
    }
    generateRaceCourse();
  }

  for (const a of state.actors) {
    const cosmetics = state.cosmetics[a.id];
    if (cosmetics) applyCosmeticsToActor(a);
    if (!a.quest) a.quest = createQuestForActor(a);
  }

  updateHUD();
  if (gameType !== "race") spawnBlock();
}

function spawnBlock() {
  const { W } = worldRects();
  const size = Math.floor(lerp(CONFIG.blocks.minSize, CONFIG.blocks.maxSize, Math.random()));
  const xMin = CONFIG.wallW + 6;
  const xMax = W - CONFIG.wallW - size - 6;
  const x = Math.floor(lerp(xMin, xMax, Math.random()));
  const y = -size - Math.random() * 180;
  const palette = ["#c84c0c", "#e09050", "#f8b800", "#48b048", "#68b8ff", "#f83800", "#fbd000", "#a040a0"];
  const color = palette[Math.floor(Math.random() * palette.length)];
  state.blocks.push({
    id: state.nextBlockId++,
    x, y, w: size, h: size,
    vy: 0,
    airborne: true,
    landedAtMs: 0,
    color,
  });
}

function scoreLand() {
  if (state.gameType === "pvp" || state.gameType === "race") return;
  state.score += 1;
  if (state.score > state.high) state.high = state.score;
  updateHUD();
}

function landingSurfaceYForBlock(b) {
  const { ground, H } = worldRects();
  let bestSurfaceY = ground.y;
  const currentBottom = b.y + b.h;
  for (const other of state.blocks) {
    if (other === b || other.airborne) continue;
    const ox = Math.min(b.x + b.w, other.x + other.w) - Math.max(b.x, other.x);
    if (ox <= 0) continue;
    if (other.y >= currentBottom - 0.5) bestSurfaceY = Math.min(bestSurfaceY, other.y);
  }
  return clamp(bestSurfaceY, 0, H);
}

function updateBlocks(dt) {
  const { H } = worldRects();
  for (const b of state.blocks) {
    if (!b.airborne) continue;
    b.vy = Math.min(CONFIG.blocks.maxFall, b.vy + CONFIG.blocks.gravity * dt);
    const nextY = b.y + b.vy * dt;
    const surfaceY = landingSurfaceYForBlock(b);
    const nextBottom = nextY + b.h;
    const landed = nextBottom >= surfaceY;
    if (landed) {
      b.y = surfaceY - b.h;
      b.vy = 0;
      b.airborne = false;
      b.landedAtMs = nowMs();
      scoreLand();
      if (state.gameType !== "race") spawnBlock();
    } else {
      b.y = nextY;
    }
    if (b.y > H + 200) {
      b.y = H + 200;
      b.airborne = false;
      b.vy = 0;
    }
  }
}

function updateLava(dt) {
  if (state.gameType === "tag" && !state.tagLavaEnabled) return;
  if (state.gameType === "pvp" && !state.pvpLavaEnabled) return;
  if (state.gameType === "race") return;
  state.seconds += dt;
  const t = clamp(state.seconds / CONFIG.lava.rampSeconds, 0, 1);
  const rise = lerp(CONFIG.lava.risePxPerSec, CONFIG.lava.riseRampPxPerSec, t);
  state.lava.h += rise * dt;
  const { H } = worldRects();
  state.lava.h = clamp(state.lava.h, 0, H - 8);
}

function consumePressed(matchers) {
  for (const m of matchers) {
    if (pressed.has(m)) {
      pressed.delete(m);
      return true;
    }
  }
  return false;
}

function isDown(matchers) {
  for (const m of matchers) if (keys.has(m)) return true;
  return false;
}

function resolveActorHorizontal(actor, rect, solids, dt) {
  rect.x += actor.vx * dt;
  for (const s of solids) {
    if (!aabbIntersects(rect, s)) continue;
    const { ox } = aabbOverlap(rect, s);
    if (ox <= 0) continue;
    if (rect.x + rect.w / 2 < s.x + s.w / 2) rect.x -= ox;
    else rect.x += ox;
    actor.vx = 0;
  }
  actor.x = rect.x;
  return rect;
}

function resolveActorVertical(actor, rect, solids, groundTopY, dt) {
  rect.y += actor.vy * dt;
  actor.onGround = false;
  for (const s of solids) {
    if (!aabbIntersects(rect, s)) continue;
    const { oy } = aabbOverlap(rect, s);
    if (oy <= 0) continue;
    if (rect.y + rect.h / 2 < s.y + s.h / 2) {
      rect.y -= oy;
      actor.vy = 0;
      actor.onGround = true;
      actor.coyote = CONFIG.actor.coyoteMs;
    } else {
      rect.y += oy;
      actor.vy = Math.max(0, actor.vy);
    }
  }
  const groundPen = rect.y + rect.h - groundTopY;
  if (groundPen > 0) {
    rect.y -= groundPen;
    actor.vy = 0;
    actor.onGround = true;
    actor.coyote = CONFIG.actor.coyoteMs;
  }
  actor.y = rect.y;
  return rect;
}

function resolveActorStuck(actor, rect, solids, groundTopY, W) {
  const intersectsAny = solids.some((s) => aabbIntersects(rect, s));
  if (!intersectsAny) return rect;

  const candidates = [];
  const intersecting = solids.filter((s) => aabbIntersects(rect, s));
  for (const s of intersecting) {
    candidates.push({ x: rect.x, y: s.y - rect.h - 1 });
    candidates.push({ x: s.x - rect.w - 1, y: rect.y });
    candidates.push({ x: s.x + s.w + 1, y: rect.y });
  }
  candidates.push({ x: rect.x, y: groundTopY - rect.h });

  for (const c of candidates) {
    const test = { x: clamp(c.x, 0, W - rect.w), y: clamp(c.y, -200, groundTopY - rect.h), w: rect.w, h: rect.h };
    if (test.y + test.h > groundTopY + 0.1) continue;
    if (solids.some((s) => aabbIntersects(test, s))) continue;
    actor.x = test.x;
    actor.y = test.y;
    return test;
  }
  return rect;
}

function applyActorPhysics(actor, dt, input) {
  const { W, ground, leftWall, rightWall } = worldRects();
  let ax = 0;
  if (input.left && !input.right) ax = -CONFIG.actor.accel;
  if (input.right && !input.left) ax = CONFIG.actor.accel;
  if (input.left && !input.right) actor.face = -1;
  if (input.right && !input.left) actor.face = 1;
  if (ax !== 0) actor.vx = clamp(actor.vx + ax * dt, -CONFIG.actor.maxSpeed, CONFIG.actor.maxSpeed);
  else {
    const f = CONFIG.actor.friction * dt;
    if (Math.abs(actor.vx) <= f) actor.vx = 0;
    else actor.vx -= Math.sign(actor.vx) * f;
  }
  actor.vy = Math.min(CONFIG.actor.maxFall, actor.vy + CONFIG.actor.gravity * dt);
  if (!actor.onGround) actor.coyote = Math.max(0, actor.coyote - dt * 1000);
  if (input.jump && (actor.onGround || actor.coyote > 0)) {
    actor.vy = -CONFIG.actor.jumpV;
    actor.onGround = false;
    actor.coyote = 0;
    actor.lastJumpAtMs = nowMs();
    actor.jumpCount += 1;
  } else if (input.jump && !actor.onGround && actor.coyote <= 0) {
    const now = nowMs();
    if (!actor.didAirJump && now >= actor.doubleCooldownUntil) {
      actor.vy = -CONFIG.actor.jumpV * CONFIG.actor.doubleJumpBoost;
      actor.onGround = false;
      actor.didAirJump = true;
      actor.doubleCooldownUntil = now + CONFIG.actor.doubleJumpCooldownMs;
      actor.lastJumpAtMs = now;
      actor.doubleJumpCount += 1;
    }
  }
  const solids = [leftWall, rightWall];
  for (const b of state.blocks) if (!b.airborne) solids.push(blockRect(b));
  let rect = actorRect(actor);
  rect = resolveActorHorizontal(actor, rect, solids, dt);
  rect = resolveActorVertical(actor, rect, solids, ground.y, dt);
  actor.x = clamp(actor.x, 0, W - CONFIG.actor.w);
  actor.y = clamp(actor.y, -200, ground.y - CONFIG.actor.h);
  if (actor.onGround) actor.didAirJump = false;
  if ((state.gameType === "tag" && !state.tagDeadlyBlocks) || (state.gameType === "pvp" && !state.pvpDeadlyBlocks)) {
    rect = actorRect(actor);
    rect = resolveActorStuck(actor, rect, solids, ground.y, W);
  }
}

function humanInput(actor) {
  if (actor.kind === "p1") {
    return { left: isDown(["a", "A"]), right: isDown(["d", "D"]), jump: consumePressed(["w", "W", " "]), attack: consumePressed(["q", "Q"]) };
  }
  if (actor.kind === "p2") {
    return { left: isDown(["ArrowLeft"]), right: isDown(["ArrowRight"]), jump: consumePressed(["ArrowUp"]), attack: consumePressed(["/", "?"]) };
  }
  if (actor.kind === "p3") {
    return { left: isDown(["j", "J"]), right: isDown(["l", "L"]), jump: consumePressed(["i", "I"]), attack: consumePressed(["o", "O"]) };
  }
  if (actor.kind === "p4") {
    return {
      left: isDown(["f", "F"]),
      right: isDown(["h", "H"]),
      jump: consumePressed(["t", "T"]),
      attack: consumePressed(["y", "Y"]),
    };
  }
  return { left: false, right: false, jump: false, attack: false };
}

function updateActors(dt) {
  for (const a of state.actors) {
    if ((state.gameType === "pvp" || state.gameType === "survival") && !a.alive) continue;
    const input = humanInput(a);
    applyActorPhysics(a, dt, input);
    if (state.gameType === "pvp" && input.attack) handleAttack(a);
  }
}

function handleAttack(actor) {
  if (state.gameType !== "pvp") return;
  const now = nowMs();
  if (state.pvpWeapon === "gun") {
    if (now - actor.lastAttackAtMs < CONFIG.pvp.gunCooldownMs) return;
    actor.lastAttackAtMs = now;
    spawnBullet(actor);
  } else {
    if (now - actor.lastAttackAtMs < CONFIG.pvp.boomCooldownMs) return;
    actor.lastAttackAtMs = now;
    boomAttack(actor);
  }
}

function spawnBullet(actor) {
  const { W } = worldRects();
  const dir = actor.face || 1;
  const x = actor.x + CONFIG.actor.w / 2 + dir * (CONFIG.actor.w / 2 + 2);
  const y = actor.y + CONFIG.actor.h * 0.5;
  state.projectiles.push({
    x,
    y,
    vx: dir * CONFIG.pvp.bulletSpeed,
    ownerId: actor.id,
    team: actor.team,
  });
  if (x < -20 || x > W + 20) return;
}

function boomAttack(actor) {
  state.explosions.push({
    x: actor.x + CONFIG.actor.w / 2,
    y: actor.y + CONFIG.actor.h / 2,
    r: CONFIG.pvp.boomRadius,
    ownerId: actor.id,
    team: actor.team,
    createdAt: nowMs(),
  });
}

function updateProjectiles(dt) {
  const { W, H, leftWall, rightWall } = worldRects();
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const p = state.projectiles[i];
    p.x += p.vx * dt;
    const pr = { x: p.x - CONFIG.pvp.bulletSize / 2, y: p.y - CONFIG.pvp.bulletSize / 2, w: CONFIG.pvp.bulletSize, h: CONFIG.pvp.bulletSize };
    if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) {
      state.projectiles.splice(i, 1);
      continue;
    }
    if (aabbIntersects(pr, leftWall) || aabbIntersects(pr, rightWall)) {
      state.projectiles.splice(i, 1);
      continue;
    }
    let blocked = false;
    for (const b of state.blocks) {
      if (aabbIntersects(pr, blockRect(b))) {
        blocked = true;
        break;
      }
    }
    if (blocked) {
      state.projectiles.splice(i, 1);
      continue;
    }
    for (const a of state.actors) {
      if (!a.alive) continue;
      if (a.team === p.team) continue;
      if (aabbIntersects(pr, actorRect(a))) {
        a.alive = false;
        if (p.ownerId) awardMoney([p.ownerId], 5);
        state.projectiles.splice(i, 1);
        checkPvpEnd();
        break;
      }
    }
  }
}

function updateExplosions() {
  if (state.gameType !== "pvp") return;
  const now = nowMs();
  for (let i = state.explosions.length - 1; i >= 0; i -= 1) {
    const e = state.explosions[i];
    if (now - e.createdAt > CONFIG.pvp.boomDurationMs) {
      state.explosions.splice(i, 1);
      continue;
    }
    for (const a of state.actors) {
      if (!a.alive || a.id === e.ownerId) continue;
      if (a.team === e.team) continue;
      const ar = actorRect(a);
      const ax = ar.x + ar.w / 2;
      const ay = ar.y + ar.h / 2;
      const dist = Math.hypot(ax - e.x, ay - e.y);
      if (dist <= e.r) {
        let blocked = false;
        for (const b of state.blocks) {
          if (segIntersectsRect(e.x, e.y, ax, ay, blockRect(b))) {
            blocked = true;
            break;
          }
        }
        if (blocked) continue;
        a.alive = false;
        if (e.ownerId) awardMoney([e.ownerId], 5);
        a.vx = Math.sign(ax - e.x) * CONFIG.pvp.attackKnockback;
        a.vy = -CONFIG.actor.jumpV * 0.4;
        checkPvpEnd();
      }
    }
  }
}


function checkPvpEnd() {
  if (state.gameType !== "pvp") return;
  if (state.pvpKoth) return;
  const alive = state.actors.filter((a) => a.alive);
  if (!alive.length) {
    endGame("Draw", "No one survived.");
    return;
  }
  if (state.pvpTeams) {
    const teams = new Set(alive.map((a) => a.team));
    if (teams.size <= 1) {
      const teamId = alive[0].team;
      const winners = alive.filter((a) => a.team === teamId).map((a) => a.id);
      winGame(`Team ${teamId}`, winners);
    }
  } else if (alive.length === 1) {
    winGame(alive[0].name, [alive[0].id]);
  }
}

function updateTag(dt) {
  if (state.gameType !== "tag") return;

  if (state.tagVariant === "infection") {
    state.tagTimeLeft -= dt;
    const timeLeft = Math.max(0, Math.ceil(state.tagTimeLeft));
    tagTimeLeftEl.textContent = String(timeLeft);
    tagTimeCenterEl.textContent = String(timeLeft);
    if (timeLeft <= 10) tagTimeCenterEl.classList.add("tag-time--danger");
    else tagTimeCenterEl.classList.remove("tag-time--danger");
    const survivors = state.actors.filter((p) => !state.taggers.includes(p.id));
    if (survivors.length === 0) {
      const originalInfector = state.actors.find((a) => a.id === state.taggerId);
      const name = originalInfector ? originalInfector.name : "INFECTOR";
      winGame(name, [state.taggerId]);
      return;
    }
    if (state.tagTimeLeft <= 0) {
      if (survivors.length > 0) {
        const label = survivors.length === 1 ? survivors[0].name : "SURVIVORS";
        winGame(label, survivors.map((a) => a.id));
      } else {
        const originalInfector = state.actors.find((a) => a.id === state.taggerId);
        const name = originalInfector ? originalInfector.name : "INFECTOR";
        winGame(name, [state.taggerId]);
      }
      return;
    }
    const now = nowMs();
    if (now - state.lastTagSwapAt < 350) return;
    const taggerIds = state.taggers;
    const taggers = state.actors.filter((a) => taggerIds.includes(a.id));
    for (const tagger of taggers) {
      for (const a of state.actors) {
        if (taggerIds.includes(a.id)) continue;
        if (aabbIntersects(actorRect(tagger), actorRect(a))) {
          state.taggers.push(a.id);
          state.lastTagSwapAt = now;
          return;
        }
      }
    }
    return;
  }

  state.tagTimeLeft -= dt;
  const timeLeft = Math.max(0, Math.ceil(state.tagTimeLeft));
  tagTimeLeftEl.textContent = String(timeLeft);
  tagTimeCenterEl.textContent = String(timeLeft);
  if (timeLeft <= 10) tagTimeCenterEl.classList.add("tag-time--danger");
  else tagTimeCenterEl.classList.remove("tag-time--danger");
  if (state.tagTimeLeft <= 0) {
    const taggerIds = state.taggers.length ? state.taggers : [state.taggerId].filter(Boolean);
    const taggers = state.actors.filter((a) => taggerIds.includes(a.id));
    const nonTaggers = state.actors.filter((a) => !taggerIds.includes(a.id));
    if (state.tagRule === "taggerWins") {
      const label = taggers.length === 1 ? taggers[0].name : "TAGGERS";
      winGame(label, taggers.map((a) => a.id));
    } else {
      const label = nonTaggers.length === 1 ? nonTaggers[0].name : "PLAYERS";
      winGame(label, nonTaggers.map((a) => a.id));
    }
    return;
  }
  const now = nowMs();
  if (now - state.lastTagSwapAt < 350) return;
  const taggerIds = state.taggers.length ? state.taggers : [state.taggerId].filter(Boolean);
  const taggers = state.actors.filter((a) => taggerIds.includes(a.id));
  if (!taggers.length) return;
  for (const tagger of taggers) {
    const taggerRect = actorRect(tagger);
    for (const a of state.actors) {
      if (taggerIds.includes(a.id)) continue;
      if (aabbIntersects(taggerRect, actorRect(a))) {
        if (state.tagVariant === "reversed") {
          const idx = state.taggers.indexOf(tagger.id);
          if (idx !== -1) {
            state.taggers[idx] = a.id;
          } else if (!state.taggers.includes(a.id)) {
            state.taggers.push(a.id);
          }
        } else {
          state.taggerId = a.id;
          state.taggers = [a.id];
        }
        state.lastTagSwapAt = now;
        return;
      }
    }
  }
}

function isHitFromAbove(actor, block) {
  if (!block.airborne || block.vy <= 0) return false;
  const ar = actorRect(actor);
  const br = blockRect(block);
  if (!aabbIntersects(ar, br)) return false;
  // Only count as lethal if the falling block is above the player.
  return br.y + br.h <= ar.y + ar.h * 0.9;
}

function checkHazardsAndMaybeEnd() {
  const lava = lavaRect();
  if (state.gameType === "tag") {
    updateTag(frame.dt);
    if (state.tagLavaEnabled) {
      for (const a of state.actors) {
        if (aabbIntersects(actorRect(a), lava)) {
          endGame("Game Over", `${a.name} touched lava.`);
          return;
        }
      }
    }
    if (state.tagDeadlyBlocks) {
      for (const a of state.actors) {
        for (const b of state.blocks) {
          if (isHitFromAbove(a, b)) {
            endGame("Game Over", `${a.name} got hit by airborne block.`);
            return;
          }
        }
      }
    }
    return;
  }
  if (state.gameType === "pvp") {
    if (state.pvpLavaEnabled) {
      for (const a of state.actors) {
        if (!a.alive) continue;
        if (aabbIntersects(actorRect(a), lava)) {
          a.alive = false;
        }
      }
    }
    if (state.pvpDeadlyBlocks) {
      for (const a of state.actors) {
        if (!a.alive) continue;
        for (const b of state.blocks) {
          if (isHitFromAbove(a, b)) {
            a.alive = false;
            break;
          }
        }
      }
    }
    checkPvpEnd();
    return;
  }
  if (state.gameType === "survival") {
    const isSolo = state.mode === "solo";
    for (const a of state.actors) {
      if (!a.alive) continue;
      if (aabbIntersects(actorRect(a), lava)) {
        if (isSolo) {
          endGame("Game Over", `${a.name} touched lava.`);
          return;
        }
        a.alive = false;
        continue;
      }
      if (state.survivalDeadlyBlocks) {
        for (const b of state.blocks) {
          if (isHitFromAbove(a, b)) {
            if (isSolo) {
              endGame("Game Over", `${a.name} got hit by airborne block.`);
              return;
            }
            a.alive = false;
            break;
          }
        }
      }
    }
    if (!isSolo) {
      const alive = state.actors.filter((a) => a.alive);
      if (alive.length === 1) {
        state.lastSurvivorId = alive[0].id;
      }
      if (!alive.length) {
        if (state.lastSurvivorId) {
          const winner = state.actors.find((a) => a.id === state.lastSurvivorId);
          winGame(winner ? winner.name : "PLAYER", [state.lastSurvivorId]);
        } else {
          endGame("Game Over", "No one survived.");
        }
      }
    }
  }
}

function drawBackground() {
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.fillStyle = "#5c94fc";
  ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.7;
  const camOff = state.gameType === "race" ? state.cameraX * 0.2 : 0;
  const clouds = [
    [80, 60, 48, 16, 72, 68, 64, 12],
    [320, 40, 56, 14, 312, 48, 72, 10],
    [620, 55, 44, 16, 612, 63, 60, 12],
    [850, 35, 50, 14, 842, 43, 66, 10],
  ];
  for (const c of clouds) {
    const ox = ((c[0] - camOff) % (cw + 100) + cw + 100) % (cw + 100) - 50;
    const ox2 = ((c[4] - camOff) % (cw + 100) + cw + 100) % (cw + 100) - 50;
    ctx.fillRect(ox, c[1], c[2], c[3]);
    ctx.fillRect(ox2, c[5], c[6], c[7]);
  }
  ctx.restore();
}

function drawBrick(x, y, w, h) {
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(x + 2, y + 2, w * 0.4, 3);
}

function drawWorld() {
  const { W, H, ground, leftWall, rightWall } = worldRects();
  const cam = state.gameType === "race" ? state.cameraX : 0;
  ctx.save();
  ctx.translate(-cam, 0);

  ctx.fillStyle = "#48b048";
  ctx.fillRect(ground.x, ground.y, ground.w, ground.h);
  ctx.fillStyle = "#c84c0c";
  ctx.fillRect(leftWall.x, leftWall.y, leftWall.w, leftWall.h);
  ctx.fillRect(rightWall.x, rightWall.y, rightWall.w, rightWall.h);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(leftWall.x, leftWall.y, leftWall.w, leftWall.h);
  ctx.strokeRect(rightWall.x, rightWall.y, rightWall.w, rightWall.h);

  for (const b of state.blocks) {
    if (b.airborne) continue;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(b.x + 2, b.y + 2, b.w * 0.35, 3);
  }

  for (const b of state.blocks) {
    if (!b.airborne) continue;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.save();
    ctx.strokeStyle = "#fbd000";
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(b.x + 2, b.y + 2, b.w * 0.35, 3);
    ctx.restore();
  }

  if (state.gameType === "pvp") {
    ctx.save();
    ctx.fillStyle = "#fbd000";
    for (const p of state.projectiles) {
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.restore();
  }

  if (state.gameType === "pvp") {
    ctx.save();
    for (const e of state.explosions) {
      const life = clamp((nowMs() - e.createdAt) / CONFIG.pvp.boomDurationMs, 0, 1);
      const r = e.r * (0.7 + 0.3 * life);
      ctx.globalAlpha = 0.9 * (1 - life);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#fbd000";
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#f83800";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const a of state.actors) {
    if (state.gameType !== "tag" && !a.alive) continue;
    const isTagger = state.gameType === "tag" && state.taggers.includes(a.id);
    ctx.fillStyle = a.color;
    if (isTagger) {
      ctx.save();
      ctx.shadowColor = a.color;
      ctx.shadowBlur = 24;
    }
    drawRoundedRect(ctx, a.x, a.y, CONFIG.actor.w, CONFIG.actor.h, 6, true, false);
    if (state.gameType === "pvp" && state.pvpTeams) {
      ctx.save();
      ctx.lineWidth = 4;
      ctx.shadowBlur = 10;
      ctx.shadowColor = a.team === 1 ? "rgba(255,120,120,0.8)" : "rgba(96,165,250,0.8)";
      ctx.strokeStyle = a.team === 1 ? "rgba(255,80,80,0.98)" : "rgba(59,130,246,0.98)";
      drawRoundedRect(ctx, a.x + 1, a.y + 1, CONFIG.actor.w - 2, CONFIG.actor.h - 2, 5, false, true);
      ctx.restore();
    }
    if (isTagger) ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    const eyeX = a.face < 0 ? a.x + 6 : a.x + CONFIG.actor.w - 10;
    drawEyeStyle(ctx, a.eye, eyeX, a.y + 10, a.face);
    if (isTagger) {
      const arrowScale = 3;
      const arrowW = 6 * arrowScale;
      const arrowH = 10 * arrowScale;
      const arrowX = a.x + CONFIG.actor.w / 2;
      const arrowY = a.y - 8 - arrowH;
      ctx.save();
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY);
      ctx.lineTo(arrowX - arrowW, arrowY - arrowH);
      ctx.lineTo(arrowX + arrowW, arrowY - arrowH);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = 0.95;
    const label = a.kind === "p1" ? "P1" : a.kind === "p2" ? "P2" : a.kind === "p3" ? "P3" : "P4";
    const tagLabel = isTagger ? " IT" : "";
    ctx.fillText(label + tagLabel, a.x + 2, a.y - 4);
    ctx.restore();

    const now = nowMs();
    if (now < a.doubleCooldownUntil) {
      const remaining = a.doubleCooldownUntil - now;
      const frac = clamp(remaining / CONFIG.actor.doubleJumpCooldownMs, 0, 1);
      const barW = CONFIG.actor.w - 2;
      const barH = 8;
      const barX = a.x + 1;
      const barY = a.y + CONFIG.actor.h * 0.5;
      ctx.save();
      ctx.fillStyle = "#000";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = "#fbd000";
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);
      ctx.fillStyle = "#fbd000";
      ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * frac), barH - 2);
      ctx.restore();
    }
  }

  if ((state.gameType !== "tag" || state.tagLavaEnabled) && state.lava.h > 0) {
    const lava = lavaRect();
    const lavaGrad = ctx.createLinearGradient(0, lava.y, 0, lava.y + lava.h);
    lavaGrad.addColorStop(0, "#f8a800");
    lavaGrad.addColorStop(0.3, "#f86800");
    lavaGrad.addColorStop(1, "#c82000");
    ctx.fillStyle = lavaGrad;
    ctx.fillRect(lava.x, lava.y, lava.w, lava.h);
    const t = nowMs() * 0.003;
    ctx.fillStyle = "#fbd000";
    ctx.globalAlpha = 0.6;
    for (let wx = 0; wx < W; wx += 16) {
      const bobY = Math.sin(t + wx * 0.15) * 3;
      ctx.fillRect(wx, lava.y + bobY - 2, 10, 4);
    }
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#fff";
    for (let wx = 8; wx < W; wx += 24) {
      const bobY = Math.cos(t + wx * 0.12) * 2;
      ctx.fillRect(wx, lava.y + bobY + 4, 6, 2);
    }
    ctx.globalAlpha = 1;
  }

  if (state.gameType === "race") {
    const finishX = state.raceLength - 80;
    const gy = ground.y;
    const flagH = 160;
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.fillRect(finishX, gy - flagH, 6, flagH);
    ctx.fillStyle = "#f83800";
    const flagW = 40;
    const flagTH = 30;
    ctx.beginPath();
    ctx.moveTo(finishX + 6, gy - flagH);
    ctx.lineTo(finishX + 6 + flagW, gy - flagH + flagTH / 2);
    ctx.lineTo(finishX + 6, gy - flagH + flagTH);
    ctx.closePath();
    ctx.fill();
    const checkSize = 10;
    ctx.fillStyle = "#000";
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 2; col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(finishX - checkSize * 2 + col * checkSize, gy - (row + 1) * checkSize, checkSize, checkSize);
        }
      }
    }
    ctx.fillStyle = "#fff";
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 2; col++) {
        if ((row + col) % 2 === 1) {
          ctx.fillRect(finishX - checkSize * 2 + col * checkSize, gy - (row + 1) * checkSize, checkSize, checkSize);
        }
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

function updateRace() {
  if (state.gameType !== "race" || state.raceFinished) return;
  let maxX = 0;
  for (const a of state.actors) {
    if (a.x > maxX) maxX = a.x;
  }
  const target = maxX - canvas.width * 0.35;
  state.cameraX = clamp(target, 0, state.raceLength - canvas.width);
  const finishX = state.raceLength - 80;
  for (const a of state.actors) {
    if (a.x + CONFIG.actor.w >= finishX) {
      state.raceFinished = true;
      winGame(a.name, [a.id]);
      return;
    }
    if (a.x < state.cameraX - 40) {
      a.x = state.cameraX - 40;
      a.vx = Math.max(a.vx, 0);
    }
  }
}

function generateRaceCourse() {
  const H = canvas.height;
  const groundY = H - CONFIG.groundH;
  const finishX = state.raceLength - 200;
  const palette = ["#c84c0c", "#e09050", "#f8b800", "#48b048", "#68b8ff", "#f83800", "#fbd000", "#a040a0"];
  const count = Math.floor(state.raceLength / 60);
  for (let i = 0; i < count; i++) {
    const size = Math.floor(lerp(40, 70, Math.random()));
    const x = 200 + Math.random() * (finishX - 300);
    const onGround = Math.random() < 0.5;
    const y = onGround
      ? groundY - size
      : groundY - size - 40 - Math.random() * (groundY * 0.5);
    const color = palette[Math.floor(Math.random() * palette.length)];
    state.blocks.push({
      id: state.nextBlockId++,
      x, y, w: size, h: size,
      vy: 0,
      airborne: false,
      landedAtMs: nowMs(),
      color,
    });
  }
}

function tick() {
  fitCanvasToCSSSize();
  const t = nowMs();
  const dt = clamp((t - state.tPrev) / 1000, 0, 1 / 24);
  state.tPrev = t;
  frame.dt = dt;

  if (state.screen === "playing") {
    updateBlocks(dt);
    updateLava(dt);
    updateActors(dt);
    if (state.gameType === "pvp") updateProjectiles(dt);
    if (state.gameType === "pvp") updateExplosions();
    if (state.gameType === "race") updateRace();
    checkHazardsAndMaybeEnd();
  }
  updateShopTimer();

  drawBackground();
  drawWorld();
  pressed.clear();
  requestAnimationFrame(tick);
}

window.addEventListener("keydown", (e) => {
  const key = e.key;
  keys.add(key);
  pressed.add(key);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) e.preventDefault();

  if (state.screen === "menu") {
    if (state.gameType === null) {
      if (key.toLowerCase() === "t") tagBtn.click();
      if (key.toLowerCase() === "s") survivalBtn.click();
      if (key.toLowerCase() === "p") pvpBtn.click();
    } else {
      if (key === "1" && mode1Btn.style.display !== "none") handleModeSelect("solo");
      if (key === "2") handleModeSelect("duo");
      if (key === "3") handleModeSelect("trio");
      if (key === "4") handleModeSelect("quad");
      if (key.toLowerCase() === "r" && state.mode) startGame(state.gameType, state.mode);
    }
  }
  if (state.screen === "playing" && key.toLowerCase() === "r" && state.mode) startGame(state.gameType, state.mode);
});

window.addEventListener("keyup", (e) => keys.delete(e.key));

tagBtn.addEventListener("click", () => {
  state.gameType = "tag";
  showTagOptionsMenu();
});

survivalBtn.addEventListener("click", () => {
  state.gameType = "survival";
  showModeMenu("Survival mode – choose players", "1–4 players. Lava rises, avoid airborne blocks.", false);
});

pvpBtn.addEventListener("click", () => {
  state.gameType = "pvp";
  showPvpMenu();
});

if (taggerWinsBtn) {
  taggerWinsBtn.addEventListener("click", () => {
    state.tagRule = "taggerWins";
    state.tagVariant = "normal";
    state.reversedTaggers = 0;
    overlayBodyEl.textContent = tagOptionsSummary();
    showModeMenu("Tag mode – choose players", "2, 3, or 4 players.", true);
  });
}

taggerLosesBtn.addEventListener("click", () => {
  state.tagRule = "taggerLoses";
  state.tagVariant = "normal";
  state.reversedTaggers = 0;
  overlayBodyEl.textContent = tagOptionsSummary();
  showModeMenu("Tag mode – choose players", "2, 3, or 4 players.", true);
});

reversedBtn.addEventListener("click", () => {
  state.tagRule = "taggerWins";
  state.tagVariant = "reversed";
  state.taggerPick = "random";
  state.manualTaggerId = null;
  overlayBodyEl.textContent = tagOptionsSummary();
  showReversedMenu();
});

reversed23Btn.addEventListener("click", () => {
  state.tagRule = "taggerWins";
  state.tagVariant = "reversed";
  state.reversedTaggers = 2;
  startGame("tag", "trio");
});

reversed34Btn.addEventListener("click", () => {
  state.tagRule = "taggerWins";
  state.tagVariant = "reversed";
  state.reversedTaggers = 3;
  startGame("tag", "quad");
});

function handleModeSelect(mode) {
  if (state.gameType === "tag" && state.taggerPick === "manual") {
    showTaggerMenu(mode);
    return;
  }
  startGame(state.gameType, mode);
}

mode1Btn.addEventListener("click", () => handleModeSelect("solo"));
mode2Btn.addEventListener("click", () => handleModeSelect("duo"));
mode3Btn.addEventListener("click", () => handleModeSelect("trio"));
mode4Btn.addEventListener("click", () => handleModeSelect("quad"));
modeBackBtn.addEventListener("click", () => {
  if (state.gameType === "tag") showTagOptionsMenu();
  else showGameTypeMenu();
});
mainMenuBtn.addEventListener("click", () => showGameTypeMenu());

playAgainBtn.addEventListener("click", () => {
  if (state.gameType && state.mode) startGame(state.gameType, state.mode);
});

menuBtn.addEventListener("click", () => showGameTypeMenu());

taggerPickManualBtn.addEventListener("click", () => {
  state.taggerPick = "manual";
  overlayBodyEl.textContent = tagOptionsSummary();
});

taggerPickRandomBtn.addEventListener("click", () => {
  state.taggerPick = "random";
  overlayBodyEl.textContent = tagOptionsSummary();
});

tagLavaToggle.addEventListener("change", () => {
  state.tagLavaEnabled = tagLavaToggle.checked;
  overlayBodyEl.textContent = tagOptionsSummary();
});

tagDeadlyToggle.addEventListener("change", () => {
  state.tagDeadlyBlocks = tagDeadlyToggle.checked;
  overlayBodyEl.textContent = tagOptionsSummary();
});

tagTime30Btn.addEventListener("click", () => {
  state.tagDurationSeconds = 30;
  overlayBodyEl.textContent = tagOptionsSummary();
});

tagTime60Btn.addEventListener("click", () => {
  state.tagDurationSeconds = 60;
  overlayBodyEl.textContent = tagOptionsSummary();
});

tagTime90Btn.addEventListener("click", () => {
  state.tagDurationSeconds = 90;
  overlayBodyEl.textContent = tagOptionsSummary();
});

taggerP1Btn.addEventListener("click", () => {
  state.manualTaggerId = "p1";
  if (state.pendingMode) startGame("tag", state.pendingMode);
});

taggerP2Btn.addEventListener("click", () => {
  state.manualTaggerId = "p2";
  if (state.pendingMode) startGame("tag", state.pendingMode);
});

taggerP3Btn.addEventListener("click", () => {
  state.manualTaggerId = "p3";
  if (state.pendingMode) startGame("tag", state.pendingMode);
});

taggerP4Btn.addEventListener("click", () => {
  state.manualTaggerId = "p4";
  if (state.pendingMode) startGame("tag", state.pendingMode);
});

taggerBackBtn.addEventListener("click", () => {
  showModeMenu("Tag mode – choose players", "2, 3, or 4 players.", true);
});

tagOptionsBackBtn.addEventListener("click", () => {
  showGameTypeMenu();
});

reversedBackBtn.addEventListener("click", () => {
  showTagOptionsMenu();
});

pvp2Btn.addEventListener("click", () => {
  state.pvpTeams = false;
  state.pvpKoth = false;
  startGame("pvp", "duo");
});

pvp3Btn.addEventListener("click", () => {
  state.pvpTeams = false;
  state.pvpKoth = false;
  startGame("pvp", "trio");
});

pvp4Btn.addEventListener("click", () => {
  state.pvpTeams = false;
  state.pvpKoth = false;
  startGame("pvp", "quad");
});

pvpTeamsBtn.addEventListener("click", () => {
  state.pvpTeams = true;
  state.pvpKoth = false;
  startGame("pvp", "quad");
});

function setPvpWeapon(weapon) {
  state.pvpWeapon = weapon;
  pvpGunToggle.checked = weapon === "gun";
  pvpSwordToggle.checked = weapon === "boom";
}

pvpGunToggle.addEventListener("change", () => {
  if (pvpGunToggle.checked) setPvpWeapon("gun");
  else setPvpWeapon("boom");
});

pvpSwordToggle.addEventListener("change", () => {
  if (pvpSwordToggle.checked) setPvpWeapon("boom");
  else setPvpWeapon("gun");
});

pvpLavaToggle.addEventListener("change", () => {
  state.pvpLavaEnabled = pvpLavaToggle.checked;
});

pvpDeadlyToggle.addEventListener("change", () => {
  state.pvpDeadlyBlocks = pvpDeadlyToggle.checked;
});

survivalDeadlyToggle.addEventListener("change", () => {
  state.survivalDeadlyBlocks = survivalDeadlyToggle.checked;
});

pvpBackBtn.addEventListener("click", () => {
  showGameTypeMenu();
});


infectionBtn.addEventListener("click", () => {
  state.tagRule = "taggerLoses";
  state.tagVariant = "infection";
  state.taggerPick = "random";
  state.manualTaggerId = null;
  showModeMenu("Infection – choose players", "2–4 players. Infected spread! Last survivor wins.", true);
});

raceBtn.addEventListener("click", () => {
  state.gameType = "race";
  showRaceMenu();
});

race2Btn.addEventListener("click", () => startGame("race", "duo"));
race3Btn.addEventListener("click", () => startGame("race", "trio"));
race4Btn.addEventListener("click", () => startGame("race", "quad"));
raceBackBtn.addEventListener("click", () => showGameTypeMenu());

shopBtn.addEventListener("click", () => {
  showShopMenu();
});

shopBackBtn.addEventListener("click", () => {
  showGameTypeMenu();
});

if (questsBtn) {
  questsBtn.addEventListener("click", () => {
    showQuestsMenu();
  });
}

if (questsBackBtn) {
  questsBackBtn.addEventListener("click", () => {
    showGameTypeMenu();
  });
}

cosmeticsBtn.addEventListener("click", () => {
  showCosmeticsMenu();
});

cosmeticsBackBtn.addEventListener("click", () => {
  showGameTypeMenu();
});

cosmeticsMenuListEl.addEventListener("click", (e) => {
  const target = e.target.closest(".cosmetics-chip");
  if (!target) return;
  if (target.dataset.locked === "true") return;
  const playerId = target.dataset.player;
  const type = target.dataset.type;
  const value = target.dataset.value;
  const cosmetics = state.cosmetics[playerId];
  if (!cosmetics) return;
  if (type === "color") {
    cosmetics.color = value;
  } else if (type === "eye") {
    cosmetics.eye = value === "default" ? null : value;
  }
  for (const a of state.actors) {
    if (a.id === playerId) applyCosmeticsToActor(a);
  }
  updateCosmeticsMenuUI();
});


function boot() {
  state.high = readHighscore();
  updateHUD();
  showGameTypeMenu();
  requestAnimationFrame(() => {
    state.tPrev = nowMs();
    tick();
  });
}

boot();
