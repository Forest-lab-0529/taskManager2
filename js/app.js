import { store, formatDateStr, getYesterdayStr } from "./store.js";
import { MONSTER_MASTER, getHalfMonthCycleInfo } from "./monsters.js";

// アプリ状態
let currentUser = null; // { role: 'child' | 'parent', childId?: string }
let selectedQuestDate = formatDateStr();
let selectedScheduleDate = formatDateStr();
let adminTargetChildId = "child_1";
let adminQuestDate = formatDateStr();

// 初期化
document.addEventListener("DOMContentLoaded", () => {
  initEventListeners();
  renderLoginScreen();
});

function showToast(htmlMsg, duration = 3200) {
  const toast = document.getElementById("fx-toast");
  toast.innerHTML = htmlMsg;
  toast.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add("hidden");
  }, duration);
}

// 画面遷移
function switchScreen(screenId) {
  document.querySelectorAll(".screen").forEach(el => el.classList.add("hidden"));
  const target = document.getElementById(screenId);
  if (target) target.classList.remove("hidden");

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.target === screenId);
  });

  if (screenId === "screen-quests") renderQuestsScreen();
  if (screenId === "screen-schedule") renderScheduleScreen();
  if (screenId === "screen-rewards") renderRewardsScreen();
  if (screenId === "screen-admin") renderAdminScreen();
}

// SCR-001: ログイン画面描画
function renderLoginScreen() {
  const grid = document.getElementById("child-login-buttons");
  grid.innerHTML = "";
  store.state.users.filter(u => u.role === "child").forEach(child => {
    const btn = document.createElement("button");
    btn.className = "party-card-btn";
    btn.innerHTML = `
      <span class="avatar-big">${child.avatar}</span>
      <strong>${child.name}</strong>
      <small>Lv.${child.level} / ${child.points}G</small>
    `;
    btn.onclick = () => loginAsChild(child.id);
    grid.appendChild(btn);
  });
}

function loginAsChild(childId) {
  currentUser = { role: "child", childId };
  adminTargetChildId = childId;
  applyRoleUI();
  switchScreen("screen-quests");
}

function loginAsParent() {
  const pin = document.getElementById("parent-pin-input").value.trim();
  if (pin !== store.state.parentPin) {
    alert("PINコードがちがいます（初期PIN: 1234）");
    return;
  }
  currentUser = { role: "parent" };
  applyRoleUI();
  switchScreen("screen-admin");
}

function logout() {
  currentUser = null;
  document.getElementById("bottom-nav").classList.add("hidden");
  document.getElementById("header-points-box").classList.add("hidden");
  document.getElementById("btn-notif").classList.add("hidden");
  document.getElementById("current-role-badge").textContent = "未ログイン";
  switchScreen("screen-login");
  renderLoginScreen();
}

function applyRoleUI() {
  const nav = document.getElementById("bottom-nav");
  const adminNavBtn = document.getElementById("nav-admin-btn");
  const pointsBox = document.getElementById("header-points-box");
  const notifBtn = document.getElementById("btn-notif");
  const roleBadge = document.getElementById("current-role-badge");

  nav.classList.remove("hidden");

  if (currentUser.role === "child") {
    const child = store.state.users.find(u => u.id === currentUser.childId);
    roleBadge.textContent = `${child.avatar} ${child.name}`;
    pointsBox.classList.remove("hidden");
    // 子供には親管理メニューアイコンを完全に非表示
    adminNavBtn.classList.add("hidden");
    notifBtn.classList.add("hidden");
    updateHeaderPoints();
  } else {
    roleBadge.textContent = "👑 ギルドマスター(親)";
    pointsBox.classList.add("hidden");
    adminNavBtn.classList.remove("hidden");
    notifBtn.classList.remove("hidden");
    updateNotifBadge();
  }
}

function updateHeaderPoints() {
  if (!currentUser || currentUser.role !== "child") return;
  const child = store.state.users.find(u => u.id === currentUser.childId);
  if (child) {
    document.getElementById("header-points-val").textContent = child.points;
  }
}

