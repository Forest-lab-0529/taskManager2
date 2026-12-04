import { MONSTER_MASTER, getHalfMonthCycleInfo } from "./monsters.js";

const STORAGE_KEY = "family_quest_rpg_data_v1";

// 日付フォーマット (YYYY-MM-DD)
export function formatDateStr(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateStr(d);
}

// 初期デモデータ生成
function createInitialState() {
  const today = formatDateStr();
  const yesterday = getYesterdayStr();
  const cycle = getHalfMonthCycleInfo();

  return {
    parentPin: "1234",
    users: [
      {
        id: "child_1",
        name: "たろう（兄）",
        role: "child",
        avatar: "🗡️",
        points: 180,
        totalExp: 240,
        level: 3
      },
      {
        id: "child_2",
        name: "はなこ（妹）",
        role: "child",
        avatar: "🪄",
        points: 150,
        totalExp: 160,
        level: 2
      }
    ],
    // 兄妹共通の半月サイクルモンスター設定＋個別HP
    monsterCycle: {
      cycleKey: cycle.cycleKey,
      monsterId: cycle.defaultMonsterId,
      defeatBonusPoints: 100, // 管理画面設定：討伐特別ポイント
      postDefeatExpBoostPct: 20, // 管理画面設定：討伐後の経験値アップ率（%）
      childHpMap: {
        child_1: { currentHp: 210, isDefeated: false },
        child_2: { currentHp: 260, isDefeated: false }
      }
    },
    // 日別クエスト（childId + date 単位）
    quests: [
      { id: "q_1", childId: "child_1", date: today, title: "しゅくだい・音読をする", basePoints: 50, baseExp: 60, isEnabled: true },
      { id: "q_2", childId: "child_1", date: today, title: "あしたの学校のじゅんび", basePoints: 30, baseExp: 40, isEnabled: true },
      { id: "q_3", childId: "child_1", date: today, title: "おふろそうじのおてつだい", basePoints: 60, baseExp: 80, isEnabled: true },
      { id: "q_4", childId: "child_1", date: yesterday, title: "くつをそろえる", basePoints: 20, baseExp: 30, isEnabled: true },
      { id: "q_5", childId: "child_2", date: today, title: "ひらがな・けいさんドリル", basePoints: 50, baseExp: 60, isEnabled: true },
      { id: "q_6", childId: "child_2", date: today, title: "おもちゃのおかたづけ", basePoints: 40, baseExp: 50, isEnabled: true },
      { id: "q_7", childId: "child_2", date: yesterday, title: "はみがきチェック", basePoints: 20, baseExp: 30, isEnabled: true }
    ],
    // 達成ログ（取り消し後の再達成でも初回ボーナス固定値を保持）
    questLogs: {},
    // ご褒美ラインナップ（子供別）
    rewards: [
      { id: "r_1", childId: "child_1", title: "ゲーム30分えんちょう券", cost: 150, icon: "🎮", isEnabled: true },
      { id: "r_2", childId: "child_1", title: "すきなおやつ1つえらべる", cost: 100, icon: "🍩", isEnabled: true },
      { id: "r_3", childId: "child_1", title: "ミニ四駆パーツ1つ購入", cost: 500, icon: "🏎️", isEnabled: true },
      { id: "r_4", childId: "child_2", title: "YouTube 30分視聴チケット", cost: 120, icon: "📺", isEnabled: true },
      { id: "r_5", childId: "child_2", title: "いっしょにお菓子づくり", cost: 200, icon: "🧁", isEnabled: true }
    ],
    // ご褒美交換リクエスト履歴（pending: 未交換 / exchanged: 交換済み / returned: 差し戻し）
    rewardExchanges: [
      {
        id: "ex_demo_1",
        childId: "child_1",
        rewardId: "r_2",
        rewardTitle: "すきなおやつ1つえらべる",
        cost: 100,
        status: "pending",
        createdAt: new Date().toISOString()
      }
    ],
    // 親への通知
    notifications: [
      {
        id: "nt_demo_1",
        message: "たろう（兄）が「すきなおやつ1つえらべる」(100G) を購入しました！",
        isRead: false,
        createdAt: new Date().toISOString()
      }
    ],
    // ポイント調整ログ
    pointLogs: [],
    // 家族スケジュール（SCR-003）
    events: [
      { id: "ev_1", date: today, title: "小学校 登校", startTime: "08:00", endTime: "15:00", member: "全員", isUnscheduled: false },
      { id: "ev_2", date: today, title: "サッカー練習", startTime: "16:00", endTime: "18:00", member: "child_1", isUnscheduled: false },
      { id: "ev_3", date: today, title: "ピアノ教室", startTime: "16:30", endTime: "17:30", member: "child_2", isUnscheduled: false },
      { id: "ev_4", date: today, title: "スーパー買い物", startTime: "17:00", endTime: "18:00", member: "parent", isUnscheduled: false },
      { id: "ev_5", date: today, title: "週末の持ち物リスト確認", startTime: "", endTime: "", member: "全員", isUnscheduled: true }
    ]
  };
}

