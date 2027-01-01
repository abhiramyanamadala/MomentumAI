import React, { useState, useEffect } from 'react';
import { habitsApi, goalsApi } from '../services/api';
import {
  Plus,
  Trash2,
  Check,
  Sparkles,
  Award,
  Archive,
  ArrowRight,
  RefreshCw,
  Zap,
  Flame
} from 'lucide-react';
export const HabitsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'lifetime' | 'goals'>('lifetime');
  
  // Lifetime habit state
  const [habits, setHabits] = useState<any[]>([]);
  const [newHabitName, setNewHabitName] = useState('');
  const [frequencyType, setFrequencyType] = useState<'everyday' | 'weekdays'>('everyday');
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([0,1,2,3,4,5,6]);
  
  // Quantity goals state
  const [goals, setGoals] = useState<any[]>([]);
  const [newGoalName, setNewGoalName] = useState('');
  const [targetQty, setTargetQty] = useState('');
  const [unit, setUnit] = useState('');
  
  // Resolution states
  const [resolvingGoalId, setResolvingGoalId] = useState<string | null>(null);
  const [continueAmt, setContinueAmt] = useState('10');

  const daysOfWeek = [
    { label: 'M', value: 0 },
    { label: 'T', value: 1 },
    { label: 'W', value: 2 },
    { label: 'T', value: 3 },
    { label: 'F', value: 4 },
    { label: 'S', value: 5 },
    { label: 'S', value: 6 }
  ];

  const fetchData = async () => {
    try {
      const allHabits = await habitsApi.getAll();
      setHabits(allHabits);
      
      const allGoals = await goalsApi.getAll();
      setGoals(allGoals);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleWeekdayToggle = (dayVal: number) => {
    if (selectedWeekdays.includes(dayVal)) {
      setSelectedWeekdays(selectedWeekdays.filter(d => d !== dayVal));
    } else {
      setSelectedWeekdays([...selectedWeekdays, dayVal].sort());
    }
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    const weekdays = frequencyType === 'everyday' ? [0,1,2,3,4,5,6] : selectedWeekdays;
    if (weekdays.length === 0) {
      alert("Please select at least one weekday!");
      return;
    }

    try {
      await habitsApi.create({
        name: newHabitName,
        is_lifetime: true,
        weekdays
      });
      setNewHabitName('');
      setFrequencyType('everyday');
      setSelectedWeekdays([0,1,2,3,4,5,6]);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteHabit = async (id: string) => {
    if (!confirm("Are you sure you want to delete this habit?")) return;
    try {
      await habitsApi.delete(id);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalName.trim() || !targetQty || !unit.trim()) return;

    try {
      await goalsApi.create({
        name: newGoalName,
        target_quantity: parseFloat(targetQty),
        unit
      });
      setNewGoalName('');
      setTargetQty('');
      setUnit('');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveGoal = async (id: string, action: 'continue' | 'lifetime' | 'archive') => {
    try {
      const payload: any = { action };
      if (action === 'continue') {
        payload.continue_by = parseFloat(continueAmt) || 10;
      }
      await goalsApi.resolve(id, payload);
      setResolvingGoalId(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const getWeekdayNames = (freqArray: number[]) => {
    const map = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    if (freqArray.length === 7) return 'Every Day';
    return freqArray.map(d => map[d]).join(', ');
  };

  const getLastSevenDays = () => {
    const days = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);

      days.push({
        date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        day: d.getDate(),
        weekday: (d.getDay() + 6) % 7
      });
    }

    return days;
  };

  const activeGoals = goals.filter(g => !g.is_completed);
  const completedGoals = goals.filter(g => g.is_completed);

  const totalCurrentStreak = habits.reduce(
    (max, habit) => Math.max(max, habit.current_streak || 0),
    0
  );

  const totalBestStreak = habits.reduce(
    (max, habit) => Math.max(max, habit.best_streak || 0),
    0
  );

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Habits &amp; Goals</h1>
        <p className="text-slate-400 mt-1">Configure your habits, set milestone goals, and log consistency.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-darkBorder">
        <button
          onClick={() => setActiveTab('lifetime')}
          className={`px-6 py-3 border-b-2 font-bold text-sm transition-all ${activeTab === 'lifetime' ? 'border-accentPrimary text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
        >
          Lifetime Habits (Category 1)
        </button>
        <button
          onClick={() => setActiveTab('goals')}
          className={`px-6 py-3 border-b-2 font-bold text-sm transition-all ${activeTab === 'goals' ? 'border-transparent border-accentPrimary text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
        >
          Quantity Goals (Category 2)
        </button>
      </div>

      {/* Streak Summary */}
      {habits.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-orange-500/10">
                <Flame size={24} className="text-orange-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Current Best Streak
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">
                  {totalCurrentStreak}
                  <span className="text-sm font-medium text-slate-400 ml-2">
                    days
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-darkBorder">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-yellow-500/10">
                <Award size={24} className="text-yellow-400" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  All-Time Best
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">
                  {totalBestStreak}
                  <span className="text-sm font-medium text-slate-400 ml-2">
                    days
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Panels */}
      {activeTab === 'lifetime' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Creation Form */}
          <div className="glass-panel p-6 rounded-2xl border border-darkBorder h-fit">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-accentWarning" /> Create Lifetime Habit
            </h2>
            <form onSubmit={handleCreateHabit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Habit Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Leetcode, Reading"
                  value={newHabitName}
                  onChange={(e) => setNewHabitName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Frequency</label>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <button
                    type="button"
                    onClick={() => { setFrequencyType('everyday'); setSelectedWeekdays([0,1,2,3,4,5,6]); }}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${frequencyType === 'everyday' ? 'bg-accentPrimary border-accentPrimary text-white' : 'bg-slate-900 border-darkBorder text-slate-400 hover:text-white'}`}
                  >
                    Every Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequencyType('weekdays')}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${frequencyType === 'weekdays' ? 'bg-accentPrimary border-accentPrimary text-white' : 'bg-slate-900 border-darkBorder text-slate-400 hover:text-white'}`}
                  >
                    Select Days
                  </button>
                </div>

                {frequencyType === 'weekdays' && (
                  <div className="flex justify-between gap-1 p-2 bg-slate-950 rounded-xl border border-darkBorder">
                    {daysOfWeek.map((day) => {
                      const isSelected = selectedWeekdays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => handleWeekdayToggle(day.value)}
                          className={`w-8 h-8 text-xs font-bold rounded-lg transition-colors ${isSelected ? 'bg-accentPrimary text-white' : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'}`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-white font-bold text-sm gradient-btn flex items-center justify-center gap-2 mt-4"
              >
                <Plus size={16} /> Add Habit
              </button>
            </form>
          </div>

          {/* Habits List */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold text-white mb-4">Active Habits</h2>
            {habits.length === 0 ? (
              <div className="glass-panel p-12 rounded-2xl border border-darkBorder text-center text-slate-500">
                No active habits. Create one on the left to start!
              </div>
            ) : (
              habits.map((habit) => (
                <div
                  key={habit.id}
                  className="glass-panel p-5 rounded-2xl border border-darkBorder"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg text-white">{habit.name}</h3>

                      <p className="text-xs text-slate-400 mt-1">
                        Frequency: {getWeekdayNames(habit.frequencies)}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDeleteHabit(habit.id)}
                      className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500 hover:bg-opacity-10 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs text-slate-500 mb-2">Last 7 days</p>

                    <div className="flex gap-2">
                      {getLastSevenDays().map((day) => {
                        const isScheduled = habit.frequencies.includes(day.weekday);
                        const isCompleted = (habit.completion_dates || []).includes(day.date);

                        return (
                          <div key={day.date} className="flex flex-col items-center gap-1">
                            <span className="text-[10px] text-slate-500">
                              {day.label.charAt(0)}
                            </span>

                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border ${
                                isCompleted
                                  ? 'bg-emerald-500 text-white border-emerald-500'
                                  : isScheduled
                                  ? 'bg-darkBorder text-slate-400 border-darkBorder'
                                  : 'bg-transparent text-slate-600 border-darkBorder'
                              }`}
                            >
                              {isCompleted ? '✓' : day.day}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-5">
                    <div className="bg-slate-900 rounded-xl p-4 border border-darkBorder">
                      <div className="flex items-center gap-2">
                        <Flame size={18} className="text-orange-400" />
                        <span className="text-xs font-semibold text-slate-400">
                          Current Streak
                        </span>
                      </div>

                      <p className="text-2xl font-extrabold text-white mt-2">
                        {habit.current_streak || 0}
                        <span className="text-sm font-medium text-slate-400 ml-1">
                          days
                        </span>
                      </p>

                      <p className="text-xs text-slate-500 mt-2">
                        {(habit.current_streak || 0) >= 100
                          ? "👑 100-day legend!"
                          : (habit.current_streak || 0) >= 30
                          ? "🏆 30-day streak!"
                          : (habit.current_streak || 0) >= 7
                          ? "🔥 One week streak!"
                          : (habit.current_streak || 0) >= 1
                          ? "Keep the momentum going!"
                          : "Start your streak today!"}
                      </p>
                    </div>

                    <div className="bg-slate-900 rounded-xl p-4 border border-darkBorder">
                      <div className="flex items-center gap-2">
                        <Award size={18} className="text-accentWarning" />
                        <span className="text-xs font-semibold text-slate-400">
                          Best Streak
                        </span>
                      </div>

                      <p className="text-2xl font-extrabold text-white mt-2">
                        {habit.best_streak || 0}
                        <span className="text-sm font-medium text-slate-400 ml-1">
                          days
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Goal Form */}
          <div className="glass-panel p-6 rounded-2xl border border-darkBorder h-fit">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Zap size={18} className="text-accentWarning" /> Create Quantity Goal
            </h2>
            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Goal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samsung Research, DSA"
                  value={newGoalName}
                  onChange={(e) => setNewGoalName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Target Qty</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 20, 100"
                    value={targetQty}
                    onChange={(e) => setTargetQty(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Unit</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Papers, Problems"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl text-white font-bold text-sm gradient-btn flex items-center justify-center gap-2 mt-4"
              >
                <Plus size={16} /> Create Goal
              </button>
            </form>
          </div>

          {/* Goals Lists */}
          <div className="lg:col-span-2 space-y-8">
            {/* Active Goals */}
            <div>
              <h2 className="text-xl font-bold text-white mb-4">Active Goals</h2>
              {activeGoals.length === 0 ? (
                <div className="glass-panel p-8 rounded-2xl border border-darkBorder text-center text-slate-500">
                  No active quantity goals. Create one on the left!
                </div>
              ) : (
                <div className="space-y-4">
                  {activeGoals.map(goal => (
                    <div key={goal.id} className="glass-panel p-5 rounded-2xl border border-darkBorder flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg text-white">{goal.name}</h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Progress: {goal.current_quantity} / {goal.target_quantity} {goal.unit}
                        </p>
                      </div>
                      <div className="w-32 bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-accentPrimary h-full"
                          style={{ width: `${(goal.current_quantity / goal.target_quantity) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Completed Goals */}
            <div>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Award className="text-accentWarning" size={20} /> Completed Goals
              </h2>
              {completedGoals.length === 0 ? (
                <div className="glass-panel p-8 rounded-2xl border border-darkBorder text-center text-slate-500">
                  No completed goals yet. Break boundaries to see them here!
                </div>
              ) : (
                <div className="space-y-4">
                  {completedGoals.map(goal => (
                    <div key={goal.id} className="glass-panel p-6 rounded-2xl border border-accentSuccess/40 bg-emerald-950/10 space-y-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
                            {goal.name} <span className="text-xs font-medium text-accentSuccess bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">Target Met</span>
                          </h3>
                          <p className="text-sm text-slate-400 mt-1">
                            {goal.current_quantity}/{goal.target_quantity} {goal.unit} successfully completed!
                          </p>
                        </div>
                        <Check className="text-accentSuccess" size={28} />
                      </div>

                      {resolvingGoalId === goal.id ? (
                        <div className="p-4 bg-slate-900 border border-darkBorder rounded-xl space-y-4 animate-in slide-in-from-top-1 duration-200">
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">Increase Target By</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                value={continueAmt}
                                onChange={(e) => setContinueAmt(e.target.value)}
                                className="w-24 px-3 py-1.5 bg-slate-950 border border-darkBorder rounded-lg focus:outline-none focus:border-accentPrimary text-sm text-center text-white"
                              />
                              <span className="text-sm text-slate-400">{goal.unit}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleResolveGoal(goal.id, 'continue')}
                              className="px-4 py-2 bg-accentPrimary hover:bg-opacity-90 text-white rounded-lg text-xs font-bold"
                            >
                              Confirm Increase
                            </button>
                            <button
                              onClick={() => setResolvingGoalId(null)}
                              className="px-4 py-2 bg-slate-800 text-slate-400 rounded-lg text-xs font-bold hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            onClick={() => setResolvingGoalId(goal.id)}
                            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-darkBorder text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                          >
                            <RefreshCw size={14} /> Continue Goal
                          </button>
                          <button
                            onClick={() => handleResolveGoal(goal.id, 'lifetime')}
                            className="px-4 py-2 bg-accentPrimary hover:bg-opacity-95 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all"
                          >
                            <ArrowRight size={14} /> Convert to Lifetime Habit
                          </button>
                          <button
                            onClick={() => handleResolveGoal(goal.id, 'archive')}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 border border-darkBorder hover:text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                          >
                            <Archive size={14} /> Archive Goal
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
