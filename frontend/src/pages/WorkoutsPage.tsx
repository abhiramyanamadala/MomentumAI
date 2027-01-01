import React, { useState, useEffect } from 'react';
import { workoutsApi } from '../services/api';
import { 
  Dumbbell, 
  Sparkles, 
  Edit, 
  Check, 
  RefreshCw, 
  Circle, 
  CheckCircle2, 
  Info,
  Calendar,
  Plus,
  Trash
} from 'lucide-react';

export const WorkoutsPage: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [gender, setGender] = useState('Male');
  const [fitnessGoal, setFitnessGoal] = useState('General Fitness');
  const [equipment, setEquipment] = useState('None');
  const [restDays, setRestDays] = useState('Wednesday, Saturday');
  const [currentAbility, setCurrentAbility] = useState('');

  // Editing Plan Draft State
  const [editMode, setEditMode] = useState(false);
  const [editedPlanDays, setEditedPlanDays] = useState<any[]>([]);

  const fetchWorkoutData = async () => {
    try {
      setLoading(true);
      
      // Load profile
      const prof = await workoutsApi.getProfile();
      setProfile(prof);
      
      // Load current plan
      const currentPlan = await workoutsApi.getCurrentPlan();
      setPlan(currentPlan);
      
      // If plan is unapproved, preload editable data
      if (currentPlan && !currentPlan.is_approved) {
        setEditedPlanDays(JSON.parse(JSON.stringify(currentPlan.days))); // deep copy
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkoutData();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const payload = {
        age: parseInt(age),
        weight: parseFloat(weight),
        height: parseFloat(height),
        gender,
        fitness_goal: fitnessGoal,
        equipment,
        rest_days: restDays,
        current_ability: currentAbility
      };
      await workoutsApi.saveProfile(payload);
      await fetchWorkoutData();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleRegeneratePlan = async () => {
    try {
      setLoading(true);
      const draft = await workoutsApi.generatePlan();
      setPlan(draft);
      setEditedPlanDays(JSON.parse(JSON.stringify(draft.days)));
      setEditMode(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePlanDirect = async () => {
    // Approve without editing changes
    try {
      setLoading(true);
      const payload = {
        days: plan.days.map((day: any) => ({
          weekday: day.weekday,
          is_rest: day.is_rest,
          exercises: day.exercises.map((ex: any) => ({
            name: ex.name,
            target_reps: ex.target_reps,
            target_sets: ex.target_sets,
            target_duration: ex.target_duration
          }))
        }))
      };
      await workoutsApi.approvePlan(payload);
      await fetchWorkoutData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveEditedPlan = async () => {
    try {
      setLoading(true);
      const payload = {
        days: editedPlanDays.map(day => ({
          weekday: day.weekday,
          is_rest: day.is_rest,
          exercises: day.exercises.map((ex: any) => ({
            name: ex.name,
            target_reps: ex.target_reps ? parseInt(ex.target_reps) : null,
            target_sets: ex.target_sets ? parseInt(ex.target_sets) : null,
            target_duration: ex.target_duration ? parseInt(ex.target_duration) : null
          }))
        }))
      };
      await workoutsApi.approvePlan(payload);
      setEditMode(false);
      await fetchWorkoutData();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExerciseCheck = async (exerciseId: string, isCompleted: boolean) => {
    try {
      await workoutsApi.completeExercise(exerciseId, { is_completed: isCompleted });
      // reload plan details to update progress on layout
      const currentPlan = await workoutsApi.getCurrentPlan();
      setPlan(currentPlan);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditExerciseChange = (dayIdx: number, exIdx: number, field: string, value: any) => {
    const updated = [...editedPlanDays];
    updated[dayIdx].exercises[exIdx][field] = value;
    setEditedPlanDays(updated);
  };

  const handleDeleteEditExercise = (dayIdx: number, exIdx: number) => {
    const updated = [...editedPlanDays];
    updated[dayIdx].exercises.splice(exIdx, 1);
    setEditedPlanDays(updated);
  };

  const handleAddEditExercise = (dayIdx: number) => {
    const updated = [...editedPlanDays];
    updated[dayIdx].exercises.push({
      name: 'New Exercise',
      target_reps: 10,
      target_sets: 3,
      target_duration: 0
    });
    setEditedPlanDays(updated);
  };

  if (loading && !plan && !profile) {
    return <div className="p-8 text-center text-slate-400">Loading workout planner...</div>;
  }

  // 1. If Profile is missing, display Workout Profile setup form
  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary flex items-center justify-center mx-auto mb-4">
            <Dumbbell size={32} />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Setup Fitness Profile</h1>
          <p className="text-slate-400 mt-2">Momentum AI generates customized, progressive weekly workouts based on your physical inputs.</p>
        </div>

        <form onSubmit={handleSaveProfile} className="glass-panel p-8 rounded-2xl border border-darkBorder space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Age</label>
              <input
                type="number"
                required
                min="1"
                placeholder="25"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Weight (kg)</label>
              <input
                type="number"
                required
                min="1"
                placeholder="70"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Height (cm)</label>
              <input
                type="number"
                required
                min="1"
                placeholder="175"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary"
              >
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Fitness Goal</label>
              <select
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary"
              >
                <option>Fat Loss</option>
                <option>Muscle Gain</option>
                <option>Body Recomposition</option>
                <option>General Fitness</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Available Equipment</label>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white focus:outline-none focus:border-accentPrimary"
              >
                <option value="None">None (Bodyweight)</option>
                <option value="Home Equipment">Home Equipment (Dumbbells/Resistance bands)</option>
                <option value="Gym">Commercial Gym</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Rest Days</label>
              <input
                type="text"
                required
                placeholder="Wednesday, Saturday"
                value={restDays}
                onChange={(e) => setRestDays(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Current Ability / Baseline</label>
            <textarea
              placeholder="e.g. 15 Half Pushups, 20 Bodyweight squats, 30s plank hold"
              value={currentAbility}
              onChange={(e) => setCurrentAbility(e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 bg-slate-900 border border-darkBorder rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-accentPrimary"
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-4 rounded-xl text-white font-bold text-sm gradient-btn flex items-center justify-center gap-2"
          >
            Create Workout Plan <Sparkles size={16} />
          </button>
        </form>
      </div>
    );
  }

  // 2. Draft plan is generated but unapproved: Show approval interface (NEVER auto approve!)
  if (plan && !plan.is_approved) {
    return (
      <div className="space-y-8 max-w-5xl mx-auto">
        <div className="glass-panel p-6 rounded-2xl border border-accentWarning/30 bg-amber-950/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs bg-amber-500/10 text-accentWarning px-2.5 py-0.5 rounded-full border border-amber-500/20 font-bold uppercase tracking-wider flex items-center gap-1.5 w-fit">
              <Info size={12} /> Awaiting Approval
            </span>
            <h2 className="text-2xl font-bold text-white tracking-tight mt-2">AI-Generated Plan Draft</h2>
            <p className="text-slate-400 mt-1">Review the weekly exercises. You can modify sets, reps, or regenerate before approving.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleRegeneratePlan}
              className="px-4 py-2 bg-slate-800 border border-darkBorder hover:bg-slate-700 text-white rounded-xl text-sm font-bold flex items-center gap-2"
            >
              <RefreshCw size={14} /> Regenerate
            </button>
            {editMode ? (
              <button
                onClick={handleApproveEditedPlan}
                className="px-5 py-2.5 bg-accentPrimary hover:bg-opacity-90 text-white rounded-xl text-sm font-extrabold flex items-center gap-2 shadow-lg shadow-indigo-500/20"
              >
                <Check size={16} /> Save &amp; Approve Plan
              </button>
            ) : (
              <>
                <button
                  onClick={() => setEditMode(true)}
                  className="px-4 py-2 bg-slate-800 border border-darkBorder hover:bg-slate-700 text-white rounded-xl text-sm font-bold flex items-center gap-2"
                >
                  <Edit size={14} /> Edit Plan
                </button>
                <button
                  onClick={handleApprovePlanDirect}
                  className="px-5 py-2.5 bg-accentPrimary hover:bg-opacity-90 text-white rounded-xl text-sm font-extrabold flex items-center gap-2"
                >
                  <Check size={16} /> Approve Plan
                </button>
              </>
            )}
          </div>
        </div>

        {/* Edit or view the weekly draft */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {(editMode ? editedPlanDays : plan.days).map((day: any, dIdx: number) => {
            const hasExercises = day.exercises && day.exercises.length > 0;
            return (
              <div key={day.weekday} className="glass-panel p-5 rounded-2xl border border-darkBorder flex flex-col justify-between h-full">
                <div>
                  <div className="flex justify-between items-center border-b border-darkBorder pb-3 mb-3">
                    <span className="font-extrabold text-lg text-white">{day.weekday}</span>
                    <span className="text-xs text-slate-500 font-semibold uppercase">
                      {hasExercises && !day.is_rest ? 'Workout' : 'Rest'}
                    </span>
                  </div>

                  {/* Exercises list */}
                  {day.is_rest || !hasExercises ? (
                    <div className="py-6 text-center text-sm text-slate-500 italic">Active Recovery</div>
                  ) : (
                    <div className="space-y-4">
                      {day.exercises.map((ex: any, exIdx: number) => (
                        <div key={ex.id || exIdx} className="p-3 bg-slate-900/40 border border-darkBorder rounded-xl space-y-2 relative group">
                          {editMode ? (
                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <input
                                  type="text"
                                  value={ex.name}
                                  onChange={(e) => handleEditExerciseChange(dIdx, exIdx, 'name', e.target.value)}
                                  className="w-full bg-slate-950 border border-darkBorder rounded px-2 py-1 text-xs text-white"
                                />
                                <button
                                  onClick={() => handleDeleteEditExercise(dIdx, exIdx)}
                                  className="text-slate-500 hover:text-rose-400 p-1"
                                >
                                  <Trash size={12} />
                                </button>
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                <div>
                                  <label className="text-[10px] text-slate-500 block">Sets</label>
                                  <input
                                    type="number"
                                    value={ex.target_sets || ''}
                                    onChange={(e) => handleEditExerciseChange(dIdx, exIdx, 'target_sets', e.target.value)}
                                    className="w-full bg-slate-950 border border-darkBorder rounded px-1.5 py-0.5 text-xs text-center text-white"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-slate-500 block">Reps</label>
                                  <input
                                    type="number"
                                    value={ex.target_reps || ''}
                                    onChange={(e) => handleEditExerciseChange(dIdx, exIdx, 'target_reps', e.target.value)}
                                    className="w-full bg-slate-950 border border-darkBorder rounded px-1.5 py-0.5 text-xs text-center text-white"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-slate-500 block">Hold (s)</label>
                                  <input
                                    type="number"
                                    value={ex.target_duration || ''}
                                    onChange={(e) => handleEditExerciseChange(dIdx, exIdx, 'target_duration', e.target.value)}
                                    className="w-full bg-slate-950 border border-darkBorder rounded px-1.5 py-0.5 text-xs text-center text-white"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <p className="font-bold text-sm text-slate-200">{ex.name}</p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {ex.target_sets} sets &times; {ex.target_reps ? `${ex.target_reps} reps` : `${ex.target_duration}s hold`}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {editMode && !day.is_rest && (
                  <button
                    onClick={() => handleAddEditExercise(dIdx)}
                    className="w-full mt-4 py-2 border border-dashed border-darkBorder hover:border-accentPrimary hover:text-white rounded-xl text-xs text-slate-400 font-bold flex items-center justify-center gap-1 transition-all"
                  >
                    <Plus size={12} /> Add Exercise
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. Approved Workout Plan is active: display exercise completion lists for each day
  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const todayName = daysOfWeek[new Date().getDay()];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Weekly Training</h1>
          <p className="text-slate-400 mt-1">Complete your scheduled movements. Overload thresholds update weekly.</p>
        </div>
        <button
          onClick={handleRegeneratePlan}
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 border border-darkBorder"
        >
          <RefreshCw size={14} /> Regenerate Plan
        </button>
      </div>

      {/* Progressive Overload Info Box */}
      <div className="glass-panel p-5 rounded-2xl border border-darkBorder bg-slate-900 bg-opacity-40 flex items-start gap-4">
        <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-accentPrimary flex-shrink-0">
          <Calendar size={18} />
        </div>
        <div>
          <h4 className="font-bold text-white text-sm">Progressive Overload Tracking</h4>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            The AI automatically analyzes your completion rate at the end of the week. If you complete <strong>85% or more</strong> of your weekly target exercises, the difficulty (reps or durations) will gradually tick upward next week. Otherwise, it will maintain. No penalties.
          </p>
        </div>
      </div>

      {/* Main Days Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        {plan?.days?.map((day: any) => {
          const isToday = day.weekday === todayName;
          const hasExercises = day.exercises && day.exercises.length > 0;
          const completedCount = day.exercises.filter((e: any) => e.is_completed).length;
          const totalCount = day.exercises.length;

          return (
            <div 
              key={day.weekday}
              className={`
                lg:col-span-1 glass-panel p-5 rounded-2xl border flex flex-col justify-between h-full transition-all
                ${isToday ? 'border-accentPrimary bg-slate-900 bg-opacity-40 shadow-lg shadow-indigo-500/10 ring-1 ring-accentPrimary' : 'border-darkBorder'}
              `}
            >
              <div>
                <div className="flex justify-between items-center border-b border-darkBorder pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-base">{day.weekday}</span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-accentPrimary animate-ping"></span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase">
                    {hasExercises ? 'Workout' : 'Rest'}
                  </span>
                </div>

                {day.is_rest || !hasExercises ? (
                  <div className="py-12 text-center text-xs text-slate-500 italic flex flex-col items-center justify-center gap-2">
                    <span>Active Recovery</span>
                    <span className="text-[10px] text-accentSuccess font-semibold">"Rest is progress"</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {day.exercises.map((ex: any) => (
                      <div 
                        key={ex.id} 
                        className={`p-3 border rounded-xl transition-all ${ex.is_completed ? 'bg-emerald-950/10 border-emerald-500/20' : 'bg-slate-900 bg-opacity-40 border-darkBorder'}`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <p className={`font-bold text-xs ${ex.is_completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                            {ex.name}
                          </p>
                          {isToday && (
                            <button
                              onClick={() => handleExerciseCheck(ex.id, !ex.is_completed)}
                              className="text-slate-500 hover:text-accentPrimary transition-colors flex-shrink-0"
                            >
                              {ex.is_completed ? (
                                <CheckCircle2 size={16} className="text-accentSuccess" />
                              ) : (
                                <Circle size={16} className="text-slate-500" />
                              )}
                            </button>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1">
                          {ex.target_sets} sets &times; {ex.target_reps ? `${ex.target_reps} reps` : `${ex.target_duration}s hold`}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {hasExercises && (
                <div className="mt-6 border-t border-darkBorder pt-3 flex justify-between items-center text-xs">
                  <span className="text-slate-500">Progress</span>
                  <span className={`font-bold ${day.is_completed ? 'text-accentSuccess' : 'text-slate-300'}`}>
                    {completedCount}/{totalCount} Done
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
