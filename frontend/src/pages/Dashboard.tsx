import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { habitsApi, workoutsApi, goalsApi, analyticsApi } from '../services/api';
import { 
  CheckCircle2, 
  Circle, 
  Dumbbell, 
  Plus, 
  TrendingUp, 
  Award,
  Sparkles,
  Flame
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [greeting, setGreeting] = useState('');
  const [habits, setHabits] = useState<any[]>([]);
  const [workoutDay, setWorkoutDay] = useState<any>(null);
  const [goals, setGoals] = useState<any[]>([]);
  const [momentumData, setMomentumData] = useState<any>(null);
  
  const [incrementingGoalId, setIncrementingGoalId] = useState<string | null>(null);
  const [customIncrement, setCustomIncrement] = useState<{ [key: string]: string }>({});
  
  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const fetchDashboardData = async () => {
    try {
      setGreeting(getGreeting());
      
      // 1. Get today's habits
      const todayHabits = await habitsApi.getToday();
      setHabits(todayHabits);
      
      // 2. Get today's workout details
      try {
        const currentPlan = await workoutsApi.getCurrentPlan();
        if (currentPlan && currentPlan.days) {
          const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
          const todayName = daysOfWeek[new Date().getDay()];
          const todayW = currentPlan.days.find((d: any) => d.weekday === todayName);
          setWorkoutDay(todayW);
        }
      } catch (err) {
        setWorkoutDay(null); // Profile not configured or other
      }

      // 3. Get goals
      const allGoals = await goalsApi.getAll();
      setGoals(allGoals);

      // 4. Get momentum metrics
      const scoreData = await analyticsApi.getMomentum();
      setMomentumData(scoreData);
    } catch (err) {
      console.error("Dashboard fetching error:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleHabit = async (id: string) => {
    try {
      await habitsApi.toggleToday(id);
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleIncrementGoal = async (id: string, amount: number) => {
    try {
      setIncrementingGoalId(id);
      await goalsApi.increment(id, { increment: amount });
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    } finally {
      setIncrementingGoalId(null);
    }
  };

  const handleCustomIncrement = async (id: string) => {
    const amtStr = customIncrement[id];
    const amt = parseFloat(amtStr);
    if (isNaN(amt) || amt <= 0) return;
    
    try {
      setIncrementingGoalId(id);
      await goalsApi.increment(id, { increment: amt });
      // Clear input
      setCustomIncrement(prev => ({ ...prev, [id]: '' }));
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    } finally {
      setIncrementingGoalId(null);
    }
  };

  // Workout metrics
  const completedExercises = workoutDay?.exercises.filter((e: any) => e.is_completed).length || 0;
  const totalExercises = workoutDay?.exercises.length || 0;
  const isWorkoutRest = workoutDay?.is_rest;
  const isWorkoutDone = workoutDay?.is_completed || isWorkoutRest;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="glass-panel p-8 rounded-2xl border border-darkBorder bg-gradient-to-r from-slate-900/80 to-indigo-950/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.15),transparent_70%)]"></div>
        <div className="relative z-10">
          <span className="text-xs font-bold uppercase tracking-wider text-accentPrimary bg-accentPrimary/10 px-3 py-1 rounded-full">Active Momentum</span>
          <h1 className="text-4xl font-extrabold text-white tracking-tight mt-3">
            {greeting}, {user?.full_name || 'Champion'}
          </h1>
          <p className="text-slate-400 mt-2 text-base max-w-xl">
            "Consistency is about long-term trajectory, not perfect daily check-ins. Recovery is just as important as the work."
          </p>
        </div>
      </div>

      {/* Grid of Key Info Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Momentum Score Card */}
        <div className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-400">Momentum Score</p>
            <h3 className="text-3xl font-bold text-white mt-1">
              {momentumData?.daily_score !== undefined ? `${momentumData.daily_score}%` : 'N/A'}
            </h3>
            <p className="text-xs text-accentSuccess flex items-center gap-1 mt-2">
              <Flame size={14} /> Weekly avg: {momentumData?.weekly_score || 0}%
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-accentPrimary">
            <TrendingUp size={24} />
          </div>
        </div>

        {/* Workout Progress Card */}
        <div 
          onClick={() => navigate('/workouts')}
          className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center justify-between cursor-pointer hover:border-accentPrimary/40 transition-colors"
        >
          <div>
            <p className="text-sm font-medium text-slate-400">Today's Workout</p>
            <h3 className="text-2xl font-bold text-white mt-1">
              {isWorkoutRest ? 'Active Recovery' : totalExercises > 0 ? `${completedExercises}/${totalExercises} Exercises` : 'No plan approved'}
            </h3>
            <p className={`text-xs mt-2 ${isWorkoutDone ? 'text-accentSuccess' : 'text-accentWarning'}`}>
              {isWorkoutRest ? 'Rest days are part of progress' : isWorkoutDone ? 'Workout Completed' : 'Pending completion'}
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-accentPrimary">
            <Dumbbell size={24} />
          </div>
        </div>

        {/* Goals Progress Card */}
        <div 
          onClick={() => navigate('/analytics')}
          className="glass-panel p-6 rounded-2xl border border-darkBorder flex items-center justify-between cursor-pointer hover:border-accentPrimary/40 transition-colors"
        >
          <div>
            <p className="text-sm font-medium text-slate-400">Active Goals</p>
            <h3 className="text-3xl font-bold text-white mt-1">
              {goals.filter(g => !g.is_completed).length} Pending
            </h3>
            <p className="text-xs text-slate-500 mt-2">
              {goals.filter(g => g.is_completed).length} Goals Completed
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-accentSuccess">
            <Award size={24} />
          </div>
        </div>

      </div>

      {/* Main Column - Today's Tasks */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Sparkles className="text-accentWarning" size={20} /> Today's Tasks
        </h2>

        <div className="space-y-4">
          
          {/* Workout Task Card */}
          {workoutDay !== null && (
            <div className="glass-panel p-6 rounded-2xl border border-darkBorder bg-slate-900 bg-opacity-40 flex flex-col md:flex-row md:items-center justify-between gap-4 card-hover">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-xl ${isWorkoutDone ? 'bg-emerald-500/10 border border-emerald-500/20 text-accentSuccess' : 'bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary'}`}>
                  <Dumbbell size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-white">Daily Workout Routine</h4>
                  {isWorkoutRest ? (
                    <p className="text-xs text-accentSuccess mt-1">Recovery Day &ndash; "Recovery is part of progress."</p>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1">
                      {completedExercises}/{totalExercises} exercises checked off. Open workouts page to complete items.
                    </p>
                  )}
                  {/* Progress bar */}
                  {!isWorkoutRest && totalExercises > 0 && (
                    <div className="w-48 bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                      <div 
                        className="bg-accentPrimary h-full transition-all duration-300"
                        style={{ width: `${(completedExercises / totalExercises) * 100}%` }}
                      ></div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isWorkoutDone ? 'bg-emerald-500/10 text-accentSuccess border border-emerald-500/20' : 'bg-slate-800 text-slate-400 border border-darkBorder'}`}>
                  {isWorkoutRest ? 'Rest' : isWorkoutDone ? 'Completed' : 'In Progress'}
                </span>
                <button 
                  onClick={() => navigate('/workouts')}
                  className="px-4 py-2 bg-slate-800 border border-darkBorder text-sm rounded-xl font-medium text-white hover:bg-slate-700 transition-colors"
                >
                  Open Routine
                </button>
              </div>
            </div>
          )}

          {/* Lifetime Habits */}
          {habits.length === 0 && workoutDay === null && goals.filter(g => !g.is_completed).length === 0 && (
            <div className="glass-panel p-12 rounded-2xl border border-darkBorder text-center text-slate-500">
              No tasks scheduled for today. Add habits in the Habits tab!
            </div>
          )}

          {habits.map((habit) => (
            <div 
              key={habit.id} 
              className="glass-panel p-6 rounded-2xl border border-darkBorder bg-slate-900 bg-opacity-40 flex items-center justify-between card-hover"
            >
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => handleToggleHabit(habit.id)}
                  className="text-slate-500 hover:text-accentPrimary transition-colors flex-shrink-0"
                >
                  {habit.is_completed ? (
                    <CheckCircle2 size={24} className="text-accentSuccess" />
                  ) : (
                    <Circle size={24} className="text-slate-500 hover:text-white" />
                  )}
                </button>
                <div>
                  <h4 className={`font-bold text-lg ${habit.is_completed ? 'line-through text-slate-500' : 'text-white'}`}>
                    {habit.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">Lifetime Habit</p>
                </div>
              </div>

              <div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${habit.is_completed ? 'bg-emerald-500/10 text-accentSuccess border border-emerald-500/20' : 'bg-slate-800 text-slate-400 border border-darkBorder'}`}>
                  {habit.is_completed ? 'Completed' : 'Pending'}
                </span>
              </div>
            </div>
          ))}

          {/* Quantity Goals (Active) */}
          {goals.filter(g => !g.is_completed).map((goal) => (
            <div 
              key={goal.id} 
              className="glass-panel p-6 rounded-2xl border border-darkBorder bg-slate-900 bg-opacity-40 flex flex-col md:flex-row md:items-center justify-between gap-4 card-hover"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-lg text-white">{goal.name}</h4>
                  <span className="text-xs bg-slate-800 border border-darkBorder px-2.5 py-0.5 rounded-full text-slate-400">
                    Goal
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-sm font-semibold text-accentPrimary">
                    {goal.current_quantity} / {goal.target_quantity} {goal.unit}
                  </span>
                  <div className="w-32 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-accentPrimary h-full transition-all duration-300"
                      style={{ width: `${Math.min(100, (goal.current_quantity / goal.target_quantity) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Progress logger widget */}
              <div className="flex items-center gap-3">
                <button
                  disabled={incrementingGoalId === goal.id}
                  onClick={() => handleIncrementGoal(goal.id, 1)}
                  className="p-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl border border-darkBorder hover:border-accentPrimary/40 transition-all text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus size={14} /> +1 {goal.unit.replace(/s$/, '')}
                </button>
                <div className="flex items-center">
                  <input
                    type="number"
                    min="0"
                    placeholder="+Value"
                    value={customIncrement[goal.id] || ''}
                    onChange={(e) => setCustomIncrement(prev => ({ ...prev, [goal.id]: e.target.value }))}
                    className="w-16 px-2 py-2 bg-slate-900 border border-darkBorder rounded-l-xl focus:outline-none focus:border-accentPrimary text-sm text-center text-white"
                  />
                  <button
                    disabled={incrementingGoalId === goal.id}
                    onClick={() => handleCustomIncrement(goal.id)}
                    className="px-3 py-2 bg-accentPrimary text-white rounded-r-xl border border-accentPrimary text-sm font-bold"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}

        </div>
      </div>
    </div>
  );
};
