import { useEffect, useMemo, useState } from 'react'
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api, LabMetric, Report } from './api'

const DEFAULT_USER = {
  full_name: 'Alok Kumar',
  email: 'alok.kumar@example.com',
}

const DEFAULT_LAB_METRICS: LabMetric[] = [
  { test: 'Hemoglobin', result: '13.2 g/dL', numericValue: 13.2, referenceRange: '12.0 - 15.5', status: 'normal' },
  { test: 'WBC Count', result: '11.8 K/μL', numericValue: 11.8, referenceRange: '4.0 - 11.0', status: 'high', note: 'Slightly elevated. It may indicate infection or inflammation.' },
  { test: 'Platelets', result: '2.1 Lakh/μL', numericValue: 2.1, referenceRange: '1.5 - 4.5', status: 'normal' },
  { test: 'Glucose', result: '98 mg/dL', numericValue: 98, referenceRange: '70 - 110', status: 'normal' },
  { test: 'Vitamin D', result: '18 ng/mL', numericValue: 18, referenceRange: '30 - 100', status: 'low', note: 'Low. Consider more sunlight and vitamin D rich diet.' },
]

const TREND_SERIES: Record<string, Array<{ date: string; Hemoglobin: number; WBC: number; VitaminD: number }>> = {
  '1M': [
    { date: 'Nov 15', Hemoglobin: 106, WBC: 88, VitaminD: 76 },
    { date: 'Nov 22', Hemoglobin: 112, WBC: 122, VitaminD: 62 },
    { date: 'Nov 29', Hemoglobin: 104, WBC: 114, VitaminD: 54 },
    { date: 'Dec 06', Hemoglobin: 103, WBC: 124, VitaminD: 38 },
    { date: 'Dec 13', Hemoglobin: 101, WBC: 118, VitaminD: 24 },
  ],
  '3M': [
    { date: 'Sep 20', Hemoglobin: 109, WBC: 96, VitaminD: 85 },
    { date: 'Oct 15', Hemoglobin: 107, WBC: 105, VitaminD: 74 },
    { date: 'Nov 15', Hemoglobin: 106, WBC: 88, VitaminD: 76 },
    { date: 'Dec 13', Hemoglobin: 101, WBC: 118, VitaminD: 24 },
  ],
  '6M': [
    { date: 'Jul', Hemoglobin: 114, WBC: 92, VitaminD: 90 },
    { date: 'Sep', Hemoglobin: 109, WBC: 96, VitaminD: 84 },
    { date: 'Nov', Hemoglobin: 106, WBC: 88, VitaminD: 76 },
    { date: 'Dec', Hemoglobin: 101, WBC: 118, VitaminD: 24 },
  ],
  '1Y': [
    { date: 'Q1', Hemoglobin: 116, WBC: 94, VitaminD: 92 },
    { date: 'Q2', Hemoglobin: 112, WBC: 98, VitaminD: 86 },
    { date: 'Q3', Hemoglobin: 108, WBC: 102, VitaminD: 75 },
    { date: 'Q4', Hemoglobin: 101, WBC: 118, VitaminD: 24 },
  ],
}

export default function App() {
  const [user, setUser] = useState<any>(null)
  const [ready, setReady] = useState(false)
  const [demoMode, setDemoMode] = useState(false)

  useEffect(() => {
    api
      .get('/api/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => {
        // Fallback to preview shell if backend is not running yet
        setUser(DEFAULT_USER)
        setDemoMode(true)
      })
      .finally(() => setReady(true))
  }, [])

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600 text-sm">
        Loading Medical Report Analyzer…
      </div>
    )
  }

  return (
    <Shell
      user={user || DEFAULT_USER}
      demoMode={demoMode}
      onLogout={() => {
        localStorage.removeItem('med_token')
        setUser(DEFAULT_USER)
        setDemoMode(true)
      }}
    />
  )
}

