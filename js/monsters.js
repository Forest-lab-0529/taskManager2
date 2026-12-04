// モンスターマスタ（初期3種実装済み＋将来20種まで簡単拡張可能）
export const MONSTER_MASTER = [
  {
    id: "mon_01",
    name: "スライムキング",
    emoji: "👑💧",
    maxHp: 300,
    description: "ぷるぷるボディの王様スライム"
  },
  {
    id: "mon_02",
    name: "シャドウウルフ",
    emoji: "🐺🌑",
    maxHp: 450,
    description: "夜の森にひそむすばやいオオカミ"
  },
  {
    id: "mon_03",
    name: "フレイムドラゴン",
    emoji: "🐉🔥",
    maxHp: 650,
    description: "しゃくねつの炎をはく伝説の竜"
  }
  // 将来的に mon_04 〜 mon_20 までここに追加するだけで自動対応
];

// 現在の日付から半月サイクルキー（YYYY-MM-P1: 1〜14日 / YYYY-MM-P2: 15〜月末）を算出
export function getHalfMonthCycleInfo(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = dateObj.getDate();
  const isFirstHalf = day <= 14;
  const periodCode = isFirstHalf ? "P1" : "P2";
  const cycleKey = `${year}-${month}-${periodCode}`;
  const label = isFirstHalf
    ? `${Number(month)}月 第1期 (1日〜14日)`
    : `${Number(month)}月 第2期 (15日〜月末)`;

  // 半月ごとに自動でモンスターをローテーション決定
  const monthIndex = (year * 12 + dateObj.getMonth()) * 2 + (isFirstHalf ? 0 : 1);
  const defaultMonster = MONSTER_MASTER[monthIndex % MONSTER_MASTER.length];

  return {
    cycleKey,
    label,
    defaultMonsterId: defaultMonster.id
  };
}
