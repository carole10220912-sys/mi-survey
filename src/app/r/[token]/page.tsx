"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { VERSION_LABEL, Version, Scores } from "@/lib/dims";
import { ShareCard } from "@/lib/charts";
import { downloadSvgAsPng } from "@/lib/shareImage";

type Res = { name: string; version: Version; scores: Scores };

export default function Shared() {
  const { token } = useParams<{ token: string }>();
  const [res, setRes] = useState<Res | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "none">("loading");

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("get_shared_result", { p_token: token });
      const r = Array.isArray(data) ? data[0] : data;
      if (error || !r) return setState("none");
      setRes(r as Res);
      setState("ok");
    })();
  }, [token]);

  if (state === "loading") return <div className="wrap"><p className="muted">載入中…</p></div>;
  if (state === "none" || !res) return <div className="wrap"><div className="card"><p>找不到這份結果，連結可能不正確。</p></div></div>;

  return (
    <div className="wrap">
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <ShareCard id="share-svg" name={res.name} versionLabel={VERSION_LABEL[res.version]} scores={res.scores} />
      </div>
      <button className="btn block" onClick={() => downloadSvgAsPng("share-svg", `多元智慧結果-${res.name}.png`)}>儲存成圖片</button>
    </div>
  );
}
