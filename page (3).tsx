import Link from "next/link";

export default function Home() {
  return (
    <div className="wrap">
      <div className="card">
        <h1>多元智慧評量表</h1>
        <p className="muted">共 80 題，約 10 分鐘。每題依照你的真實感受，選 1～5 分。沒有對錯，也沒有標準答案。</p>
        <div className="pick">
          <Link href="/fill/adult"><b>成人版</b><span className="muted">一般成人、上班族</span></Link>
          <Link href="/fill/student"><b>學生版</b><span className="muted">國小、國高中、大學學生</span></Link>
        </div>
      </div>
      <p className="muted center">你填寫的內容只會給邀請你的人看到。</p>
    </div>
  );
}
