import { DIMS, Scores, ranked } from "./dims";

export const BLUE = "#5a86a8";
export const BLUE_SOFT = "#dbe6ef";
export const GRAY_BAR = "#d9d8d2";
export const INK = "#26323d";
export const MUTED = "#7b8794";
export const FONT = "'Noto Sans TC','Microsoft JhengHei','PingFang TC','Heiti TC',sans-serif";

function wrap(text: string, n: number) {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += n) out.push(text.slice(i, i + n));
  return out;
}

const NOTE = "每個人都有八種智慧，只是強弱不同。這份結果是了解自己的參考，不是對你的評價。";

function CardFrame({ id, W, H, children }: { id?: string; W: number; H: number; children: React.ReactNode }) {
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", background: "#fff" }} fontFamily={FONT} data-w={W} data-h={H}>
      <rect width={W} height={H} fill="#ffffff" />
      {children}
    </svg>
  );
}

function noteLines(nodes: JSX.Element[], y: number, padX: number) {
  wrap(NOTE, 32).forEach((ln, k) => {
    nodes.push(<text key={`f${k}`} x={padX} y={y} fontSize={12} fill={MUTED}>{ln}</text>);
    y += 20;
  });
  return y;
}

// 結果圖：雷達圖＋橫條圖＋前三強項說明（同一張，皆標分數）
export function ShareCard({ name, versionLabel, scores, id }: { name: string; versionLabel: string; scores: Scores; id?: string }) {
  const r = ranked(scores);
  const top = r.slice(0, 3);
  const W = 600;
  const padX = 36;
  const barX = padX + 56;
  const barW = W - padX - barX - 40;
  let y = 40;
  const nodes: JSX.Element[] = [];
  nodes.push(<text key="v" x={padX} y={y} fontSize={14} fill={MUTED}>{`多元智慧評量・${versionLabel}`}</text>);
  y += 34;
  nodes.push(<text key="n" x={padX} y={y} fontSize={26} fontWeight={600} fill={INK}>{`${name} 的結果`}</text>);
  y += 20;
  const RS = 340;
  nodes.push(<Radar key="radar" scores={scores} showScores={true} svgProps={{ x: (W - RS) / 2, y, width: RS, height: RS }} />);
  y += RS + 6;
  r.forEach((d, i) => {
    const isTop = i < 3;
    const w = Math.max(6, (d.score / 50) * barW);
    nodes.push(
      <g key={d.key}>
        <text x={padX} y={y + 16} fontSize={17} fontWeight={isTop ? 600 : 400} fill={isTop ? INK : MUTED}>{d.name}</text>
        <rect x={barX} y={y} width={barW} height={22} rx={5} fill="#eef0f2" />
        <rect x={barX} y={y} width={w} height={22} rx={5} fill={isTop ? BLUE : GRAY_BAR} />
        <text x={barX + barW + 10} y={y + 16} fontSize={15} fontWeight={isTop ? 600 : 400} fill={isTop ? BLUE : MUTED}>{d.score}</text>
      </g>
    );
    y += 36;
  });
  y += 28;
  nodes.push(<text key="t" x={padX} y={y} fontSize={17} fontWeight={600} fill={INK}>你最突出的三項</text>);
  y += 14;
  top.forEach((d, i) => {
    nodes.push(<line key={`l${i}`} x1={padX} x2={W - padX} y1={y} y2={y} stroke="#e6e8ea" />);
    y += 30;
    nodes.push(<circle key={`c${i}`} cx={padX + 13} cy={y - 6} r={13} fill={BLUE_SOFT} />);
    nodes.push(<text key={`cn${i}`} x={padX + 13} y={y} fontSize={14} fontWeight={600} fill={BLUE} textAnchor="middle">{i + 1}</text>);
    nodes.push(<text key={`d${i}`} x={padX + 38} y={y} fontSize={17} fontWeight={600} fill={INK}>{`${d.name}智慧　${d.score} 分`}</text>);
    wrap(d.desc, 28).forEach((ln, k) => {
      y += 24;
      nodes.push(<text key={`dd${i}${k}`} x={padX + 38} y={y} fontSize={14} fill="#52606d">{ln}</text>);
    });
    y += 12;
  });
  y += 28;
  y = noteLines(nodes, y, padX);
  return <CardFrame id={id} W={W} H={y + 20}>{nodes}</CardFrame>;
}

// 後台用：雷達圖（標分數）
export function Radar({ scores, showScores = true, svgProps }: { scores: Scores; showScores?: boolean; svgProps?: React.SVGProps<SVGSVGElement> }) {
  const size = 340;
  const c = size / 2;
  const R = 112;
  const n = DIMS.length;
  const pt = (i: number, v: number, extra = 0) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const rr = (v / 50) * R + extra;
    return [c + rr * Math.cos(ang), c + rr * Math.sin(ang)] as const;
  };
  const rings = [10, 20, 30, 40, 50];
  const poly = DIMS.map((d, i) => pt(i, scores[d.key]).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={svgProps ? undefined : { maxWidth: 380, display: "block", margin: "0 auto" }} fontFamily={FONT} {...svgProps}>
      {rings.map((v) => (
        <polygon key={v} points={DIMS.map((_, i) => pt(i, v).join(",")).join(" ")} fill="none" stroke="#e1e4e8" />
      ))}
      {DIMS.map((_, i) => {
        const [x, y] = pt(i, 50);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="#e1e4e8" />;
      })}
      <polygon points={poly} fill="rgba(90,134,168,0.2)" stroke={BLUE} strokeWidth={2} />
      {DIMS.map((d, i) => {
        const [x, y] = pt(i, scores[d.key]);
        const [lx, ly] = pt(i, 50, 20);
        return (
          <g key={d.key}>
            <circle cx={x} cy={y} r={4} fill={BLUE} />
            <text x={lx} y={showScores ? ly - 2 : ly + 4} fontSize={13} fill={INK} textAnchor="middle">{d.name}</text>
            {showScores && <text x={lx} y={ly + 13} fontSize={12} fill={BLUE} textAnchor="middle" fontWeight={600}>{scores[d.key]}</text>}
          </g>
        );
      })}
    </svg>
  );
}
