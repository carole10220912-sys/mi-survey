"use client";
import { useEffect, useRef, useState } from "react";
import { QUESTIONS, SCALE, VERSION_LABEL, Version, calcScores } from "@/lib/dims";
import { supabase, supabaseReady } from "@/lib/supabase";

const PAGES = 8;

export default function FillClient({ version }: { version: Version }) {
  const qs = QUESTIONS[version];
  const [step, setStep] = useState(0); // 0 = 姓名，1..8 = 題目頁
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [answers, setAnswers] = useState<number[]>(Array(80).fill(0));
  const [showMissing, setShowMissing] = useState(false);
  const [nameErr, setNameErr] = useState("");
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState("");
  const [done, setDone] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const draftKey = `mi-draft-${version}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.answers) && d.answers.length === 80) setAnswers(d.answers);
        if (typeof d.name === "string") setName(d.name);
        if (typeof d.age === "string") setAge(d.age);
        if (typeof d.gender === "string") setGender(d.gender);
        if (typeof d.step === "number" && d.step >= 0 && d.step <= PAGES) setStep(d.step);
      }
    } catch {}
  }, [draftKey]);

  useEffect(() => {
    if (done) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ name, age, gender, answers, step }));
    } catch {}
  }, [name, age, gender, answers, step, done, draftKey]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function start() {
    const ageNum = Number(age);
    if (!name.trim()) {
      setNameErr("請先填寫姓名");
      return;
    }
    if (!age.trim() || !Number.isInteger(ageNum) || ageNum < 3 || ageNum > 120) {
      setNameErr("請填寫年齡（數字）");
      return;
    }
    if (!gender) {
      setNameErr("請選擇性別");
      return;
    }
    setNameErr("");
    setStep(1);
    scrollTop();
  }

  function setAns(idx: number, v: number) {
    setAnswers((a) => {
      const n = a.slice();
      n[idx] = v;
      return n;
    });
  }

  function pageRange(p: number) {
    const s = (p - 1) * 10;
    return [s, s + 10] as const;
  }

  function pageComplete(p: number) {
    const [s, e] = pageRange(p);
    return answers.slice(s, e).every((x) => x > 0);
  }

  function next() {
    if (!pageComplete(step)) {
      setShowMissing(true);
      const [s, e] = pageRange(step);
      const first = answers.slice(s, e).findIndex((x) => x === 0);
      document.getElementById(`q-${s + first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setShowMissing(false);
    setStep(step + 1);
    scrollTop();
  }

  async function submit() {
    if (!pageComplete(step)) {
      setShowMissing(true);
      const [s, e] = pageRange(step);
      const first = answers.slice(s, e).findIndex((x) => x === 0);
      document.getElementById(`q-${s + first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    setSendErr("");
    const scores = calcScores(version, answers);
    const { error } = await supabase.from("mi_responses").insert({
      version,
      name: name.trim(),
      age: Number(age),
      gender,
      answers,
      scores,
    });
    setSending(false);
    if (error) {
      setSendErr("送出失敗，請確認網路後再按一次「送出」。你的答案都還在。");
      return;
    }
    try {
      localStorage.removeItem(draftKey);
    } catch {}
    setDone(true);
    scrollTop();
  }

  if (done) {
    return (
      <div className="wrap" ref={topRef}>
        <div className="card center">
          <h1>已送出，謝謝你</h1>
          <p className="muted">你的答案已經送出，不能再修改。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" ref={topRef}>
      {!supabaseReady && <div className="card err">尚未設定資料庫連線（開發中提示）。</div>}
      {step === 0 ? (
        <div className="card">
          <h1>多元智慧評量表・{VERSION_LABEL[version]}</h1>
          <p className="muted">共 80 題，分 8 頁，約 10 分鐘。請依照你的真實感受作答，沒有對錯。送出後無法修改。</p>
          <label className="f" htmlFor="nm">姓名</label>
          <input id="nm" type="text" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="請輸入姓名" />
          <label className="f" htmlFor="ag">年齡</label>
          <input id="ag" type="text" inputMode="numeric" value={age} maxLength={3} onChange={(e) => setAge(e.target.value.replace(/[^0-9]/g, ""))} placeholder="例如 35" />
          <label className="f">性別</label>
          <div className="opts" role="radiogroup" aria-label="性別">
            {["男", "女", "其他"].map((g) => (
              <button key={g} type="button" role="radio" aria-checked={gender === g} className={gender === g ? "on" : ""} onClick={() => setGender(g)}>{g}</button>
            ))}
          </div>
          {nameErr && <div className="err">{nameErr}</div>}
          <div style={{ height: 16 }} />
          <button className="btn block" onClick={start}>開始作答</button>
          {Object.values(answers).some((x) => x > 0) && <p className="muted center" style={{ marginTop: 12 }}>偵測到上次未完成的作答，按「開始作答」會接著填。</p>}
        </div>
      ) : (
        <>
          <div className="muted">第 {step} 頁／共 {PAGES} 頁</div>
          <div className="progress"><div style={{ width: `${((step - 1) / PAGES) * 100}%` }} /></div>
          <div className="card">
            <p className="muted" style={{ marginBottom: 0 }}>1 非常不同意　5 非常同意</p>
            {qs[step - 1].items.map((text, i) => {
              const idx = (step - 1) * 10 + i;
              const missing = showMissing && answers[idx] === 0;
              return (
                <div key={idx} id={`q-${idx}`} className={`q${missing ? " missing" : ""}`}>
                  <div className="qtext"><span>{i + 1}.</span>{text}</div>
                  <div className="scale" role="radiogroup" aria-label={`第 ${i + 1} 題`}>
                    {SCALE.map((s) => (
                      <button key={s.v} type="button" role="radio" aria-checked={answers[idx] === s.v} className={answers[idx] === s.v ? "on" : ""} onClick={() => setAns(idx, s.v)} aria-label={`${s.v} ${s.label}`}>
                        {s.v}
                      </button>
                    ))}
                  </div>
                  <div className="ends"><span>非常不同意</span><span>非常同意</span></div>
                </div>
              );
            })}
          </div>
          {showMissing && !pageComplete(step) && <div className="err" style={{ marginBottom: 10 }}>還有題目沒選，請補完再繼續。</div>}
          {sendErr && <div className="err" style={{ marginBottom: 10 }}>{sendErr}</div>}
          <div className="nav">
            <button className="btn ghost" onClick={() => { setShowMissing(false); setStep(step - 1); scrollTop(); }}>上一頁</button>
            {step < PAGES ? (
              <button className="btn" onClick={next}>下一頁</button>
            ) : (
              <button className="btn" onClick={submit} disabled={sending}>{sending ? "送出中…" : "送出"}</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
