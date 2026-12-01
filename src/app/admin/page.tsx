"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { VERSION_LABEL, Version, Scores, ranked } from "@/lib/dims";

type Row = { id: string; version: Version; name: string; age: number; gender: string; scores: Scores; created_at: string };

export default function Admin() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<"all" | Version>("all");
  const [loadErr, setLoadErr] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("mi_responses")
      .select("id,version,name,age,gender,scores,created_at")
      .order("created_at", { ascending: false });
    if (error) setLoadErr("讀取失敗：" + error.message);
    else setRows((data as Row[]) || []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setAuthed(!!data.session);
      setReady(true);
      if (data.session) load();
    });
  }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) {
      setErr("帳號或密碼不對，請再試一次。");
      return;
    }
    setAuthed(true);
    load();
  }

  async function logout() {
    await supabase.auth.signOut();
    setAuthed(false);
    setRows([]);
  }

  async function remove(r: Row) {
    if (!window.confirm(`確定刪除「${r.name}」這筆紀錄嗎？刪除後無法復原。`)) return;
    const { error } = await supabase.from("mi_responses").delete().eq("id", r.id);
    if (error) {
      setLoadErr("刪除失敗：" + error.message);
      return;
    }
    setRows((prev) => prev.filter((x) => x.id !== r.id));
  }

  if (!ready) return <div className="wrap"><p className="muted">載入中…</p></div>;

  if (!authed) {
    return (
      <div className="wrap">
        <form className="card" onSubmit={login}>
          <h1>管理後台</h1>
          <label className="f" htmlFor="em">Email</label>
          <input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          <label className="f" htmlFor="pw">密碼</label>
          <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
          {err && <div className="err">{err}</div>}
          <div style={{ height: 16 }} />
          <button className="btn block" type="submit">登入</button>
        </form>
      </div>
    );
  }

  const shown = rows.filter((r) => filter === "all" || r.version === filter);
  const fmt = (s: string) => {
    const d = new Date(s);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <div className="wrap wide">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <h1 style={{ margin: 0 }}>填答紀錄（{shown.length}）</h1>
          <button className="btn ghost" style={{ padding: "8px 14px", fontSize: 14 }} onClick={logout}>登出</button>
        </div>
        <div className="row-actions">
          {(["all", "adult", "student"] as const).map((f) => (
            <button key={f} className={`btn ${filter === f ? "" : "ghost"}`} onClick={() => setFilter(f)}>
              {f === "all" ? "全部" : VERSION_LABEL[f]}
            </button>
          ))}
        </div>
        {loadErr && <div className="err">{loadErr}</div>}
        {shown.length === 0 ? (
          <p className="muted">還沒有人填寫。</p>
        ) : (
          <table className="list">
            <thead><tr><th>姓名</th><th>性別</th><th>年齡</th><th>版本</th><th>最強項</th><th>日期</th><th></th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="row" onClick={() => router.push(`/admin/${r.id}`)}>
                  <td>{r.name}</td>
                  <td>{r.gender}</td>
                  <td>{r.age}</td>
                  <td><span className="tag">{VERSION_LABEL[r.version]}</span></td>
                  <td>{ranked(r.scores).slice(0, 2).map((d) => d.name).join("、")}</td>
                  <td>{fmt(r.created_at)}</td>
                  <td>
                    <button
                      className="btn ghost"
                      style={{ padding: "6px 12px", fontSize: 14 }}
                      onClick={(e) => { e.stopPropagation(); remove(r); }}
                    >刪除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
