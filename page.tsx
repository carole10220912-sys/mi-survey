"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { DIMS, VERSION_LABEL, Version, Scores } from "@/lib/dims";
import { ShareCard, Radar } from "@/lib/charts";
import { downloadSvgAsPng } from "@/lib/shareImage";

type Row = { id: string; version: Version; name: string; age: number; gender: string; scores: Scores; share_token: string; created_at: string };

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [row, setRow] = useState<Row | null>(null);
  const [msg, setMsg] = useState("");
  const [state, setState] = useState<"loading" | "noauth" | "missing" | "ok">("loading");

  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return setState("noauth");
      const { data, error } = await supabase.from("mi_responses").select("*").eq("id", id).maybeSingle();
      if (error || !data) return setState("missing");
      setRow(data as Row);
      setState("ok");
    })();
  }, [id]);

  if (state === "loading") return <div className="wrap"><p className="muted">載入中…</p></div>;
  if (state === "noauth") return <div className="wrap"><div className="card"><p>請先登入。</p><button className="btn" onClick={() => router.push("/admin")}>前往登入</button></div></div>;
  if (state === "missing" || !row) return <div className="wrap"><div className="card"><p>找不到這筆紀錄。</p><button className="btn" onClick={() => router.push("/admin")}>回列表</button></div></div>;

  const link = typeof window !== "undefined" ? `${window.location.origin}/r/${row.share_token}` : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setMsg("已複製專屬結果連結，可以直接貼到 LINE。");
    } catch {
      setMsg("複製失敗，請長按下面的網址手動複製：" + link);
    }
  }

  async function del() {
    if (!window.confirm(`確定要刪除「${row!.name}」的紀錄嗎？刪除後無法復原。`)) return;
    const { error } = await supabase.from("mi_responses").delete().eq("id", row!.id);
    if (error) return setMsg("刪除失敗：" + error.message);
    router.push("/admin");
  }

  const d = new Date(row.created_at);
  const dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

  return (
    <div className="wrap wide">
      <button className="btn ghost" style={{ marginBottom: 12, padding: "8px 14px", fontSize: 14 }} onClick={() => router.push("/admin")}>← 回列表</button>
      <div className="card">
        <h1>{row.name}</h1>
        <p className="muted">{VERSION_LABEL[row.version]}・{row.gender}・{row.age} 歲・填寫日期 {dateStr}</p>
        <Radar scores={row.scores} />
        <div className="scorebox" style={{ marginTop: 14 }}>
          {DIMS.map((x) => (
            <div key={x.key}><span>{x.name}</span><b>{row.scores[x.key]}</b></div>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>結果圖（給填寫的人）</h2>
        <p className="muted">雷達圖、橫條圖和前三強項在同一張，都有分數。</p>
        <div style={{ maxWidth: 480, margin: "0 auto", border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden" }}>
          <ShareCard id="share-svg" name={row.name} versionLabel={VERSION_LABEL[row.version]} scores={row.scores} />
        </div>
        <div className="row-actions">
          <button className="btn" onClick={() => downloadSvgAsPng("share-svg", `多元智慧結果-${row.name}.png`)}>下載結果圖</button>
          <button className="btn ghost" onClick={copyLink}>複製專屬結果連結</button>
          <button className="btn danger" onClick={del}>刪除這筆</button>
        </div>
        {msg && <p className="muted">{msg}</p>}
      </div>
    </div>
  );
}
