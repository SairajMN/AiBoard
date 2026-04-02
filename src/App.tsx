import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Github, 
  ShieldCheck, 
  Zap, 
  AlertCircle, 
  ChevronRight, 
  MessageSquare, 
  Settings,
  Bell,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Cpu,
  Code2,
  Activity
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { generateBoardSummary, generateStrategicDecision } from './services/geminiService';

// --- Types ---
interface Metrics {
  revenue: {
    current: number;
    previous: number;
    trend: string;
    history: { name: string; value: number }[];
  };
  github: {
    activePRs: number;
    commits24h: number;
    issuesResolved: number;
    health: string;
  };
  stripe: {
    mrr: number;
    churn: string;
    newCustomers: number;
  };
  governance: {
    securityScore: number;
    complianceStatus: string;
    lastAudit: string;
  };
}

interface Decision {
  id: string;
  title: string;
  description: string;
  agent: string;
  confidence: number;
  status: string;
  timestamp: string;
  impact: string;
  reasoning?: string;
}

// --- Components ---

const StatCard = ({ title, value, trend, icon: Icon, trendUp }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className="p-2 bg-slate-50 rounded-lg">
        <Icon className="w-5 h-5 text-slate-600" />
      </div>
      {trend && (
        <div className={cn(
          "flex items-center text-xs font-medium px-2 py-1 rounded-full",
          trendUp ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
        )}>
          {trendUp ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
          {trend}
        </div>
      )}
    </div>
    <div className="space-y-1">
      <p className="text-sm text-slate-500 font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
    </div>
  </div>
);

const AgentBadge = ({ agent }: { agent: string }) => {
  const getAgentColor = (name: string) => {
    if (name.includes('Kestra')) return 'bg-blue-50 text-blue-600 border-blue-100';
    if (name.includes('Together')) return 'bg-orange-50 text-orange-600 border-orange-100';
    if (name.includes('Cline')) return 'bg-purple-50 text-purple-600 border-purple-100';
    return 'bg-slate-50 text-slate-600 border-slate-100';
  };

  return (
    <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border", getAgentColor(agent))}>
      {agent}
    </span>
  );
};

export default function App() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mRes, dRes] = await Promise.all([
          fetch('/api/metrics'),
          fetch('/api/decisions')
        ]);
        const mData = await mRes.json();
        const dData = await dRes.json();
        setMetrics(mData);
        setDecisions(dData);
        
        // Generate initial AI summary
        const aiSummary = await generateBoardSummary(mData);
        setSummary(aiSummary);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleTriggerDecision = async () => {
    if (!metrics) return;
    setIsGenerating(true);
    const newDecision = await generateStrategicDecision(metrics);
    if (newDecision) {
      try {
        const res = await fetch('/api/decisions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...newDecision,
            agent: "Together/Oumi Decision Engine",
            status: "Proposed",
          })
        });
        const savedDecision = await res.json();
        setDecisions([savedDecision, ...decisions]);
      } catch (err) {
        console.error("Failed to save decision:", err);
      }
    }
    setIsGenerating(false);
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/decisions/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setDecisions(decisions.map(d => d.id === id ? { ...d, status } : d));
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Initializing AutoBoard AI Systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col hidden lg:flex">
        <div className="p-6">
          <div className="flex items-center space-x-3 text-brand-600">
            <div className="bg-brand-600 p-2 rounded-xl">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">AutoBoard AI</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'decisions', label: 'Decision Engine', icon: Cpu },
            { id: 'governance', label: 'Governance', icon: ShieldCheck },
            { id: 'integrations', label: 'Integrations', icon: Github },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                activeTab === item.id 
                  ? "bg-brand-50 text-brand-700" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto">
          <div className="bg-slate-900 rounded-2xl p-4 text-white">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">System Status</span>
            </div>
            <p className="text-sm font-bold">Autonomous Mode Active</p>
            <p className="text-[10px] text-slate-400 mt-1">Monitoring 4 data sources</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center space-x-4">
            <h2 className="text-lg font-bold text-slate-900 capitalize">{activeTab}</h2>
            <div className="h-4 w-px bg-slate-200" />
            <div className="flex items-center space-x-2 text-slate-500 text-sm">
              <Activity className="w-4 h-4" />
              <span>Real-time analysis active</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search metrics..." 
                className="pl-10 pr-4 py-2 bg-slate-50 border-none rounded-full text-sm focus:ring-2 focus:ring-brand-500 transition-all w-64"
              />
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-900 transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white" />
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300" />
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {activeTab === 'dashboard' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              {/* Top Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  title="Monthly Revenue" 
                  value={`$${metrics?.revenue.current.toLocaleString()}`} 
                  trend={metrics?.revenue.trend} 
                  trendUp={true}
                  icon={TrendingUp} 
                />
                <StatCard 
                  title="Stripe MRR" 
                  value={`$${metrics?.stripe.mrr.toLocaleString()}`} 
                  trend="+4.2%" 
                  trendUp={true}
                  icon={Zap} 
                />
                <StatCard 
                  title="Active PRs" 
                  value={metrics?.github.activePRs} 
                  trend="8 Resolved" 
                  trendUp={true}
                  icon={Github} 
                />
                <StatCard 
                  title="Security Score" 
                  value={`${metrics?.governance.securityScore}%`} 
                  trend="Compliant" 
                  trendUp={true}
                  icon={ShieldCheck} 
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Revenue Chart */}
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Revenue Growth</h3>
                      <p className="text-sm text-slate-500">Performance over the last 7 months</p>
                    </div>
                    <select className="bg-slate-50 border-none rounded-lg text-xs font-medium px-3 py-2">
                      <option>Last 7 Months</option>
                      <option>Last Year</option>
                    </select>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={metrics?.revenue.history}>
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area type="monotone" dataKey="value" stroke="#0ea5e9" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* AI Summary Agent */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
                  <div className="flex items-center space-x-2 mb-6">
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">Board Summary</h3>
                  </div>
                  
                  <div className="flex-1 space-y-6">
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                      <div className="flex items-center space-x-2 mb-2">
                        <AgentBadge agent="Kestra Summary Agent" />
                        <span className="text-[10px] text-slate-400">Just now</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {summary?.summary || "Analyzing latest business cycles..."}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Key Insights</h4>
                      {summary?.insights.map((insight: string, idx: number) => (
                        <div key={idx} className="flex items-start space-x-3">
                          <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-500 shrink-0" />
                          <p className="text-sm text-slate-700">{insight}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500">Risk Assessment</span>
                        <span className={cn(
                          "text-xs font-bold px-2 py-1 rounded-full",
                          summary?.riskLevel === 'Low' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        )}>
                          {summary?.riskLevel || "Low"} Risk
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Decisions */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Autonomous Decisions</h3>
                  <button 
                    onClick={handleTriggerDecision}
                    disabled={isGenerating}
                    className="text-sm font-bold text-brand-600 hover:text-brand-700 flex items-center disabled:opacity-50"
                  >
                    {isGenerating ? "Reasoning..." : "Trigger Analysis"}
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {decisions.map((decision) => (
                    <div key={decision.id} className="p-6 hover:bg-slate-50 transition-colors group">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-3">
                            <h4 className="font-bold text-slate-900">{decision.title}</h4>
                            <AgentBadge agent={decision.agent} />
                          </div>
                          <p className="text-sm text-slate-500 max-w-2xl">{decision.description}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className="text-[10px] font-medium text-slate-400 flex items-center">
                              <Activity className="w-3 h-3 mr-1" />
                              Impact: {decision.impact}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400 flex items-center">
                              <ShieldCheck className="w-3 h-3 mr-1" />
                              Confidence: {(decision.confidence * 100).toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end space-y-2">
                          <span className={cn(
                            "text-xs font-bold px-3 py-1 rounded-full",
                            decision.status === 'Executed' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                          )}>
                            {decision.status}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(decision.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'decisions' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="text-center space-y-4">
                <div className="inline-flex p-3 bg-brand-50 rounded-2xl text-brand-600 mb-4">
                  <Cpu className="w-8 h-8" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900">Strategic Decision Engine</h2>
                <p className="text-slate-500 max-w-xl mx-auto">
                  Powered by Together AI & Oumi. Our multi-agent architecture analyzes historical data and real-time metrics to propose high-impact business decisions.
                </p>
                <button 
                  onClick={handleTriggerDecision}
                  disabled={isGenerating}
                  className="bg-brand-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-200 disabled:opacity-50 flex items-center mx-auto"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Running Inference...
                    </>
                  ) : (
                    "Initiate Strategic Analysis"
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {decisions.map((decision) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={decision.id} 
                    className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="space-y-2">
                        <AgentBadge agent={decision.agent} />
                        <h3 className="text-xl font-bold text-slate-900">{decision.title}</h3>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-black text-brand-600">{(decision.confidence * 100).toFixed(0)}%</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Confidence Score</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Proposed Action</h4>
                        <p className="text-slate-600 leading-relaxed">{decision.description}</p>
                        <div className="flex items-center space-x-4">
                          <div className="px-3 py-1 bg-slate-50 rounded-lg text-xs font-bold text-slate-600">
                            Impact: {decision.impact}
                          </div>
                          <div className="px-3 py-1 bg-slate-50 rounded-lg text-xs font-bold text-slate-600">
                            Status: {decision.status}
                          </div>
                        </div>
                      </div>
                      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">AI Reasoning</h4>
                        <p className="text-sm text-slate-500 italic leading-relaxed">
                          {decision.reasoning || "Based on 24/7 monitoring of revenue trends and infrastructure load, this action optimizes for long-term scalability while maintaining current burn rate targets."}
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-xs text-slate-400">
                        <Settings className="w-4 h-4" />
                        <span>Manual Override Available</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        {decision.status === 'Proposed' || decision.status === 'Pending Review' ? (
                          <>
                            <button 
                              onClick={() => handleUpdateStatus(decision.id, 'Rejected')}
                              className="px-6 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                            >
                              Reject
                            </button>
                            <button 
                              onClick={() => handleUpdateStatus(decision.id, 'Executed')}
                              className="px-6 py-2 text-sm font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all"
                            >
                              Approve & Execute
                            </button>
                          </>
                        ) : (
                          <span className="text-sm font-medium text-slate-400">Decision {decision.status}</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'governance' && (
            <div className="space-y-8">
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-slate-900">Governance & Quality</h2>
                  <p className="text-slate-500">Automated PR reviews and security auditing by CodeRabbit.</p>
                </div>
                <div className="flex items-center space-x-8">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-emerald-600">98%</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Security</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">A+</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Code Quality</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                    <Code2 className="w-5 h-5 mr-2 text-brand-500" />
                    Automated PR Reviews
                  </h3>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border border-slate-200">
                            <Github className="w-4 h-4 text-slate-600" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">PR #12{i}: Fix Auth Leak</p>
                            <p className="text-[10px] text-slate-400">Reviewed by CodeRabbit AI</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">Approved</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                    <ShieldCheck className="w-5 h-5 mr-2 text-brand-500" />
                    Compliance Audit Log
                  </h3>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border border-slate-200">
                            <AlertCircle className="w-4 h-4 text-slate-600" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">SOC 2 Compliance Check</p>
                            <p className="text-[10px] text-slate-400">System-wide audit completed</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">2h ago</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="max-w-4xl mx-auto space-y-8">
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Data Sources</h2>
                <p className="text-slate-500 mb-8">Connect your business tools to enable autonomous monitoring.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    { name: 'Stripe', icon: Zap, status: 'Connected', color: 'text-indigo-600', bg: 'bg-indigo-50' },
                    { name: 'GitHub', icon: Github, status: 'Connected', color: 'text-slate-900', bg: 'bg-slate-100' },
                    { name: 'Google Analytics', icon: TrendingUp, status: 'Pending', color: 'text-orange-600', bg: 'bg-orange-50' },
                    { name: 'AWS CloudWatch', icon: Activity, status: 'Disconnected', color: 'text-amber-600', bg: 'bg-amber-50' },
                  ].map((source) => (
                    <div key={source.name} className="p-6 rounded-2xl border border-slate-100 flex items-center justify-between hover:border-brand-200 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className={cn("p-3 rounded-xl", source.bg)}>
                          <source.icon className={cn("w-6 h-6", source.color)} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{source.name}</h4>
                          <p className="text-xs text-slate-400">Real-time data sync</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end space-y-2">
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full",
                          source.status === 'Connected' ? "bg-emerald-50 text-emerald-600" : 
                          source.status === 'Pending' ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-400"
                        )}>
                          {source.status}
                        </span>
                        <button className="text-xs font-bold text-brand-600 hover:underline">Configure</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden">
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-2">Autonomous Agent Configuration</h3>
                  <p className="text-slate-400 text-sm mb-6 max-w-lg">
                    Configure how your AI board members interact with your systems. Set thresholds for autonomous execution vs. manual approval.
                  </p>
                  <div className="flex items-center space-x-4">
                    <button className="bg-white text-slate-900 px-6 py-2 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all">
                      Manage Agents
                    </button>
                    <button className="text-slate-400 hover:text-white px-6 py-2 font-bold text-sm transition-all">
                      View Audit Logs
                    </button>
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 blur-3xl rounded-full -mr-32 -mt-32" />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
