import React, { useState, useEffect } from 'react';
import { nutritionApi } from '../services/api';
import { 
  Sparkles, 
  Check, 
  ChevronRight,
  Calculator
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

export const NutritionPage: React.FC = () => {
  // Today's summary and log list
  const [summary, setSummary] = useState<any>(null);
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Target Calculator Form
  const [showCalculator, setShowCalculator] = useState(false);
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState('General Fitness');
  const [activity, setActivity] = useState('Moderately Active');

  // Food log parser state
  const [foodInput, setFoodInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState<any>(null);
  const [editedProtein, setEditedProtein] = useState('');
  const [editedCalories, setEditedCalories] = useState('');

  const fetchNutritionData = async () => {
    try {
      setLoading(true);
      
      const sum = await nutritionApi.getSummary();
      setSummary(sum);

      const weekly = await nutritionApi.getWeekly();
      // Format weekly data for Recharts: map to short day names
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const formattedWeekly = weekly.map((item: any) => {
        const dayIdx = new Date(item.date).getDay();
        // getDay returns 0 for Sunday, adjust so Mon is index 0
        const adjustedIdx = (dayIdx + 6) % 7; 
        return {
          day: days[adjustedIdx],
          Actual: item.actual_protein,
          Target: item.target_protein
        };
      });
      setWeeklyData(formattedWeekly);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNutritionData();
  }, []);

  const handleCalculateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await nutritionApi.calculateTarget({
        weight: parseFloat(weight),
        fitness_goal: goal,
        activity_level: activity
      });
      setShowCalculator(false);
      await fetchNutritionData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleParseFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodInput.trim()) return;

    try {
      setParsing(true);
      setParsedResult(null);
      const res = await nutritionApi.parseLog({ log_text: foodInput });
      setParsedResult(res);
      setEditedProtein(res.estimated_protein?.toString() ?? '');
      setEditedCalories(res.estimated_calories?.toString() ?? '');
    } catch (err) {
      console.error(err);
    } finally {
      setParsing(false);
    }
  };

  const validAmounts = [editedProtein, editedCalories].every(
    value => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0
  );

  const handleSaveLog = async () => {
    if (!parsedResult || !validAmounts) return;
    try {
      setLoading(true);
      await nutritionApi.saveLog({
        log_text: parsedResult.log_text,
        estimated_protein: parseFloat(editedProtein),
        estimated_calories: parseFloat(editedCalories)
      });
      setFoodInput('');
      setParsedResult(null);
      await fetchNutritionData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const proteinPct = summary ? Math.min(100, (summary.actual_protein / summary.target_protein) * 100) : 0;
  const caloriesPct = summary ? Math.min(100, (summary.actual_calories / summary.target_calories) * 100) : 0;

  if (loading && !summary) {
    return <div className="p-8 text-center text-slate-400">Loading nutrition tracking...</div>;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">AI Protein &amp; Diet Tracker</h1>
          <p className="text-slate-400 mt-1">Log diet details in natural language. AI computes target requirements dynamically.</p>
        </div>
        <button
          onClick={() => setShowCalculator(!showCalculator)}
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 border border-darkBorder transition-all"
        >
          <Calculator size={16} /> {showCalculator ? 'Hide Calculator' : 'Recalculate Targets'}
        </button>
      </div>

      {/* Calculator Form */}
      {showCalculator && (
        <form onSubmit={handleCalculateTarget} className="glass-panel p-6 rounded-2xl border border-accentPrimary/40 bg-slate-900 bg-opacity-40 space-y-6 max-w-2xl animate-in slide-in-from-top-2 duration-200">
          <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
            <Calculator className="text-accentPrimary" size={18} /> Daily Needs Calculator
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Weight (kg)</label>
              <input
                type="number"
                required
                min="1"
                placeholder="70"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Goal</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary text-sm"
              >
                <option>Fat Loss</option>
                <option>Muscle Gain</option>
                <option>Body Recomposition</option>
                <option>General Fitness</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Activity Level</label>
              <select
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary text-sm"
              >
                <option>Sedentary</option>
                <option>Lightly Active</option>
                <option>Moderately Active</option>
                <option>Very Active</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-accentPrimary hover:bg-opacity-95 text-white rounded-xl text-xs font-bold"
          >
            Compute Targets
          </button>
        </form>
      )}

      {/* Target Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Protein Tracker Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Protein Intake</span>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-4xl font-extrabold text-white">{summary?.actual_protein || 0}g</h3>
              <span className="text-slate-500">/ {summary?.target_protein || 150}g target</span>
            </div>
          </div>
          
          <div className="mt-6">
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>Goal Progress</span>
              <span>{Math.round(proteinPct)}%</span>
            </div>
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-darkBorder">
              <div 
                className="bg-accentPrimary h-full transition-all duration-500"
                style={{ width: `${proteinPct}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Calories Tracker Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wider">Calorie Budget</span>
            <div className="flex items-baseline gap-2 mt-2">
              <h3 className="text-4xl font-extrabold text-white">{summary?.actual_calories || 0} kcal</h3>
              <span className="text-slate-500">/ {summary?.target_calories || 2000} kcal target</span>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex justify-between text-xs text-slate-400 mb-2">
              <span>Used Budget</span>
              <span>{Math.round(caloriesPct)}%</span>
            </div>
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-darkBorder">
              <div 
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${caloriesPct}%` }}
              ></div>
            </div>
          </div>
        </div>

      </div>

      {/* Main logging and history panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Natural Language Food Logger */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-accentWarning" /> Natural Language Diet Log
            </h2>
            <form onSubmit={handleParseFood} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">What did you eat today?</label>
                <textarea
                  required
                  rows={4}
                  placeholder="e.g. 2 boiled eggs, 1 scoop protein shake, 200g grilled chicken, 150g white rice"
                  value={foodInput}
                  onChange={(e) => setFoodInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-950 border border-darkBorder rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-accentPrimary text-sm leading-relaxed"
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={parsing}
                className="px-5 py-2.5 bg-accentPrimary hover:bg-opacity-90 text-white font-bold rounded-xl text-sm flex items-center gap-2"
              >
                {parsing ? 'AI Analyzing...' : 'Analyze Food Logs'} <ChevronRight size={16} />
              </button>
            </form>

            {/* Parsing Confirmation View */}
            {parsedResult && (
              <div className="mt-6 p-5 bg-slate-900 border border-indigo-500/20 rounded-xl space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <h4 className="font-extrabold text-white text-base">{parsedResult.source === 'ai' ? 'Review AI estimate' : parsedResult.source === 'offline' ? 'Review offline estimate' : 'Couldn’t estimate this meal. Enter the amounts manually.'}</h4>
                <p className="text-xs text-slate-400 italic">"{parsedResult.log_text}"</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Protein (g)</label>
                    <input
                      type="number"
                      required
                      value={editedProtein}
                      onChange={(e) => setEditedProtein(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-darkBorder rounded-lg text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">Calories (kcal)</label>
                    <input
                      type="number"
                      required
                      value={editedCalories}
                      onChange={(e) => setEditedCalories(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-darkBorder rounded-lg text-white text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveLog}
                    disabled={!validAmounts || loading}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <Check size={14} /> Confirm &amp; Save Log
                  </button>
                  <button
                    onClick={() => setParsedResult(null)}
                    className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-xs font-bold hover:text-white"
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Weekly Protein Graph */}
          <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
            <h3 className="font-bold text-white text-lg mb-6">Weekly Protein Intake Progress</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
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
            </div>
          </div>
        </div>

        {/* Today's logged meals list */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white">Today's Meals</h2>
          
          {summary?.logs.length === 0 ? (
            <div className="glass-panel p-10 rounded-2xl border border-darkBorder text-center text-slate-500 text-sm">
              No meals logged today. Write what you ate on the left!
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {summary?.logs.map((log: any) => (
                <div key={log.id} className="glass-panel p-5 rounded-2xl border border-darkBorder space-y-2 card-hover">
                  <div className="flex justify-between items-start">
                    <p className="font-semibold text-sm text-slate-200 line-clamp-2">{log.log_text}</p>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 pt-2 text-xs">
                    <span className="text-accentPrimary font-semibold">{log.estimated_protein}g Protein</span>
                    <span className="text-slate-500">&bull;</span>
                    <span className="text-emerald-400 font-semibold">{log.estimated_calories} kcal</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
