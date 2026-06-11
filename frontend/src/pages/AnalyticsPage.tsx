import React, { useState, useEffect } from 'react';
import { analyticsApi } from '../services/api';
import { 
  LineChart, 
  Line, 
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Flame, 
  Dumbbell, 
  Award, 
  Apple, 
  Activity, 
  TrendingUp,
  Sparkles
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const [momentum, setMomentum] = useState<any>(null);
  const [lifetime, setLifetime] = useState<any>(null);
  const [goals, setGoals] = useState<any[]>([]);
  const [workoutGrowth, setWorkoutGrowth] = useState<any[]>([]);
  const [proteinWeekly, setProteinWeekly] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // 1. Get momentum scores
      const mom = await analyticsApi.getMomentum();
      setMomentum(mom);
      
      // 2. Get lifetime metrics
      const life = await analyticsApi.getLifetime();
      setLifetime(life);

      // 3. Get goals progress
      const goalProg = await analyticsApi.getGoalsProgress();
      setGoals(goalProg);

      // 4. Get workout growth history
      const growth = await analyticsApi.getWorkoutGrowth();
      setWorkoutGrowth(growth);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Let's load the weekly protein data as well. We can do a fetch inside the fetchAnalyticsData function using our api client or import it.
  // Wait, let's load it directly from api.ts. We can just import nutritionApi!
  useEffect(() => {
    // We will import nutritionApi inside the function or just fetch it. Let's fetch it:
    const loadProtein = async () => {
      try {
        const { nutritionApi } = await import('../services/api');
        const data = await nutritionApi.getWeekly();
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const formatted = data.map((item: any) => {
          const dayIdx = new Date(item.date).getDay();
          const adjustedIdx = (dayIdx + 6) % 7; 
          return {
            day: days[adjustedIdx],
            Actual: item.actual_protein,
            Target: item.target_protein
          };
        });
        setProteinWeekly(formatted);
      } catch (err) {
        console.error(err);
      }
    };
    loadProtein();
    fetchAnalyticsData();
  }, []);

  if (loading && !momentum && !lifetime) {
    return <div className="p-8 text-center text-slate-400">Loading analytics dashboard...</div>;
  }

  // Format momentum history for Recharts
  const momentumChartData = momentum?.daily_history.map((h: any) => {
    const dateObj = new Date(h.date);
    return {
      date: `${dateObj.getMonth() + 1}/${dateObj.getDate()}`,
      Score: h.momentum_score
    };
  }) || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Analytics Ledger</h1>
        <p className="text-slate-400 mt-1">Review your long-term consistency metrics, progressive workouts, and lifetime stats.</p>
      </div>

      {/* Top Level Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Daily Score Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary rounded-xl">
            <Activity size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block uppercase">Today's Momentum</span>
            <h3 className="text-2xl font-black text-white mt-0.5">{momentum?.daily_score || 0}%</h3>
          </div>
        </div>

        {/* Weekly Avg Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary rounded-xl">
            <Flame size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block uppercase">Weekly Average</span>
            <h3 className="text-2xl font-black text-white mt-0.5">{momentum?.weekly_score || 0}%</h3>
          </div>
        </div>

        {/* Monthly Avg Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-accentSuccess rounded-xl">
            <TrendingUp size={24} />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block uppercase">Monthly Average</span>
            <h3 className="text-2xl font-black text-white mt-0.5">{momentum?.monthly_score || 0}%</h3>
          </div>
        </div>

      </div>

      {/* Momentum Score Historical Trend */}
      <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
        <h3 className="font-extrabold text-white text-lg mb-4 flex items-center gap-2">
          <Sparkles className="text-accentWarning" size={18} /> Momentum Score (Last 7 Days)
        </h3>
        <p className="text-xs text-slate-400 mb-6">Calculates the percentage of daily completed habits, workouts, and protein targets.</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={momentumChartData}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#12141c', borderColor: '#1e2230', borderRadius: '10px' }}
                labelStyle={{ color: '#fff' }}
              />
              <Area type="monotone" dataKey="Score" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorScore)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Workout Growth & Protein Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Workout Progression */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
          <h3 className="font-bold text-white text-lg mb-4">Workout Overload growth</h3>
          <p className="text-xs text-slate-400 mb-6">Tracks the reps/durations logged for pushups, squats, and planks over weekly planning cycles.</p>
          <div className="h-64">
            {workoutGrowth.length === 0 || workoutGrowth.every(g => g.history.length === 0) ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No historical overload data available. Complete workouts to see progression charts!
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart>
                  <XAxis dataKey="week_label" stroke="#94a3b8" fontSize={11} tickLine={false} allowDuplicatedCategory={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#12141c', borderColor: '#1e2230', borderRadius: '10px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  {workoutGrowth.map((g, idx) => {
                    const colors = ["#6366f1", "#10b981", "#f59e0b"];
                    return (
                      <Line 
                        key={g.exercise_name}
                        data={g.history}
                        name={g.exercise_name}
                        dataKey="reps"
                        type="monotone"
                        stroke={colors[idx % colors.length]}
                        strokeWidth={2.5}
                        activeDot={{ r: 6 }}
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Protein target bar chart */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
          <h3 className="font-bold text-white text-lg mb-4">Daily Protein vs Target</h3>
          <p className="text-xs text-slate-400 mb-6">Compares your logged daily protein (g) against the calculated requirement.</p>
          <div className="h-64">
            {proteinWeekly.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No weekly diet logs available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proteinWeekly}>
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#12141c', borderColor: '#1e2230', borderRadius: '10px' }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Bar dataKey="Actual" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" fill="#1e2230" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* Bottom Row - Lifetime metrics and goals list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Lifetime Metrics list */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder h-fit space-y-6">
          <h3 className="font-extrabold text-white text-lg">Lifetime Progress Ledger</h3>
          <div className="space-y-4">
            
            {/* Metric 1 */}
            <div className="flex items-center justify-between border-b border-darkBorder pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary">
                  <Dumbbell size={16} />
                </div>
                <span className="text-sm text-slate-300 font-medium">Workouts Completed</span>
              </div>
              <span className="font-bold text-white text-base">{lifetime?.total_workouts_completed || 0}</span>
            </div>

            {/* Metric 2 */}
            <div className="flex items-center justify-between border-b border-darkBorder pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-accentSuccess">
                  <Award size={16} />
                </div>
                <span className="text-sm text-slate-300 font-medium">Research Papers Read</span>
              </div>
              <span className="font-bold text-white text-base">{lifetime?.total_research_papers_read || 0}</span>
            </div>

            {/* Metric 3 */}
            <div className="flex items-center justify-between border-b border-darkBorder pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary">
                  <Activity size={16} />
                </div>
                <span className="text-sm text-slate-300 font-medium">Leetcode Problems Solved</span>
              </div>
              <span className="font-bold text-white text-base">{lifetime?.total_leetcode_solved || 0}</span>
            </div>

            {/* Metric 4 */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-accentWarning">
                  <Apple size={16} />
                </div>
                <span className="text-sm text-slate-300 font-medium">Total Protein Consumed</span>
              </div>
              <span className="font-bold text-white text-base">{lifetime?.total_protein_consumed || 0} g</span>
            </div>

          </div>
        </div>

        {/* Quantity goal progress lists */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-darkBorder space-y-6">
          <h3 className="font-extrabold text-white text-lg">Quantity Goals Status</h3>
          <div className="space-y-5">
            {goals.length === 0 ? (
              <div className="p-10 text-center text-slate-500 text-sm">No quantity goals configured yet.</div>
            ) : (
              goals.map(goal => (
                <div key={goal.id} className="space-y-2">
                  <div className="flex justify-between items-baseline text-sm">
                    <span className="font-bold text-slate-200">{goal.name}</span>
                    <span className="text-xs text-slate-400 font-semibold">
                      {goal.current} / {goal.target} {goal.unit}
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-darkBorder">
                    <div 
                      className={`h-full ${goal.is_completed ? 'bg-accentSuccess' : 'bg-accentPrimary'}`}
                      style={{ width: `${Math.min(100, (goal.current / goal.target) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