function updateNotifBadge() {
  const unread = store.state.notifications.filter(n => !n.isRead).length;
  const badge = document.getElementById("notif-badge");
  if (unread > 0) {
    badge.textContent = unread;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

// SCR-002: クエスト＆モンスターバトル描画
function getActiveChildForView() {
  if (currentUser.role === "child") {
    return store.state.users.find(u => u.id === currentUser.childId);
  }
  return store.state.users.find(u => u.id === adminTargetChildId) || store.state.users[0];
}

function renderQuestsScreen() {
  store.ensureCycleUpToDate();
  const child = getActiveChildForView();
  const cycleInfo = getHalfMonthCycleInfo();
  const mc = store.state.monsterCycle;
  const monster = MONSTER_MASTER.find(m => m.id === mc.monsterId) || MONSTER_MASTER[0];
  const hpState = mc.childHpMap[child.id] || { currentHp: monster.maxHp, isDefeated: false };

  // バトルステージ更新
  document.getElementById("battle-cycle-label").textContent = cycleInfo.label;
  document.getElementById("monster-name-label").textContent = monster.name;
  document.getElementById("hero-avatar").textContent = child.avatar;
  document.getElementById("hero-name-label").textContent = child.name;
  document.getElementById("hero-level-val").textContent = child.level;

  const expProgress = child.totalExp % 100;
  document.getElementById("hero-exp-fill").style.width = `${expProgress}%`;

  const boostBadge = document.getElementById("exp-boost-badge");
  const monsterAvatar = document.getElementById("monster-avatar");
  const monsterHpContainer = document.getElementById("monster-hp-container");
  const defeatedBanner = document.getElementById("monster-defeated-banner");

  if (hpState.isDefeated) {
    // 討伐後は更新日まで出現しない＋EXPアップ表示
    monsterAvatar.textContent = "💨";
    monsterAvatar.classList.remove("monster-anim");
    monsterHpContainer.classList.add("hidden");
    defeatedBanner.classList.remove("hidden");
    boostBadge.textContent = `EXP +${mc.postDefeatExpBoostPct}%UP中!`;
    boostBadge.classList.remove("hidden");
  } else {
    monsterAvatar.textContent = monster.emoji;
    monsterAvatar.classList.add("monster-anim");
    monsterHpContainer.classList.remove("hidden");
    defeatedBanner.classList.add("hidden");
    boostBadge.classList.add("hidden");

    // 数値は表示せずバーのみ更新
    const hpPct = Math.max(0, Math.min(100, (hpState.currentHp / monster.maxHp) * 100));
    document.getElementById("monster-hp-fill").style.width = `${hpPct}%`;
  }

  // 日付表示と操作可否（当日と前日のみ達成可能）
  const today = formatDateStr();
  const yesterday = getYesterdayStr();
  const isEditableDate = (selectedQuestDate === today || selectedQuestDate === yesterday);
  const labelSuffix = selectedQuestDate === today ? " (きょう)" : (selectedQuestDate === yesterday ? " (きのう)" : "");
  document.getElementById("quest-target-date-text").textContent = `${selectedQuestDate}${labelSuffix}`;
  document.getElementById("quest-date-lock-badge").classList.toggle("hidden", isEditableDate);

  // クエスト一覧描画
  const listEl = document.getElementById("quest-list-container");
  listEl.innerHTML = "";

  const targetQuests = store.state.quests.filter(
    q => q.childId === child.id && q.date === selectedQuestDate && q.isEnabled
  );

  let completedCount = 0;

  if (targetQuests.length === 0) {
    listEl.innerHTML = `<div class="rpg-window"><p class="hint-text">この日のクエストはありません。</p></div>`;
  } else {
    targetQuests.forEach(q => {
      const log = store.state.questLogs[`${child.id}_${q.id}`];
      const isDone = !!(log && log.isCompleted);
      if (isDone) completedCount++;

      const card = document.createElement("div");
      card.className = `quest-card ${isDone ? "completed" : ""}`;

      let bonusTag = "";
      if (log && log.bonusRate > 0) {
        bonusTag = `<span class="tag-bonus">🎲 +${log.bonusRate}%ボーナス確定!</span>`;
      }

      card.innerHTML = `
        <div class="quest-info">
          <h4>${isDone ? "✅" : "⚔️"} ${q.title}</h4>
          <div class="quest-rewards-meta">
            <span class="tag-gold">🪙 ${isDone ? log.awardedPoints : q.basePoints}G</span>
            <span class="tag-exp">✨ ${isDone ? log.awardedExp : q.baseExp} EXP</span>
            ${bonusTag}
          </div>
        </div>
        <div>
          <button class="rpg-btn small ${isDone ? "success" : "primary"}" ${!isEditableDate ? "disabled" : ""}>
            ${isDone ? "達成ずみ(取消)" : "たっせい！"}
          </button>
        </div>
      `;

      const actionBtn = card.querySelector("button");
      actionBtn.onclick = () => handleToggleQuest(child.id, q.id);
      listEl.appendChild(card);
    });
  }

  document.getElementById("quest-progress-summary").textContent = `${completedCount} / ${targetQuests.length} 達成`;
  updateHeaderPoints();
}

function handleToggleQuest(childId, questId) {
  const result = store.toggleQuestCompletion(childId, questId);
  if (!result) return;
  if (result.error) {
    alert(result.error);
    return;
  }

  const ticker = document.getElementById("battle-log-ticker");
  const monsterBox = document.getElementById("monster-sprite-box");

  if (result.action === "completed") {
    // ヒット演出
    monsterBox.classList.remove("shake-hit");
    void monsterBox.offsetWidth;
    monsterBox.classList.add("shake-hit");

    let msg = `⚔️「${result.quest.title}」達成！ +${result.awardedPoints}G / モンスターに ${result.awardedExp} ダメージ！`;
    if (result.bonusRate > 0) {
      msg = `🎰 ラッキーボーナス +${result.bonusRate}%！ ` + msg;
      showToast(`🎲 ランダムボーナス +${result.bonusRate}% 発生！<br>合計 <strong>${result.awardedPoints} G</strong> ゲット！`);
    }
    if (result.justDefeatedMonster) {
      msg = `🎉 ${result.monster.name} を とうばつした！特別ボーナス +${result.defeatBonusAwarded}G 獲得！`;
      showToast(`🏆 モンスターとうばつ成功！<br>特別ボーナス <strong>+${result.defeatBonusAwarded} G</strong> ゲット！<br>次回更新まで経験値UP！`, 4200);
    }
    ticker.textContent = msg;
  } else {
    ticker.textContent = `↩️「${result.quest.title}」の達成を取り消しました。`;
  }

  renderQuestsScreen();
}

// SCR-003: Outlook風スケジュールタイムライン
function renderScheduleScreen() {
  document.getElementById("sched-date-title").textContent = selectedScheduleDate;

  const dayEvents = store.state.events.filter(ev => ev.date === selectedScheduleDate);
  const unscheduledListEl = document.getElementById("unscheduled-events-list");
  const gridEl = document.getElementById("timeline-grid");

  unscheduledListEl.innerHTML = "";
  gridEl.innerHTML = "";

  // 06:00 〜 22:00 の時間枠グリッド生成
  const startHour = 6;
  const endHour = 22;
  for (let h = startHour; h < endHour; h++) {
    const row = document.createElement("div");
    row.className = "time-slot-row";
    row.innerHTML = `
      <div class="time-label">${String(h).padStart(2, "0")}:00</div>
      <div class="time-lane"></div>
    `;
    gridEl.appendChild(row);
  }

  const overlay = document.createElement("div");
  overlay.className = "events-overlay";
  gridEl.appendChild(overlay);

  const overflowEvents = [];
  const timedEvents = [];

  dayEvents.forEach(ev => {
    if (ev.isUnscheduled || !ev.startTime || !ev.endTime) {
      overflowEvents.push(ev);
    } else {
      const startMin = timeToMinutes(ev.startTime);
      const endMin = Math.max(startMin + 30, timeToMinutes(ev.endTime));
      timedEvents.push({ ...ev, startMin, endMin });
    }
  });

  // 時間重複（かぶり）判定とレーン割り当て（3つまでは横幅等分、4つ目以降は時間未定エリアへ）
  timedEvents.sort((a, b) => a.startMin - b.startMin || (b.endMin - b.startMin) - (a.endMin - a.startMin));

  // 重複グループ（クラスタ）ごとに処理
  const clusters = [];
  timedEvents.forEach(ev => {
    let placedCluster = null;
    for (const cluster of clusters) {
      if (cluster.some(item => isOverlap(item, ev))) {
        placedCluster = cluster;
        break;
      }
    }
    if (placedCluster) {
      placedCluster.push(ev);
    } else {
      clusters.push([ev]);
    }
  });

  clusters.forEach(cluster => {
    // レーン割り当て（0, 1, 2 までがタイムライン表示、3以上はあふれ枠へ）
    const lanes = [];
    const visibleInCluster = [];

    cluster.forEach(ev => {
      let laneIdx = 0;
      while (lanes[laneIdx] && lanes[laneIdx].some(placed => isOverlap(placed, ev))) {
        laneIdx++;
      }
      if (laneIdx < 3) {
        if (!lanes[laneIdx]) lanes[laneIdx] = [];
        lanes[laneIdx].push(ev);
        ev._laneIdx = laneIdx;
        visibleInCluster.push(ev);
      } else {
        // 4件目以上の重複は時間未定エリアへ表示
        overflowEvents.push({ ...ev, _overflowReason: "重複4件目〜" });
      }
    });

    const totalCols = Math.min(3, lanes.length);
    visibleInCluster.forEach(ev => {
      const topPx = Math.max(0, ev.startMin - startHour * 60);
      const heightPx = Math.max(28, ev.endMin - ev.startMin);
      const widthPct = 100 / totalCols;
      const leftPct = ev._laneIdx * widthPct;

      const block = document.createElement("div");
      block.className = "timeline-event-block";
      block.style.top = `${topPx}px`;
      block.style.height = `${heightPx}px`;
      block.style.width = `calc(${widthPct}% - 4px)`;
      block.style.left = `calc(${leftPct}% + 2px)`;
      block.innerHTML = `
        <div class="ev-time">${ev.startTime}〜${ev.endTime}</div>
        <div class="ev-title">${ev.title}</div>
      `;
      overlay.appendChild(block);
    });
  });

  // 時間未定・あふれ枠描画
  if (overflowEvents.length === 0) {
    unscheduledListEl.innerHTML = `<span class="hint-text">該当する予定はありません</span>`;
  } else {
    overflowEvents.forEach(ev => {
      const chip = document.createElement("div");
      chip.className = "unsched-chip";
      const timeBadge = ev.startTime ? `[${ev.startTime}〜] ` : "";
      chip.textContent = `${timeBadge}${ev.title}`;
      unscheduledListEl.appendChild(chip);
    });
  }
}

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

function isOverlap(a, b) {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

// SCR-004: ごほうびショップ描画
function renderRewardsScreen() {
  const child = getActiveChildForView();
  const shopEl = document.getElementById("reward-shop-list");
  const histEl = document.getElementById("reward-history-list");

  shopEl.innerHTML = "";
  histEl.innerHTML = "";

  const availableRewards = store.state.rewards.filter(r => r.childId === child.id && r.isEnabled);
  availableRewards.forEach(rw => {
    const canBuy = child.points >= rw.cost;
    const card = document.createElement("div");
    card.className = "reward-card";
    card.innerHTML = `
      <div class="reward-icon-lg">${rw.icon}</div>
      <strong>${rw.title}</strong>
      <div class="tag-gold">🪙 ${rw.cost} G</div>
      <button class="rpg-btn small ${canBuy ? "primary" : ""}" ${!canBuy ? "disabled" : ""}>
        ${canBuy ? "こうかんする" : "Gがたりない"}
      </button>
    `;
    card.querySelector("button").onclick = () => {
      if (!confirm(`「${rw.title}」を ${rw.cost}G で交換しますか？`)) return;
      const res = store.purchaseReward(child.id, rw.id);
      if (res.error) {
        alert(res.error);
      } else {
        showToast(`🎁「${rw.title}」を購入しました！<br>おやに通知を送ったよ！`);
        updateHeaderPoints();
        renderRewardsScreen();
      }
    };
    shopEl.appendChild(card);
  });

  const exchanges = store.state.rewardExchanges.filter(ex => ex.childId === child.id);
  if (exchanges.length === 0) {
    histEl.innerHTML = `<div class="rpg-window"><p class="hint-text">まだ交換履歴がありません。</p></div>`;
  } else {
    exchanges.forEach(ex => {
      const statusLabel =
        ex.status === "pending" ? `<span class="status-badge status-pending">引き換え待ち</span>` :
        ex.status === "exchanged" ? `<span class="status-badge status-exchanged">交換済み</span>` :
        `<span class="status-badge status-returned">差し戻し（G返還済）</span>`;

      const row = document.createElement("div");
      row.className = "quest-card";
      row.innerHTML = `
        <div>
          <strong>${ex.rewardTitle}</strong>
          <div class="hint-text">消費: ${ex.cost}G</div>
        </div>
        <div>${statusLabel}</div>
      `;
      histEl.appendChild(row);
    });
  }
}

// SCR-005: 親（管理者）画面描画
function renderAdminScreen() {
  const select = document.getElementById("admin-child-select");
  select.innerHTML = "";
  store.state.users.filter(u => u.role === "child").forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.avatar} ${c.name}（所持: ${c.points}G / Lv.${c.level}）`;
    if (c.id === adminTargetChildId) opt.selected = true;
    select.appendChild(opt);
  });

  document.getElementById("admin-quest-date").value = adminQuestDate;

  renderAdminQuestList();
  renderAdminRewardList();
  renderAdminExchangeList();
  renderAdminPointLogs();
  renderAdminMonsterSettings();
}

function renderAdminQuestList() {
  const container = document.getElementById("admin-quest-list");
  container.innerHTML = "";
  const quests = store.state.quests.filter(
    q => q.childId === adminTargetChildId && q.date === adminQuestDate
  );

  if (quests.length === 0) {
    container.innerHTML = `<p class="hint-text">選択日のクエストはありません。</p>`;
    return;
  }

  quests.forEach(q => {
    const item = document.createElement("div");
    item.className = `quest-card ${!q.isEnabled ? "disabled-item" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${q.title}</strong> ${!q.isEnabled ? "(無効中)" : ""}
        <div class="hint-text">${q.basePoints}G / ${q.baseExp}EXP</div>
      </div>
      <div class="form-inline">
        <button class="rpg-btn-mini btn-toggle">${q.isEnabled ? "無効化" : "有効化"}</button>
        <button class="rpg-btn-mini btn-del">削除</button>
      </div>
    `;
    item.querySelector(".btn-toggle").onclick = () => {
      store.toggleQuestEnabled(q.id);
      renderAdminQuestList();
    };
    item.querySelector(".btn-del").onclick = () => {
      if (confirm("このクエストを削除しますか？")) {
        store.deleteQuest(q.id);
        renderAdminQuestList();
      }
    };
    container.appendChild(item);
  });
}

function renderAdminRewardList() {
  const container = document.getElementById("admin-reward-list");
  container.innerHTML = "";
  const rewards = store.state.rewards.filter(r => r.childId === adminTargetChildId);

  rewards.forEach(r => {
    const item = document.createElement("div");
    item.className = `quest-card ${!r.isEnabled ? "disabled-item" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${r.icon} ${r.title}</strong> ${!r.isEnabled ? "(無効中)" : ""}
        <div class="hint-text">必要ポイント: ${r.cost}G</div>
      </div>
      <button class="rpg-btn-mini">${r.isEnabled ? "無効化" : "有効化"}</button>
    `;
    item.querySelector("button").onclick = () => {
      store.toggleRewardEnabled(r.id);
      renderAdminRewardList();
    };
    container.appendChild(item);
  });
}

function renderAdminExchangeList() {
  const container = document.getElementById("admin-exchange-list");
  container.innerHTML = "";
  const list = store.state.rewardExchanges.filter(ex => ex.childId === adminTargetChildId);

  if (list.length === 0) {
    container.innerHTML = `<p class="hint-text">交換履歴はありません。</p>`;
    return;
  }

  list.forEach(ex => {
    const item = document.createElement("div");
    item.className = "quest-card";
    let controlsHtml = "";
    if (ex.status === "pending") {
      controlsHtml = `
        <div class="form-inline">
          <button class="rpg-btn small success btn-done">交換済み</button>
          <button class="rpg-btn small danger btn-return">差し戻し</button>
        </div>
      `;
    } else {
      controlsHtml = ex.status === "exchanged"
        ? `<span class="status-badge status-exchanged">交換済み</span>`
        : `<span class="status-badge status-returned">差し戻し済</span>`;
    }

    item.innerHTML = `
      <div>
        <strong>${ex.rewardTitle}</strong>
        <div class="hint-text">${ex.cost}G</div>
      </div>
      <div>${controlsHtml}</div>
    `;

    if (ex.status === "pending") {
      item.querySelector(".btn-done").onclick = () => {
        store.updateExchangeStatus(ex.id, "exchanged");
        renderAdminScreen();
      };
      item.querySelector(".btn-return").onclick = () => {
        if (confirm("交換を差し戻して、子供にポイントを返還しますか？")) {
          store.updateExchangeStatus(ex.id, "returned");
          renderAdminScreen();
        }
      };
    }

    container.appendChild(item);
  });
}

function renderAdminPointLogs() {
  const container = document.getElementById("admin-point-logs");
  container.innerHTML = "";
  const logs = store.state.pointLogs.filter(l => l.childId === adminTargetChildId);
  if (logs.length === 0) {
    container.innerHTML = `<p class="hint-text">調整履歴はまだありません。</p>`;
    return;
  }
  logs.forEach(l => {
    const div = document.createElement("div");
    div.className = "quest-card";
    const sign = l.delta >= 0 ? `+${l.delta}` : `${l.delta}`;
    div.innerHTML = `
      <div>
        <strong>${l.reason}</strong>
        <div class="hint-text">${l.createdAt}</div>
      </div>
      <span class="tag-gold">${sign} G</span>
    `;
    container.appendChild(div);
  });
}

function renderAdminMonsterSettings() {
  const select = document.getElementById("setting-monster-id");
  select.innerHTML = "";
  MONSTER_MASTER.forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.emoji} ${m.name} (最大HP: ${m.maxHp})`;
    if (m.id === store.state.monsterCycle.monsterId) opt.selected = true;
    select.appendChild(opt);
  });

  document.getElementById("setting-defeat-bonus-pt").value = store.state.monsterCycle.defeatBonusPoints;
  document.getElementById("setting-exp-boost-pct").value = store.state.monsterCycle.postDefeatExpBoostPct;
}

// イベントリスナー登録
function initEventListeners() {
  document.getElementById("btn-parent-login").onclick = loginAsParent;
  document.getElementById("btn-logout").onclick = logout;

  // ボトムナビゲーション
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.onclick = () => switchScreen(btn.dataset.target);
  });

  // 日付切替（クエスト画面）
  document.getElementById("btn-date-prev").onclick = () => {
    const d = new Date(selectedQuestDate);
    d.setDate(d.getDate() - 1);
    selectedQuestDate = formatDateStr(d);
    renderQuestsScreen();
  };
  document.getElementById("btn-date-next").onclick = () => {
    const d = new Date(selectedQuestDate);
    d.setDate(d.getDate() + 1);
    selectedQuestDate = formatDateStr(d);
    renderQuestsScreen();
  };

  // 日付切替（スケジュール画面）
  document.getElementById("btn-sched-prev").onclick = () => {
    const d = new Date(selectedScheduleDate);
    d.setDate(d.getDate() - 1);
    selectedScheduleDate = formatDateStr(d);
    renderScheduleScreen();
  };
  document.getElementById("btn-sched-next").onclick = () => {
    const d = new Date(selectedScheduleDate);
    d.setDate(d.getDate() + 1);
    selectedScheduleDate = formatDateStr(d);
    renderScheduleScreen();
  };

  // 予定追加モーダル
  document.getElementById("btn-open-add-event").onclick = () => {
    document.getElementById("modal-add-event").classList.remove("hidden");
  };
  document.getElementById("event-is-unscheduled").onchange = (e) => {
    document.getElementById("event-time-fields").classList.toggle("hidden", e.target.checked);
  };
  document.getElementById("form-add-event").onsubmit = (e) => {
    e.preventDefault();
    const title = document.getElementById("event-title").value.trim();
    const isUnscheduled = document.getElementById("event-is-unscheduled").checked;
    const startTime = document.getElementById("event-start-time").value;
    const endTime = document.getElementById("event-end-time").value;
    const member = document.getElementById("event-member").value;

    store.addScheduleEvent({
      date: selectedScheduleDate,
      title,
      isUnscheduled,
      startTime: isUnscheduled ? "" : startTime,
      endTime: isUnscheduled ? "" : endTime,
      member
    });

    e.target.reset();
    document.getElementById("event-time-fields").classList.remove("hidden");
    document.getElementById("modal-add-event").classList.add("hidden");
    renderScheduleScreen();
  };

  // 通知ドロワー
  document.getElementById("btn-notif").onclick = () => {
    const list = document.getElementById("notif-list");
    list.innerHTML = "";
    store.state.notifications.forEach(n => {
      n.isRead = true;
      const div = document.createElement("div");
      div.className = "quest-card mb-8";
      div.textContent = n.message;
      list.appendChild(div);
    });
    store.save();
    updateNotifBadge();
    document.getElementById("notif-drawer").classList.remove("hidden");
  };

  document.querySelectorAll(".close-modal").forEach(btn => {
    btn.onclick = () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    };
  });

  // 管理画面：対象子供選択
  document.getElementById("admin-child-select").onchange = (e) => {
    adminTargetChildId = e.target.value;
    renderAdminScreen();
  };

  // 管理画面：サブタブ切替
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.add("hidden"));
      document.getElementById(tab.dataset.adminTab).classList.remove("hidden");
    };
  });

  // 管理画面：日付変更＆クエスト追加
  document.getElementById("admin-quest-date").onchange = (e) => {
    adminQuestDate = e.target.value;
    renderAdminQuestList();
  };
  document.getElementById("form-add-quest").onsubmit = (e) => {
    e.preventDefault();
    const title = document.getElementById("new-quest-title").value.trim();
    const pts = document.getElementById("new-quest-points").value;
    const exp = document.getElementById("new-quest-exp").value;
    store.addQuest(adminTargetChildId, adminQuestDate, title, pts, exp);
    e.target.reset();
    renderAdminQuestList();
    showToast("📜 クエストを追加しました！");
  };

  // 管理画面：ご褒美追加
  document.getElementById("form-add-reward").onsubmit = (e) => {
    e.preventDefault();
    const title = document.getElementById("new-reward-title").value.trim();
    const cost = document.getElementById("new-reward-cost").value;
    const icon = document.getElementById("new-reward-icon").value.trim();
    store.addReward(adminTargetChildId, title, cost, icon);
    e.target.reset();
    renderAdminRewardList();
    showToast("🎁 ご褒美を追加しました！");
  };

  // 管理画面：ポイント増減
  document.getElementById("form-adjust-points").onsubmit = (e) => {
    e.preventDefault();
    const type = document.getElementById("adjust-type").value;
    const amount = document.getElementById("adjust-amount").value;
    const reason = document.getElementById("adjust-reason").value.trim();
    store.adjustChildPoints(adminTargetChildId, type, amount, reason);
    e.target.reset();
    renderAdminScreen();
    showToast("🪙 ポイントを調整しました！");
  };

  // 管理画面：モンスター設定保存
  document.getElementById("form-monster-settings").onsubmit = (e) => {
    e.preventDefault();
    const monId = document.getElementById("setting-monster-id").value;
    const bonusPt = document.getElementById("setting-defeat-bonus-pt").value;
    const boostPct = document.getElementById("setting-exp-boost-pct").value;
    store.updateMonsterSettings(monId, bonusPt, boostPct);
    showToast("🐉 モンスター設定を保存しました！");
  };
}