function Shell({ user, demoMode, onLogout }: { user: any; demoMode: boolean; onLogout: () => void }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [reports, setReports] = useState<Report[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string }>>([
    {
      role: 'assistant',
      text: 'Here are some simple tips based on your report:',
    },
  ])
  const [timeframe, setTimeframe] = useState<'1M' | '3M' | '6M' | '1Y'>('1M')
  const navigate = useNavigate()

  useEffect(() => {
    api
      .get('/api/reports')
      .then((r) => {
        if (Array.isArray(r.data)) setReports(r.data)
      })
      .catch(() => {})
  }, [])

  const initials = (user?.full_name || 'Alok Kumar')
    .split(' ')
    .map((part: string) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleSendChat = async () => {
    const trimmed = chatInput.trim()
    if (!trimmed) return
    setChatMessages((prev) => [...prev, { role: 'user', text: trimmed }])
    setChatInput('')
    try {
      const res = await api.post('/api/chat', { question: trimmed })
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.data?.answer || 'Consider discussing this marker with a qualified physician.' },
      ])
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Keep Vitamin D intake steady with sunlight/diet and recheck WBC Count if fever or fatigue persists.',
        },
      ])
    }
  }

  return (
    <div className="med-shell">
      <aside className="med-sidebar">
        <div>
          <div className="med-brand">
            <div className="w-11 h-11 rounded-2xl bg-sky-200/90 text-blue-700 flex items-center justify-center shadow-sm">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div className="med-brand-title">Medical Report Analyzer</div>
            <div className="med-brand-sub">Understand Your Health with AI</div>
          </div>

          <nav className="med-nav">
            <NavLink to="/" end className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/upload" className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <Upload className="w-4 h-4" />
              <span>Upload Report</span>
            </NavLink>
            <NavLink to="/reports" className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <FileText className="w-4 h-4" />
              <span>My Reports</span>
            </NavLink>
            <NavLink to="/insights" className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <Activity className="w-4 h-4" />
              <span>Health Insights</span>
            </NavLink>
            <NavLink to="/assistant" className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <MessageSquare className="w-4 h-4" />
              <span>AI Assistant</span>
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `med-nav-item ${isActive ? 'active' : ''}`}>
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </NavLink>
          </nav>
        </div>

        <div>
          <div className="med-priority-card">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="text-xs font-extrabold text-slate-900 leading-snug">
              Your Health
              <br />
              Our Priority
            </div>
            <div className="text-[10.5px] text-slate-600 mt-1">Powered by AI for Better Care</div>
          </div>

          <button type="button" onClick={onLogout} className="med-user-pill w-full" title="Account options">
            <span className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                {initials}
              </span>
              <span>{user?.full_name || 'Alok Kumar'}</span>
            </span>
            <ChevronDown className="w-4 h-4 text-slate-300" />
          </button>
        </div>
      </aside>

      <main className="med-main">
        <header className="med-topbar">
          <div className="med-search">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports, test names..."
            />
          </div>

          <div className="flex items-center gap-3">
            {demoMode && (
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Sample Preview
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                2
              </span>
            </button>
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
              {initials}
            </div>
          </div>
        </header>

        <Routes>
          <Route
            path="/"
            element={
              <DashboardHome
                userName={user?.full_name || 'Alok Kumar'}
                searchQuery={searchQuery}
                reportsCount={reports.length || 3}
                timeframe={timeframe}
                setTimeframe={setTimeframe}
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatMessages={chatMessages}
                onSendChat={handleSendChat}
                onResetChat={() =>
                  setChatMessages([{ role: 'assistant', text: 'Here are some simple tips based on your report:' }])
                }
              />
            }
          />
          <Route path="/upload" element={<UploadPage onUploaded={(r) => setReports((prev) => [r, ...prev])} />} />
          <Route path="/reports" element={<ReportsPage reports={reports} setReports={setReports} searchQuery={searchQuery} />} />
          <Route path="/insights" element={<InsightsPage timeframe={timeframe} setTimeframe={setTimeframe} />} />
          <Route
            path="/assistant"
            element={
              <AssistantPage
                chatInput={chatInput}
                setChatInput={setChatInput}
                chatMessages={chatMessages}
                onSendChat={handleSendChat}
              />
            }
          />
          <Route path="/settings" element={<SettingsPage user={user} onLogout={onLogout} />} />
        </Routes>
      </main>
    </div>
  )
}

