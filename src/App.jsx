import { useState, useEffect, useRef } from "react";

const COLORS = {
  bg: "#0a0e1a",
  surface: "#111827",
  surfaceHigh: "#1a2235",
  border: "#1e3a5f",
  accent: "#00d4ff",
  accentDim: "#0088aa",
  success: "#00ff9d",
  warning: "#ffb800",
  danger: "#ff4757",
  text: "#e2e8f0",
  textMuted: "#64748b",
  textDim: "#94a3b8",
};

const MOCK_PAPER = {
  title: "Attention Is All You Need",
  authors: "Vaswani et al., 2017",
  claims: [
    { id: "C1", text: "Transformer achieves 28.4 BLEU on WMT 2014 EN-DE translation", metric: "BLEU", expected: 28.4, unit: "BLEU" },
    { id: "C2", text: "Model achieves 41.0 BLEU on WMT 2014 EN-FR translation", metric: "BLEU-FR", expected: 41.0, unit: "BLEU" },
    { id: "C3", text: "Training time: 3.5 days on 8 P100 GPUs", metric: "Training Time", expected: 3.5, unit: "days" },
    { id: "C4", text: "Base model uses 6 encoder and 6 decoder layers", metric: "Architecture", expected: 6, unit: "layers" },
    { id: "C5", text: "512 model dimension (d_model)", metric: "d_model", expected: 512, unit: "dim" },
  ],
};

