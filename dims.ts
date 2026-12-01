import questions from "./questions.json";

export type DimKey = "lang" | "logic" | "spatial" | "body" | "music" | "inter" | "intra" | "nature";
export type Version = "adult" | "student";

export const VERSION_LABEL: Record<Version, string> = { adult: "成人版", student: "學生版" };

// 圖表顯示順序
export const DIMS: { key: DimKey; name: string; desc: string }[] = [
  { key: "lang", name: "語文", desc: "善於用文字和說話表達想法，喜歡閱讀、整理重點。" },
  { key: "logic", name: "邏輯", desc: "喜歡找規律、講道理，做事習慣先分析再決定。" },
  { key: "spatial", name: "空間", desc: "對色彩和畫面敏感，容易在腦中想像出整體樣貌。" },
  { key: "body", name: "肢體", desc: "喜歡動手做、親自操作，邊動邊想比較有靈感。" },
  { key: "music", name: "音樂", desc: "對節奏和旋律有感覺，音樂能陪你調整心情。" },
  { key: "inter", name: "人際", desc: "懂得與人相處、帶動氣氛，常是大家請教的對象。" },
  { key: "intra", name: "內省", desc: "很了解自己，習慣回頭檢討、設定目標往前走。" },
  { key: "nature", name: "博物", desc: "對自然、生態和身邊事物很有觀察力與好奇心。" },
];

export type Scores = Record<DimKey, number>;

type Q = { key: DimKey; items: string[] };
export const QUESTIONS = questions as unknown as Record<Version, Q[]>;

// answers: 依題庫順序（每項 10 題，共 80 題）
export function calcScores(version: Version, answers: number[]): Scores {
  const s = {} as Scores;
  let i = 0;
  for (const d of QUESTIONS[version]) {
    let sum = 0;
    for (let k = 0; k < d.items.length; k++) sum += answers[i++] || 0;
    s[d.key] = sum;
  }
  return s;
}

export function ranked(scores: Scores) {
  return DIMS.map((d, idx) => ({ ...d, score: scores[d.key] ?? 0, idx }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);
}

export const SCALE = [
  { v: 1, label: "非常不同意" },
  { v: 2, label: "不同意" },
  { v: 3, label: "沒意見" },
  { v: 4, label: "同意" },
  { v: 5, label: "非常同意" },
];