class Store {
  constructor() {
    this.state = this.load();
    this.ensureCycleUpToDate();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("Storage load failed:", e);
    }
    const init = createInitialState();
    this.save(init);
    return init;
  }

  save(nextState = this.state) {
    this.state = nextState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  // 半月サイクル（1〜14日 / 15〜月末）を自動判定し、切り替わっていたらモンスターを強制入れ替え
  ensureCycleUpToDate() {
    const cycle = getHalfMonthCycleInfo();
    if (this.state.monsterCycle.cycleKey !== cycle.cycleKey) {
      const monster = MONSTER_MASTER.find(m => m.id === cycle.defaultMonsterId) || MONSTER_MASTER[0];
      const nextChildHpMap = {};
      this.state.users.forEach(u => {
        if (u.role === "child") {
          nextChildHpMap[u.id] = { currentHp: monster.maxHp, isDefeated: false };
        }
      });
      this.state.monsterCycle.cycleKey = cycle.cycleKey;
      this.state.monsterCycle.monsterId = monster.id;
      this.state.monsterCycle.childHpMap = nextChildHpMap;
      this.save();
    }
  }

  // ランダムボーナス抽選：
  // 全体発生頻度 20%。発生時の内訳：10%ボーナス(75%相当=全体15%) / 50%ボーナス(25%相当=全体5%)
  // 小数切り上げ (Math.ceil)
  rollRandomBonus(basePoints) {
    const triggerRoll = Math.random() * 100;
    if (triggerRoll >= 20) {
      return { bonusRate: 0, bonusPoints: 0, finalPoints: basePoints };
    }
    // ボーナス当選時（20%の中での内訳：50%ボーナスは全体の5%なので25%の比率、残り75%が10%ボーナス）
    const tierRoll = Math.random() * 20;
    const bonusRate = tierRoll < 5 ? 50 : 10;
    const bonusPoints = Math.ceil(basePoints * (bonusRate / 100));
    return {
      bonusRate,
      bonusPoints,
      finalPoints: basePoints + bonusPoints
    };
  }

  // クエスト達成／取り消しトグル
  toggleQuestCompletion(childId, questId) {
    const quest = this.state.quests.find(q => q.id === questId && q.childId === childId);
    if (!quest || !quest.isEnabled) return null;

    // 当日・前日のみ操作可能
    const today = formatDateStr();
    const yesterday = getYesterdayStr();
    if (quest.date !== today && quest.date !== yesterday) {
      return { error: "当日と前日のクエストのみ登録できます。" };
    }

    const child = this.state.users.find(u => u.id === childId);
    const logKey = `${childId}_${questId}`;
    const existingLog = this.state.questLogs[logKey];

    const mc = this.state.monsterCycle;
    const monster = MONSTER_MASTER.find(m => m.id === mc.monsterId) || MONSTER_MASTER[0];
    if (!mc.childHpMap[childId]) {
      mc.childHpMap[childId] = { currentHp: monster.maxHp, isDefeated: false };
    }
    const childMonsterState = mc.childHpMap[childId];

    // すでに達成済みの場合は「取り消し」
    if (existingLog && existingLog.isCompleted) {
      existingLog.isCompleted = false;
      child.points = Math.max(0, child.points - existingLog.awardedPoints);
      child.totalExp = Math.max(0, child.totalExp - existingLog.awardedExp);
      child.level = Math.floor(child.totalExp / 100) + 1;

      // モンスターHPも戻す（未討伐状態だった場合のみ）
      if (!existingLog.wasMonsterDefeatedBefore) {
        childMonsterState.currentHp = Math.min(monster.maxHp, childMonsterState.currentHp + existingLog.damageDealt);
        if (childMonsterState.currentHp > 0 && childMonsterState.isDefeated) {
          childMonsterState.isDefeated = false;
          // 討伐ボーナスが付与されていた場合は回収
          if (existingLog.defeatBonusAwarded) {
            child.points = Math.max(0, child.points - existingLog.defeatBonusAwarded);
            existingLog.defeatBonusAwarded = 0;
          }
        }
      }

      this.save();
      return { action: "uncompleted", quest, log: existingLog };
    }

    // 初回達成または再達成
    let bonusRate, bonusPoints, awardedPoints;
    if (existingLog) {
      // 再達成時は初回と同じポイント（再判定しない）
      bonusRate = existingLog.bonusRate;
      bonusPoints = existingLog.bonusPoints;
      awardedPoints = existingLog.awardedPoints;
    } else {
      const rolled = this.rollRandomBonus(quest.basePoints);
      bonusRate = rolled.bonusRate;
      bonusPoints = rolled.bonusPoints;
      awardedPoints = rolled.finalPoints;
    }

    // モンスター討伐済みなら経験値アップ率を適用
    const isBoostActive = childMonsterState.isDefeated;
    const expMultiplier = isBoostActive ? (1 + mc.postDefeatExpBoostPct / 100) : 1;
    const awardedExp = Math.ceil(quest.baseExp * expMultiplier);

    child.points += awardedPoints;
    child.totalExp += awardedExp;
    child.level = Math.floor(child.totalExp / 100) + 1;

    // モンスターへのダメージ判定（得た経験値分だけ体力を減らす）
    let justDefeatedMonster = false;
    let defeatBonusAwarded = 0;
    const wasMonsterDefeatedBefore = childMonsterState.isDefeated;

    if (!childMonsterState.isDefeated) {
      childMonsterState.currentHp = Math.max(0, childMonsterState.currentHp - awardedExp);
      if (childMonsterState.currentHp === 0) {
        childMonsterState.isDefeated = true;
        justDefeatedMonster = true;
        defeatBonusAwarded = Number(mc.defeatBonusPoints || 0);
        child.points += defeatBonusAwarded;
      }
    }

    this.state.questLogs[logKey] = {
      isCompleted: true,
      bonusRate,
      bonusPoints,
      awardedPoints,
      awardedExp,
      damageDealt: awardedExp,
      wasMonsterDefeatedBefore,
      defeatBonusAwarded
    };

    this.save();
    return {
      action: "completed",
      quest,
      awardedPoints,
      bonusRate,
      bonusPoints,
      awardedExp,
      justDefeatedMonster,
      defeatBonusAwarded,
      monster
    };
  }

  // 子供がご褒美を購入
  purchaseReward(childId, rewardId) {
    const child = this.state.users.find(u => u.id === childId);
    const reward = this.state.rewards.find(r => r.id === rewardId && r.childId === childId && r.isEnabled);
    if (!child || !reward) return { error: "ご褒美が見つかりません。" };
    if (child.points < reward.cost) return { error: "ゴールド（ポイント）が足りません！" };

    child.points -= reward.cost;
    const exchange = {
      id: "ex_" + Date.now(),
      childId,
      rewardId: reward.id,
      rewardTitle: reward.title,
      cost: reward.cost,
      status: "pending", // 未交換
      createdAt: new Date().toISOString()
    };
    this.state.rewardExchanges.unshift(exchange);

    // 親に通知を送る
    this.state.notifications.unshift({
      id: "nt_" + Date.now(),
      message: `${child.name}が「${reward.title}」(${reward.cost}G) を購入しました！`,
      isRead: false,
      createdAt: new Date().toISOString()
    });

    this.save();
    return { success: true, exchange };
  }

  // 親がご褒美交換ステータスを変更（交換済み / 差し戻し）
  updateExchangeStatus(exchangeId, nextStatus) {
    const ex = this.state.rewardExchanges.find(e => e.id === exchangeId);
    if (!ex || ex.status !== "pending") return;

    ex.status = nextStatus;
    if (nextStatus === "returned") {
      // 差し戻し時はポイントを返還
      const child = this.state.users.find(u => u.id === ex.childId);
      if (child) {
        child.points += ex.cost;
      }
    }
    this.save();
  }

  // 親：クエスト追加・無効化・削除
  addQuest(childId, date, title, basePoints, baseExp) {
    this.state.quests.push({
      id: "q_" + Date.now(),
      childId,
      date,
      title,
      basePoints: Number(basePoints),
      baseExp: Number(baseExp),
      isEnabled: true
    });
    this.save();
  }

  toggleQuestEnabled(questId) {
    const q = this.state.quests.find(item => item.id === questId);
    if (q) {
      q.isEnabled = !q.isEnabled;
      this.save();
    }
  }

  deleteQuest(questId) {
    this.state.quests = this.state.quests.filter(item => item.id !== questId);
    this.save();
  }

  // 親：ご褒美追加・無効化
  addReward(childId, title, cost, icon) {
    this.state.rewards.push({
      id: "r_" + Date.now(),
      childId,
      title,
      cost: Number(cost),
      icon: icon || "🎁",
      isEnabled: true
    });
    this.save();
  }

  toggleRewardEnabled(rewardId) {
    const r = this.state.rewards.find(item => item.id === rewardId);
    if (r) {
      r.isEnabled = !r.isEnabled;
      this.save();
    }
  }

  // 親：ポイント増減付与
  adjustChildPoints(childId, type, amount, reason) {
    const child = this.state.users.find(u => u.id === childId);
    if (!child) return;
    const num = Number(amount);
    const delta = type === "add" ? num : -num;
    child.points = Math.max(0, child.points + delta);

    this.state.pointLogs.unshift({
      id: "pl_" + Date.now(),
      childId,
      delta,
      reason,
      createdAt: new Date().toLocaleString("ja-JP")
    });
    this.save();
  }

  // 親：モンスター設定更新
  updateMonsterSettings(monsterId, defeatBonusPoints, postDefeatExpBoostPct) {
    const monster = MONSTER_MASTER.find(m => m.id === monsterId) || MONSTER_MASTER[0];
    const mc = this.state.monsterCycle;
    const isMonsterChanged = mc.monsterId !== monster.id;

    mc.monsterId = monster.id;
    mc.defeatBonusPoints = Number(defeatBonusPoints);
    mc.postDefeatExpBoostPct = Number(postDefeatExpBoostPct);

    if (isMonsterChanged) {
      Object.keys(mc.childHpMap).forEach(cid => {
        mc.childHpMap[cid] = { currentHp: monster.maxHp, isDefeated: false };
      });
    }
    this.save();
  }

  // 予定追加（SCR-003）
  addScheduleEvent(eventObj) {
    this.state.events.push({
      id: "ev_" + Date.now(),
      ...eventObj
    });
    this.save();
  }
}

export const store = new Store();