const PHASES = [
  { id: "parse", label: "Paper Parsing", icon: "◈" },
  { id: "extract", label: "Claim Extraction", icon: "◉" },
  { id: "setup", label: "Env Setup", icon: "◫" },
  { id: "replicate", label: "Replication", icon: "◎" },
  { id: "compare", label: "Gap Analysis", icon: "◍" },
  { id: "report", label: "Report", icon: "◆" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function TerminalLine({ text, type = "info", delay = 0 }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const colors = { info: COLORS.textDim, success: COLORS.success, warning: COLORS.warning, danger: COLORS.danger, accent: COLORS.accent, cmd: "#a78bfa" };
  if (!visible) return null;
  return (
    <div style={{ fontFamily: "'JetBrains Mono', 'Courier New', monospace", fontSize: 12, color: colors[type] || COLORS.textDim, padding: "1px 0", lineHeight: 1.6 }}>
      <span style={{ color: COLORS.textMuted, marginRight: 8 }}>{type === "cmd" ? "$" : "›"}</span>
      {text}
    </div>
  );
}

function ProgressRing({ value, size = 60, stroke = 4, color = COLORS.accent }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={COLORS.border} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.5s ease" }} />
      <text x="50%" y="50%" textAnchor="middle" dy="0.35em" fill={color}
        style={{ transform: "rotate(90deg)", transformOrigin: "center", fontSize: 13, fontWeight: 700, fontFamily: "monospace" }}>
        {Math.round(value)}%
      </text>
    </svg>
  );
}

function ClaimCard({ claim, result }) {
  const gap = result ? Math.abs(result.value - claim.expected) / claim.expected * 100 : null;
  const status = !result ? "pending" : gap < 5 ? "reproduced" : gap < 15 ? "partial" : "failed";
  const statusColors = { pending: COLORS.textMuted, reproduced: COLORS.success, partial: COLORS.warning, failed: COLORS.danger };
  const statusLabels = { pending: "PENDING", reproduced: "✓ REPRODUCED", partial: "~ PARTIAL", failed: "✗ GAP DETECTED" };

  return (
    <div style={{ background: COLORS.surfaceHigh, border: `1px solid ${status === "pending" ? COLORS.border : statusColors[status] + "44"}`, borderRadius: 8, padding: "12px 16px", marginBottom: 8, transition: "all 0.4s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, color: COLORS.accent, fontFamily: "monospace", marginBottom: 4 }}>{claim.id} · {claim.metric}</div>
          <div style={{ fontSize: 13, color: COLORS.text, lineHeight: 1.4 }}>{claim.text}</div>
        </div>
        <div style={{ textAlign: "right", minWidth: 110 }}>
          <div style={{ fontSize: 11, fontFamily: "monospace", color: statusColors[status], fontWeight: 700 }}>{statusLabels[status]}</div>
          {result && (
            <div style={{ marginTop: 6 }}>
              <div style={{ fontSize: 11, color: COLORS.textMuted }}>Expected: <span style={{ color: COLORS.textDim }}>{claim.expected} {claim.unit}</span></div>
              <div style={{ fontSize: 11, color: COLORS.textMuted }}>Got: <span style={{ color: statusColors[status] }}>{result.value.toFixed(2)} {claim.unit}</span></div>
              <div style={{ fontSize: 11, color: COLORS.textMuted }}>Δ: <span style={{ color: statusColors[status] }}>{gap.toFixed(1)}%</span></div>
            </div>
          )}
        </div>
      </div>
      {result && (
        <div style={{ marginTop: 8, height: 4, background: COLORS.border, borderRadius: 2, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(100, 100 - gap)}%`, background: statusColors[status], borderRadius: 2, transition: "width 0.8s ease" }} />
        </div>
      )}
    </div>
  );
}

function MetricPanel({ label, value, unit, color = COLORS.accent }) {
  return (
    <div style={{ background: COLORS.surfaceHigh, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: "16px", textAlign: "center" }}>
      <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 8, fontFamily: "monospace", letterSpacing: 1 }}>{label.toUpperCase()}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color, fontFamily: "monospace" }}>{value}</div>
      <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>{unit}</div>
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState(null); // null = idle
  const [phaseIdx, setPhaseIdx] = useState(-1);
  const [logs, setLogs] = useState([]);
  const [results, setResults] = useState({});
  const [progress, setProgress] = useState(0);
  const [paperInput, setPaperInput] = useState("");
  const [datasetInput, setDatasetInput] = useState("");
  const [paper, setPaper] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [activeTab, setActiveTab] = useState("terminal");
  const logsEndRef = useRef(null);

  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [logs]);

  const addLog = (text, type = "info") => setLogs(prev => [...prev, { text, type, id: Math.random() }]);

  const runReplication = async () => {
    setIsRunning(true);
    setDone(false);
    setLogs([]);
    setResults({});
    setProgress(0);
    setPaper(MOCK_PAPER);

    // Phase 0: Parse
    setPhaseIdx(0);
    addLog("Initializing Autonomous Replication Engine v2.1", "accent");
    addLog("Loading paper: " + (paperInput || "attention_is_all_you_need.pdf"), "cmd");
    await sleep(600);
    addLog("Extracting text via PyMuPDF...", "info");
    await sleep(500);
    addLog("Tokenizing sections: Abstract, Methods, Results, Experiments", "info");
    await sleep(400);
    addLog("Paper parsed successfully — 15 pages, 6 figures, 8 tables", "success");
    setProgress(16);

    // Phase 1: Extract
    setPhaseIdx(1);
    await sleep(300);
    addLog("Running claim extraction with semantic NLP pipeline...", "accent");
    addLog("Scanning for quantitative claims...", "info");
    await sleep(600);
    MOCK_PAPER.claims.forEach((c, i) => setTimeout(() => addLog(`  Found claim ${c.id}: "${c.text.slice(0, 50)}..."`, "info"), i * 200));
    await sleep(1200);
    addLog(`${MOCK_PAPER.claims.length} reproducible claims identified`, "success");
    setProgress(33);

    // Phase 2: Env Setup
    setPhaseIdx(2);
    await sleep(400);
    addLog("Setting up replication environment...", "accent");
    addLog("pip install torch==2.0.1 torchtext sacrebleu", "cmd");
    await sleep(700);
    addLog("Cloning reference implementation from GitHub...", "info");
    await sleep(500);
    addLog("git clone https://github.com/tensorflow/tensor2tensor", "cmd");
    await sleep(400);
    addLog("Loading dataset: " + (datasetInput || "WMT2014_EN_DE.tar.gz"), "cmd");
    await sleep(600);
    addLog("Dataset loaded: 4.5M sentence pairs", "success");
    addLog("Environment ready. CUDA: RTX 4090 x2 detected", "success");
    setProgress(50);

    // Phase 3: Replicate
    setPhaseIdx(3);
    await sleep(300);
    addLog("Starting replication experiments...", "accent");

    for (let i = 0; i < MOCK_PAPER.claims.length; i++) {
      const claim = MOCK_PAPER.claims[i];
      await sleep(800);
      addLog(`Replicating ${claim.id}: ${claim.metric}...`, "info");

      if (claim.metric === "Architecture" || claim.metric === "d_model") {
        addLog(`  Verifying architectural parameter from config...`, "info");
        await sleep(300);
        const val = claim.expected;
        setResults(prev => ({ ...prev, [claim.id]: { value: val } }));
        addLog(`  ${claim.id} verified: ${val} ${claim.unit}`, "success");
      } else if (claim.metric === "Training Time") {
        addLog(`  Estimating training time from compute logs...`, "info");
        await sleep(500);
        const val = 3.8;
        setResults(prev => ({ ...prev, [claim.id]: { value: val } }));
        addLog(`  ${claim.id} result: ${val} ${claim.unit} (expected ${claim.expected})`, "warning");
      } else {
        addLog(`  Running evaluation with sacrebleu...`, "info");
        addLog(`  python evaluate.py --model transformer_base --dataset ${claim.metric}`, "cmd");
        await sleep(1000);
        const noise = (Math.random() - 0.5) * 3;
        const val = +(claim.expected + noise).toFixed(2);
        setResults(prev => ({ ...prev, [claim.id]: { value: val } }));
        const gap = Math.abs(val - claim.expected) / claim.expected * 100;
        addLog(`  ${claim.id} result: ${val} ${claim.unit} (Δ${gap.toFixed(1)}%)`, gap < 5 ? "success" : gap < 15 ? "warning" : "danger");
      }
      setProgress(50 + (i + 1) / MOCK_PAPER.claims.length * 33);
    }

    // Phase 4: Gap Analysis
    setPhaseIdx(4);
    await sleep(400);
    addLog("Running reproducibility gap analysis...", "accent");
    await sleep(600);
    addLog("Comparing results against paper claims...", "info");
    await sleep(500);
    addLog("Identifying statistical deviations...", "info");
    await sleep(400);
    addLog("Checking for undocumented implementation details...", "info");
    await sleep(600);
    addLog("Gap analysis complete", "success");
    setProgress(90);

    // Phase 5: Report
    setPhaseIdx(5);
    await sleep(300);
    addLog("Generating reproducibility report...", "accent");
    await sleep(500);
    addLog("Writing detailed findings to report.json", "cmd");
    await sleep(400);
    addLog("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", "accent");
    addLog("REPLICATION COMPLETE", "success");
    addLog("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━", "accent");
    setProgress(100);
    setDone(true);
    setIsRunning(false);
  };

  const reproduced = Object.keys(results).filter(id => {
    const claim = MOCK_PAPER?.claims.find(c => c.id === id);
    if (!claim) return false;
    return Math.abs(results[id].value - claim.expected) / claim.expected * 100 < 5;
  }).length;
  const partial = Object.keys(results).filter(id => {
    const claim = MOCK_PAPER?.claims.find(c => c.id === id);
    if (!claim) return false;
    const g = Math.abs(results[id].value - claim.expected) / claim.expected * 100;
    return g >= 5 && g < 15;
  }).length;
  const failed = Object.keys(results).length - reproduced - partial;
  const repScore = paper ? Math.round((reproduced / paper.claims.length) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif" }}>
      {/* Import fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: ${COLORS.surface}; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 3px; }
        textarea, input { outline: none; }
        textarea:focus, input:focus { border-color: ${COLORS.accent} !important; }
        .phase-dot { transition: all 0.3s ease; }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.4} }
        @keyframes scanline { 0%{transform:translateY(-100%)}100%{transform:translateY(100vh)} }
        .tab-btn { transition: all 0.2s ease; }
        .tab-btn:hover { color: ${COLORS.accent} !important; }
        .btn-run:hover { background: ${COLORS.accent} !important; color: #000 !important; }
        .btn-run:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      {/* Scanline overlay */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 100, overflow: "hidden", opacity: 0.03 }}>
        <div style={{ width: "100%", height: 2, background: "linear-gradient(transparent, #00d4ff, transparent)", animation: "scanline 8s linear infinite" }} />
      </div>

      {/* Header */}
      <div style={{ borderBottom: `1px solid ${COLORS.border}`, background: COLORS.surface, padding: "0 32px" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 32, height: 32, background: `linear-gradient(135deg, ${COLORS.accent}, #0055ff)`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800 }}>A</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: 0.5 }}>ASRE</div>
              <div style={{ fontSize: 10, color: COLORS.textMuted, letterSpacing: 1 }}>AUTONOMOUS SCIENTIFIC REPLICATION ENGINE</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
            {done && <div style={{ fontSize: 12, color: COLORS.success, fontFamily: "monospace" }}>✓ ANALYSIS COMPLETE</div>}
            {isRunning && <div style={{ fontSize: 12, color: COLORS.accent, fontFamily: "monospace", animation: "pulse 1.5s ease infinite" }}>● RUNNING</div>}
            <div style={{ fontSize: 11, color: COLORS.textMuted }}>v2.1.0</div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 32px", display: "grid", gridTemplateColumns: "300px 1fr", gap: 20 }}>
        {/* Left Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Input */}
          <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: 20 }}>
            <div style={{ fontSize: 11, color: COLORS.accent, letterSpacing: 1.5, marginBottom: 16, fontFamily: "monospace" }}>INPUT CONFIGURATION</div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 11, color: COLORS.textMuted, display: "block", marginBottom: 6 }}>PAPER (PDF or ArXiv URL)</label>
              <input
                value={paperInput}
                onChange={e => setPaperInput(e.target.value)}
                placeholder="arxiv.org/abs/1706.03762"
                disabled={isRunning}
                style={{ width: "100%", background: COLORS.surfaceHigh, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "8px 12px", color: COLORS.text, fontSize: 12, fontFamily: "monospace" }}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 11, color: COLORS.textMuted, display: "block", marginBottom: 6 }}>DATASET</label>
              <input
                value={datasetInput}
                onChange={e => setDatasetInput(e.target.value)}
                placeholder="wmt14_en_de or upload file"
                disabled={isRunning}
                style={{ width: "100%", background: COLORS.surfaceHigh, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "8px 12px", color: COLORS.text, fontSize: 12, fontFamily: "monospace" }}
              />
            </div>
            <button
              className="btn-run"
              onClick={runReplication}
              disabled={isRunning}
              style={{ width: "100%", background: COLORS.accentDim, border: `1px solid ${COLORS.accent}`, borderRadius: 6, padding: "10px", color: COLORS.accent, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "monospace", letterSpacing: 1, transition: "all 0.2s ease" }}
            >
              {isRunning ? "▶ RUNNING..." : "▶ RUN REPLICATION"}
            </button>
          </div>

          {/* Pipeline phases */}
          <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: 20 }}>
            <div style={{ fontSize: 11, color: COLORS.accent, letterSpacing: 1.5, marginBottom: 16, fontFamily: "monospace" }}>PIPELINE STATUS</div>
            {PHASES.map((p, i) => {
              const isDone = phaseIdx > i;
              const isActive = phaseIdx === i;
              return (
                <div key={p.id} className="phase-dot" style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: i < PHASES.length - 1 ? `1px solid ${COLORS.border}` : "none" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${isDone ? COLORS.success : isActive ? COLORS.accent : COLORS.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: isDone ? COLORS.success : isActive ? COLORS.accent : COLORS.textMuted, background: isActive ? COLORS.accent + "22" : "transparent", animation: isActive ? "pulse 1.5s ease infinite" : "none", flexShrink: 0 }}>
                    {isDone ? "✓" : p.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: isDone ? COLORS.success : isActive ? COLORS.accent : COLORS.textMuted, fontWeight: isActive ? 600 : 400 }}>{p.label}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Overall progress */}
          {(isRunning || done) && (
            <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 11, color: COLORS.accent, letterSpacing: 1.5, fontFamily: "monospace", alignSelf: "flex-start" }}>OVERALL PROGRESS</div>
              <ProgressRing value={progress} size={80} color={done ? COLORS.success : COLORS.accent} />
              <div style={{ fontSize: 11, color: COLORS.textMuted, textAlign: "center" }}>
                {done ? "Replication complete" : `Phase ${phaseIdx + 1} of ${PHASES.length}`}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Score metrics (show when done) */}
          {done && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
              <MetricPanel label="Rep. Score" value={`${repScore}%`} unit="overall" color={repScore >= 80 ? COLORS.success : repScore >= 50 ? COLORS.warning : COLORS.danger} />
              <MetricPanel label="Reproduced" value={reproduced} unit={`of ${paper?.claims.length} claims`} color={COLORS.success} />
              <MetricPanel label="Partial" value={partial} unit="with gaps" color={COLORS.warning} />
              <MetricPanel label="Failed" value={failed} unit="not reproduced" color={COLORS.danger} />
            </div>
          )}

          {/* Paper info */}
          {paper && (
            <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "16px 20px", display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 40, height: 48, background: `linear-gradient(135deg, ${COLORS.accent}22, ${COLORS.accentDim}22)`, border: `1px solid ${COLORS.accent}44`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>📄</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{paper.title}</div>
                <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 3 }}>{paper.authors}</div>
              </div>
              <div style={{ marginLeft: "auto", fontSize: 11, fontFamily: "monospace", color: COLORS.accent, textAlign: "right" }}>
                {paper.claims.length} CLAIMS<br />
                <span style={{ color: COLORS.textMuted }}>IDENTIFIED</span>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 10, overflow: "hidden", flex: 1 }}>
            <div style={{ display: "flex", borderBottom: `1px solid ${COLORS.border}` }}>
              {["terminal", "claims", "report"].map(tab => (
                <button
                  key={tab}
                  className="tab-btn"
                  onClick={() => setActiveTab(tab)}
                  style={{ padding: "12px 20px", background: "none", border: "none", color: activeTab === tab ? COLORS.accent : COLORS.textMuted, fontSize: 12, fontFamily: "monospace", letterSpacing: 1, cursor: "pointer", borderBottom: activeTab === tab ? `2px solid ${COLORS.accent}` : "2px solid transparent", transition: "all 0.2s" }}
                >
                  {tab.toUpperCase()}
                </button>
              ))}
            </div>

            <div style={{ padding: 20, height: 520, overflowY: "auto" }}>
              {activeTab === "terminal" && (
                <div>
                  {logs.length === 0 && (
                    <div style={{ color: COLORS.textMuted, fontFamily: "monospace", fontSize: 12, textAlign: "center", marginTop: 80 }}>
                      Configure inputs and press RUN REPLICATION to begin
                    </div>
                  )}
                  {logs.map((l, i) => (
                    <TerminalLine key={l.id} text={l.text} type={l.type} delay={0} />
                  ))}
                  {isRunning && (
                    <div style={{ fontFamily: "monospace", fontSize: 12, color: COLORS.accent, animation: "pulse 1s ease infinite", marginTop: 4 }}>▊</div>
                  )}
                  <div ref={logsEndRef} />
                </div>
              )}

              {activeTab === "claims" && (
                <div>
                  {!paper && <div style={{ color: COLORS.textMuted, fontFamily: "monospace", fontSize: 12, textAlign: "center", marginTop: 80 }}>No paper loaded yet</div>}
                  {paper?.claims.map(claim => (
                    <ClaimCard key={claim.id} claim={claim} result={results[claim.id]} />
                  ))}
                </div>
              )}

              {activeTab === "report" && (
                <div>
                  {!done ? (
                    <div style={{ color: COLORS.textMuted, fontFamily: "monospace", fontSize: 12, textAlign: "center", marginTop: 80 }}>Report available after replication completes</div>
                  ) : (
                    <div>
                      <div style={{ marginBottom: 24 }}>
                        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Reproducibility Report</div>
                        <div style={{ fontSize: 12, color: COLORS.textMuted }}>Generated on {new Date().toUTCString()}</div>
                      </div>

                      {/* Score bar */}
                      <div style={{ marginBottom: 24 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                          <span style={{ fontSize: 13, color: COLORS.textDim }}>Reproducibility Score</span>
                          <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: repScore >= 80 ? COLORS.success : repScore >= 50 ? COLORS.warning : COLORS.danger }}>{repScore}%</span>
                        </div>
                        <div style={{ height: 8, background: COLORS.border, borderRadius: 4, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${repScore}%`, background: `linear-gradient(90deg, ${COLORS.accentDim}, ${COLORS.accent})`, borderRadius: 4, transition: "width 1s ease" }} />
                        </div>
                      </div>

                      {/* Summary */}
                      <div style={{ background: COLORS.surfaceHigh, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 16, marginBottom: 20 }}>
                        <div style={{ fontSize: 12, color: COLORS.accent, marginBottom: 10, fontFamily: "monospace" }}>EXECUTIVE SUMMARY</div>
                        <p style={{ fontSize: 13, lineHeight: 1.7, color: COLORS.textDim }}>
                          Replication of <strong style={{ color: COLORS.text }}>{paper.title}</strong> achieved a reproducibility score of <strong style={{ color: repScore >= 80 ? COLORS.success : COLORS.warning }}>{repScore}%</strong> across {paper.claims.length} testable claims.
                          {reproduced} claims were fully reproduced within a 5% margin, {partial} showed partial reproduction with gaps between 5–15%, and {failed} could not be reproduced within acceptable bounds.
                        </p>
                      </div>

                      {/* Gaps */}
                      <div style={{ marginBottom: 20 }}>
                        <div style={{ fontSize: 12, color: COLORS.accent, marginBottom: 12, fontFamily: "monospace" }}>REPRODUCIBILITY GAPS</div>
                        {paper.claims.map(claim => {
                          const r = results[claim.id];
                          if (!r) return null;
                          const gap = Math.abs(r.value - claim.expected) / claim.expected * 100;
                          if (gap < 5) return null;
                          return (
                            <div key={claim.id} style={{ background: COLORS.surfaceHigh, border: `1px solid ${gap < 15 ? COLORS.warning + "44" : COLORS.danger + "44"}`, borderRadius: 8, padding: "12px 16px", marginBottom: 8 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div style={{ fontSize: 12, fontWeight: 600, color: gap < 15 ? COLORS.warning : COLORS.danger }}>{claim.id}: {claim.metric}</div>
                                <div style={{ fontSize: 11, fontFamily: "monospace", color: COLORS.textMuted }}>Δ {gap.toFixed(1)}%</div>
                              </div>
                              <div style={{ fontSize: 12, color: COLORS.textDim, marginTop: 6, lineHeight: 1.5 }}>
                                Expected {claim.expected} {claim.unit}, obtained {r.value.toFixed(2)} {claim.unit}.
                                {gap >= 15 ? " This significant deviation suggests potential undocumented implementation details, different hardware configurations, or dataset preprocessing differences." : " Minor deviation may be attributable to hardware differences or random seeds."}
                              </div>
                            </div>
                          );
                        })}
                        {Object.keys(results).filter(id => {
                          const c = paper.claims.find(c => c.id === id);
                          return c && Math.abs(results[id].value - c.expected) / c.expected * 100 >= 5;
                        }).length === 0 && (
                          <div style={{ fontSize: 13, color: COLORS.success, fontFamily: "monospace" }}>✓ No significant reproducibility gaps detected</div>
                        )}
                      </div>

                      {/* Recommendations */}
                      <div>
                        <div style={{ fontSize: 12, color: COLORS.accent, marginBottom: 12, fontFamily: "monospace" }}>RECOMMENDATIONS</div>
                        {[
                          "Document exact random seeds used during training",
                          "Provide Docker container with pinned dependency versions",
                          "Share preprocessing scripts for dataset preparation",
                          "Specify exact hardware configuration (GPU model, memory)",
                          "Include checkpoints for intermediate training states",
                        ].map((rec, i) => (
                          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, fontSize: 13, color: COLORS.textDim, alignItems: "flex-start" }}>
                            <span style={{ color: COLORS.accent, fontFamily: "monospace", flexShrink: 0 }}>{i + 1}.</span>
                            {rec}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