function DashboardHome({
  userName,
  searchQuery,
  reportsCount,
  timeframe,
  setTimeframe,
  chatInput,
  setChatInput,
  chatMessages,
  onSendChat,
  onResetChat,
}: {
  userName: string
  searchQuery: string
  reportsCount: number
  timeframe: '1M' | '3M' | '6M' | '1Y'
  setTimeframe: (tf: '1M' | '3M' | '6M' | '1Y') => void
  chatInput: string
  setChatInput: (v: string) => void
  chatMessages: Array<{ role: 'assistant' | 'user'; text: string }>
  onSendChat: () => void
  onResetChat: () => void
}) {
  const filteredMetrics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return DEFAULT_LAB_METRICS
    return DEFAULT_LAB_METRICS.filter(
      (m) => m.test.toLowerCase().includes(q) || m.result.toLowerCase().includes(q) || m.referenceRange.toLowerCase().includes(q),
    )
  }, [searchQuery])

  const donutData = [
    { name: 'Normal Range', value: 3, color: '#10b981' },
    { name: 'Abnormal', value: 2, color: '#ef4444' },
    { name: 'Borderline', value: 0, color: '#3b82f6' },
  ]

  const trendData = TREND_SERIES[timeframe] || TREND_SERIES['1M']

  const downloadSummary = () => {
    const lines = [
      `Medical Report Summary - ${userName}`,
      'Generated: Dec 15, 2025',
      'Health Score: 82% (Good Health)',
      '',
      ...DEFAULT_LAB_METRICS.map((m) => `${m.test}: ${m.result} (Ref: ${m.referenceRange}) [${m.status.toUpperCase()}]`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'medical-report-summary.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* Hero Banner */}
      <section className="med-hero">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Welcome, {userName}!</h1>
          <p className="text-sm text-slate-600 mt-1">Get easy insights from your medical reports</p>
        </div>

        <div className="hidden sm:flex items-center gap-4">
          <svg width="150" height="48" viewBox="0 0 150 48" fill="none" aria-hidden="true">
            <path
              d="M0 28 H34 L44 12 L56 42 L68 6 L80 36 L90 28 H150"
              stroke="#3b82f6"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.7"
            />
          </svg>
          <div className="med-hero-badge">
            <span>A Healthier You, A Happier Tomorrow</span>
            <span className="text-blue-600">💙</span>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="med-kpi-grid">
        <div className="med-card med-kpi-card">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Total Reports</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-slate-900">{reportsCount}</span>
              <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                <ArrowUp className="w-3 h-3" /> +1 this month
              </span>
            </div>
          </div>
        </div>

        <div className="med-card med-kpi-card">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Abnormal Values</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-slate-900">2</span>
              <span className="text-xs font-semibold text-amber-600 inline-flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3" /> Needs Attention
              </span>
            </div>
          </div>
        </div>

        <div className="med-card med-kpi-card">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Health Score</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-slate-900">82%</span>
              <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-0.5">
                <CheckCircle2 className="w-3 h-3" /> Good Health
              </span>
            </div>
          </div>
        </div>

        <div className="med-card med-kpi-card">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Clock3 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Last Analysis</div>
            <div className="text-lg font-extrabold text-slate-900 leading-tight">Dec 15, 2025</div>
            <div className="text-[11px] text-slate-500">2 days ago</div>
          </div>
        </div>
      </section>

      {/* Middle Section: Report Analysis & Health Overview */}
      <section className="med-mid-grid">
        <div className="med-card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Report Analysis</h2>
            </div>
            <button type="button" onClick={downloadSummary} className="med-btn secondary">
              <Download className="w-3.5 h-3.5" />
              Download Report
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
            {/* Lab Report Table */}
            <div className="md:col-span-6 border border-slate-200 rounded-xl p-3 bg-slate-50/60">
              <div className="flex items-center gap-2 pb-2 mb-2 border-b border-slate-200">
                <span className="w-5 h-5 rounded bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center">
                  +
                </span>
                <span className="text-xs font-bold text-slate-800">Lab Report</span>
              </div>
              <table className="med-table">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Result</th>
                    <th>Reference Range</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMetrics.map((m) => (
                    <tr key={m.test}>
                      <td className="font-medium">{m.test}</td>
                      <td className="font-semibold text-slate-900">{m.result}</td>
                      <td>
                        <span
                          className={
                            m.status === 'high'
                              ? 'text-rose-600 font-semibold inline-flex items-center gap-0.5'
                              : m.status === 'low'
                                ? 'text-amber-600 font-semibold inline-flex items-center gap-0.5'
                                : 'text-slate-600'
                          }
                        >
                          {m.referenceRange}
                          {m.status === 'high' && <ArrowUp className="w-3 h-3" />}
                          {m.status === 'low' && <ArrowDown className="w-3 h-3" />}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Alert & Key Findings */}
            <div className="md:col-span-6 space-y-3">
              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  !
                </span>
                <div>
                  <div className="text-xs font-bold text-rose-900">2 Values are Outside Normal Range</div>
                  <div className="text-[11.5px] text-rose-700 mt-0.5">
                    You may want to consult a doctor for further advice.
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="text-xs font-bold text-slate-800">Key Findings</div>
                <div className="flex items-start gap-2 text-xs">
                  <ArrowUp className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">WBC Count: 11.8 K/μL</span>
                    <p className="text-[11.5px] text-slate-600 underline decoration-rose-200">
                      Slightly elevated. It may indicate infection or inflammation.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-xs">
                  <ArrowDown className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">Vitamin D: 18 ng/mL</span>
                    <p className="text-[11.5px] text-slate-600">Low. Consider more sunlight and vitamin D rich diet.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Health Overview Donut */}
        <div className="med-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                ◔
              </span>
              <h2 className="text-base font-bold text-slate-900">Health Overview</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
              <div className="sm:col-span-7 relative h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-slate-900">82%</span>
                  <span className="text-[10.5px] font-medium text-slate-500">Health Score</span>
                </div>
              </div>

              <div className="sm:col-span-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Normal Range
                  </span>
                  <span className="font-bold text-slate-900">3</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Abnormal
                  </span>
                  <span className="font-bold text-slate-900">2</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    Borderline
                  </span>
                  <span className="font-bold text-slate-900">0</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-emerald-50/90 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Overall your reports look mostly good, but keep an eye on WBC and Vitamin D levels.</span>
          </div>
        </div>
      </section>

      {/* Bottom Section: Health Trends & AI Health Assistant */}
      <section className="med-bottom-grid">
        <div className="med-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Health Trends</h2>
            </div>
            <div className="flex items-center gap-1">
              {(['1M', '3M', '6M', '1Y'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`med-pill-btn ${timeframe === tf ? 'active' : ''}`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 150]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                <Line type="monotone" dataKey="Hemoglobin" stroke="#2563eb" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="WBC" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="VitaminD" stroke="#f59e0b" strokeWidth={2.2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="med-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">AI Health Assistant</h2>
              </div>
              <button type="button" onClick={onResetChat} className="med-btn">
                <Plus className="w-3.5 h-3.5" />
                New Chat
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5 max-h-36 overflow-y-auto">
              <div className="font-semibold text-slate-800">{chatMessages[0]?.text}</div>
              <ul className="space-y-1 text-slate-700">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Increase Vitamin D through sunlight and diet (fish, eggs, fortified foods).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Keep an eye on WBC count and stay hydrated.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Maintain a balanced diet and regular exercise.</span>
                </li>
              </ul>
              {chatMessages.slice(1).map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg px-2.5 py-1.5 ${
                    m.role === 'user' ? 'bg-blue-600 text-white ml-6' : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSendChat()}
              placeholder="Ask anything about your report..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-blue-500 focus:bg-white"
            />
            <button type="button" onClick={onSendChat} className="med-btn px-3 py-2" aria-label="Send message">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  )
}

function UploadPage({ onUploaded }: { onUploaded: (r: Report) => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState('')

  const upload = async () => {
    if (!file) return
    setStatus('Uploading and analyzing report…')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await api.post('/api/reports/upload', fd)
      onUploaded(res.data)
      setStatus('Report analyzed successfully.')
    } catch {
      setStatus('Backend not connected; previewed locally.')
    }
  }

  return (
    <div className="med-card mt-4 space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Upload Medical Report</h2>
      <label className="block border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center cursor-pointer hover:border-blue-400 bg-slate-50/70">
        <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
        <div className="text-sm font-semibold text-slate-800">{file ? file.name : 'Choose a PDF or lab image to analyze'}</div>
        <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" onClick={upload} className="med-btn" disabled={!file}>
          Analyze Report
        </button>
        {status && <span className="text-xs text-slate-600">{status}</span>}
      </div>
    </div>
  )
}

function ReportsPage({
  reports,
  setReports,
  searchQuery,
}: {
  reports: Report[]
  setReports: React.Dispatch<React.SetStateAction<Report[]>>
  searchQuery: string
}) {
  const items = reports.filter((r) => r.original_name.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <div className="med-card mt-4 space-y-3">
      <h2 className="text-lg font-bold text-slate-900">My Reports</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No uploaded reports match your filter yet.</p>
      ) : (
        <table className="med-table">
          <thead>
            <tr>
              <th>Report Name</th>
              <th>Category</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id}>
                <td className="font-medium">{r.original_name}</td>
                <td>{r.category}</td>
                <td>{r.status}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => setReports((prev) => prev.filter((x) => x.id !== r.id))}
                    className="text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function InsightsPage({
  timeframe,
  setTimeframe,
}: {
  timeframe: '1M' | '3M' | '6M' | '1Y'
  setTimeframe: (tf: '1M' | '3M' | '6M' | '1Y') => void
}) {
  const trendData = TREND_SERIES[timeframe] || TREND_SERIES['1M']
  return (
    <div className="med-card mt-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Health Insights & Trends</h2>
        <div className="flex gap-1">
          {(['1M', '3M', '6M', '1Y'] as const).map((tf) => (
            <button key={tf} type="button" onClick={() => setTimeframe(tf)} className={`med-pill-btn ${timeframe === tf ? 'active' : ''}`}>
              {tf}
            </button>
          ))}
        </div>
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 150]} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="Hemoglobin" stroke="#2563eb" strokeWidth={2.5} />
            <Line type="monotone" dataKey="WBC" stroke="#10b981" strokeWidth={2.5} />
            <Line type="monotone" dataKey="VitaminD" stroke="#f59e0b" strokeWidth={2.5} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function AssistantPage({
  chatInput,
  setChatInput,
  chatMessages,
  onSendChat,
}: {
  chatInput: string
  setChatInput: (v: string) => void
  chatMessages: Array<{ role: 'assistant' | 'user'; text: string }>
  onSendChat: () => void
}) {
  return (
    <div className="med-card mt-4 space-y-4">
      <h2 className="text-lg font-bold text-slate-900">AI Health Assistant</h2>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {chatMessages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-xl px-4 py-2.5 text-sm ${
              m.role === 'user' ? 'bg-blue-600 text-white ml-auto max-w-md' : 'bg-slate-100 text-slate-800 max-w-xl'
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSendChat()}
          placeholder="Ask anything about your report..."
          className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm"
        />
        <button type="button" onClick={onSendChat} className="med-btn">
          <Send className="w-4 h-4" /> Send
        </button>
      </div>
    </div>
  )
}

function SettingsPage({ user, onLogout }: { user: any; onLogout: () => void }) {
  return (
    <div className="med-card mt-4 space-y-3">
      <h2 className="text-lg font-bold text-slate-900">Settings</h2>
      <div className="text-sm text-slate-700">Name: {user?.full_name || 'Alok Kumar'}</div>
      <div className="text-sm text-slate-700">Email: {user?.email || 'alok.kumar@example.com'}</div>
      <button type="button" onClick={onLogout} className="med-btn secondary mt-2">
        <LogOut className="w-4 h-4" /> Reset Session
      </button>
    </div>
  )
}
