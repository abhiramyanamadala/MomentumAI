import json
import math
import re
from openai import OpenAI
from app.config import settings


def get_llm_api_key() -> str:
    for value in (settings.LLM_API_KEY, settings.OPENAI_API_KEY):
        if value and value.strip():
            return value.strip()
    return ""


def get_llm_base_url() -> str | None:
    for value in (settings.LLM_BASE_URL, settings.OPENAI_BASE_URL):
        if value and value.strip():
            return value.strip()
    return None


def get_llm_model() -> str:
    if settings.LLM_MODEL and settings.LLM_MODEL.strip():
        return settings.LLM_MODEL.strip()
    return "gpt-3.5-turbo"


def get_llm_client():
    api_key = get_llm_api_key()
    if not api_key:
        return None

    try:
        client_kwargs = {"api_key": api_key}
        base_url = get_llm_base_url()
        if base_url:
            client_kwargs["base_url"] = base_url
        return OpenAI(**client_kwargs)
    except Exception as exc:
        print(f"LLM client initialization failed: {exc}")
        return None


def call_llm(prompt: str, system_prompt: str, temperature: float = 0.0, response_format=None):
    client = get_llm_client()
    if not client:
        return None

    try:
        payload = {
            "model": get_llm_model(),
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt},
            ],
            "temperature": temperature,
        }
        if response_format is not None:
            payload["response_format"] = response_format

        return client.chat.completions.create(**payload)
    except Exception as exc:
        print(f"LLM request failed: {exc}")
        return None


client = get_llm_client()

def parse_food_log(log_text: str) -> tuple[float | None, float | None, str]:
    """
    Parses a natural language food log (e.g., '2 eggs, 500g fish, 300g rice')
    and returns protein, calories, and the estimate source.
    """
    if client:
        try:
            prompt = f"""
            You are a nutrition assistant. Parse the following natural language food log and estimate the total protein (in grams) and total calories (in kcal).
            Food Log: "{log_text}"
            
            Return ONLY a valid JSON object in this exact format:
            {{
                "estimated_protein": 45.0,
                "estimated_calories": 650.0
            }}
            """
            response = call_llm(
                prompt=prompt,
                system_prompt="You are a helpful nutrition assistant that outputs JSON only.",
                response_format={"type": "json_object"},
                temperature=0.0,
            )
            if response:
                data = json.loads(response.choices[0].message.content)
                protein = float(data["estimated_protein"])
                calories = float(data["estimated_calories"])
                if all(math.isfinite(value) and value >= 0 for value in (protein, calories)):
                    return protein, calories, "ai"
        except Exception as e:
            # Fall back to mock if API error
            print(f"LLM nutrition parsing failed: {e}")
            
    # Mock fallback parser logic
    # Parse numbers and keywords
    protein = 0.0
    calories = 0.0
    
    # Simple regex to look for quantifiers and food words
    # Check for "eggs"
    egg_match = re.search(r'(\d+)\s*egg', log_text, re.IGNORECASE)
    if egg_match:
        count = int(egg_match.group(1))
        protein += count * 6.0
        calories += count * 70.0
    elif "egg" in log_text.lower():
        protein += 6.0
        calories += 70.0

    # Look for weights in grams for common proteins
    # e.g., "500g fish" or "300g rice"
    def get_grams(food_keyword: str) -> float:
        match = re.search(r'(\d+)\s*g\s+' + food_keyword, log_text, re.IGNORECASE)
        if not match:
            match = re.search(food_keyword + r'\s+(\d+)\s*g', log_text, re.IGNORECASE)
        if match:
            return float(match.group(1))
        # If just number before word without 'g'
        match2 = re.search(r'(\d+)\s+' + food_keyword, log_text, re.IGNORECASE)
        if match2:
            return float(match2.group(1))
        return 0.0

    # Fish: ~20g protein, ~100 kcal per 100g
    fish_g = get_grams("fish") or get_grams("salmon") or get_grams("tuna")
    if fish_g > 0:
        protein += (fish_g / 100.0) * 20.0
        calories += (fish_g / 100.0) * 120.0
    elif "fish" in log_text.lower() or "salmon" in log_text.lower() or "tuna" in log_text.lower():
        protein += 30.0
        calories += 180.0

    # Chicken: ~25g protein, ~130 kcal per 100g
    chicken_g = get_grams("chicken") or get_grams("breast") or get_grams("poultry")
    if chicken_g > 0:
        protein += (chicken_g / 100.0) * 25.0
        calories += (chicken_g / 100.0) * 150.0
    elif "chicken" in log_text.lower() or "breast" in log_text.lower():
        protein += 37.0
        calories += 220.0

    # Beef: ~26g protein, ~250 kcal per 100g
    beef_g = get_grams("beef") or get_grams("steak") or get_grams("meat")
    if beef_g > 0:
        protein += (beef_g / 100.0) * 26.0
        calories += (beef_g / 100.0) * 250.0
    elif "beef" in log_text.lower() or "steak" in log_text.lower():
        protein += 39.0
        calories += 375.0

    # Rice: ~3g protein, ~130 kcal per 100g
    rice_g = get_grams("rice")
    if rice_g > 0:
        protein += (rice_g / 100.0) * 2.7
        calories += (rice_g / 100.0) * 130.0
    elif "rice" in log_text.lower():
        protein += 5.0
        calories += 250.0

    # Milk: ~8g protein, ~150 kcal per glass (250ml)
    milk_match = re.search(r'(\d+)\s*(ml|cup|glass|glasses)\s+milk', log_text, re.IGNORECASE)
    if milk_match:
        qty = float(milk_match.group(1))
        protein += qty * 8.0
        calories += qty * 120.0
    elif "milk" in log_text.lower():
        protein += 8.0
        calories += 120.0

    # Shake/Powder: ~25g protein, ~120 kcal per scoop
    shake_match = re.search(r'(\d+)\s*(scoop|scoops|shake|shakes)\s+protein', log_text, re.IGNORECASE)
    if shake_match:
        qty = float(shake_match.group(1))
        protein += qty * 25.0
        calories += qty * 140.0
    elif "protein powder" in log_text.lower() or "protein shake" in log_text.lower():
        protein += 25.0
        calories += 140.0

    # Default fallback if nothing was matched
    if protein == 0.0:
        return None, None, "unavailable"

    return round(protein, 1), round(calories, 1), "offline"

def calculate_protein_target(weight: float, fitness_goal: str, activity_level: str) -> tuple[float, float]:
    """
    Calculates the recommended daily protein (g) and calories (kcal) based on user profile.
    """
    if client:
        try:
            prompt = f"""
            Calculate the recommended daily protein intake (in grams) and total daily calorie target (in kcal) for a user with the following details:
            - Weight: {weight} kg
            - Fitness Goal: {fitness_goal}
            - Activity Level: {activity_level}
            
            Return ONLY a valid JSON object in this exact format:
            {{
                "target_protein_g": 160.0,
                "target_calories": 2200.0
            }}
            """
            response = call_llm(
                prompt=prompt,
                system_prompt="You are an AI nutritionist that outputs JSON only.",
                response_format={"type": "json_object"},
                temperature=0.0,
            )
            if response:
                data = json.loads(response.choices[0].message.content)
                return float(data.get("target_protein_g", 150.0)), float(data.get("target_calories", 2000.0))
        except Exception:
            pass

    # Mock fallback logic
    # Base multipliers based on goal
    goal_l = fitness_goal.lower()
    if "loss" in goal_l:
        multiplier = 2.0
        cal_adj = -500
    elif "gain" in goal_l:
        multiplier = 2.2
        cal_adj = 300
    elif "recomp" in goal_l:
        multiplier = 2.1
        cal_adj = 0
    else: # General Fitness
        multiplier = 1.7
        cal_adj = -100

    # Activity adjustments
    act_l = activity_level.lower()
    if "sedentary" in act_l:
        multiplier += 0.0
        cal_act = -200
    elif "light" in act_l:
        multiplier += 0.1
        cal_act = 0
    elif "moderate" in act_l:
        multiplier += 0.2
        cal_act = 250
    else: # Very active
        multiplier += 0.3
        cal_act = 500

    protein = weight * multiplier
    # Harris-Benedict formula mock: base BMR ~ 10 * weight + 900
    bmr = (10 * weight) + 900
    # Add activity multipliers and goal differentials
    calories = bmr + cal_act + cal_adj

    return round(protein, 1), round(calories, 1)

def generate_workout_plan(profile: dict, previous_completion_rate: float = 1.0) -> list[dict]:
    """
    Generates a 7-day workout plan based on the user's fitness profile.
    Each entry is a day:
    {
      "weekday": "Monday",
      "is_rest": false,
      "exercises": [
         {"name": "Pushups", "target_reps": 15, "target_sets": 3, "target_duration": 0}
      ]
    }
    """
    if client:
        try:
            prompt = f"""
            You are a certified fitness trainer. Generate a weekly (7-day, Mon-Sun) workout plan for this user profile:
            - Age: {profile.get('age')}
            - Weight: {profile.get('weight')} kg
            - Height: {profile.get('height')} cm
            - Gender: {profile.get('gender')}
            - Fitness Goal: {profile.get('fitness_goal')}
            - Equipment: {profile.get('equipment')}
            - Rest Days: {profile.get('rest_days')} (Provide active recovery / rest on these weekdays)
            - Current Ability: {profile.get('current_ability')}
            - Adherence context (previous week completion rate): {previous_completion_rate:.1%}
            
            Provide the response as a valid JSON list of 7 days, in this exact format:
            [
              {{
                "weekday": "Monday",
                "is_rest": false,
                "exercises": [
                  {{"name": "Pushups", "target_reps": 15, "target_sets": 3, "target_duration": 0}},
                  {{"name": "Squats", "target_reps": 20, "target_sets": 3, "target_duration": 0}},
                  {{"name": "Plank", "target_reps": 1, "target_sets": 3, "target_duration": 30}}
                ]
              }},
              ...
            ]
            
            Use 'target_duration' (in seconds) for static hold exercises (e.g. Plank) and target_reps = 1, otherwise set target_duration = 0.
            """
            response = call_llm(
                prompt=prompt,
                system_prompt="You are a professional workout generator that outputs JSON only.",
                response_format={"type": "json_object"},
                temperature=0.2,
            )
            # Sometimes OpenAI wraps inside a key, so unpack it safely
            res_content = response.choices[0].message.content
            data = json.loads(res_content)
            if isinstance(data, dict):
                # If wrapped, e.g. {"days": [...] or "plan": [...]}
                for val in data.values():
                    if isinstance(val, list) and len(val) == 7:
                        return val
                if "workout_plan" in data:
                    return data["workout_plan"]
            if isinstance(data, list) and len(data) == 7:
                return data
        except Exception:
            pass

    # Mock fallback logic
    weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    rest_days_str = profile.get("rest_days", "")
    rest_days = [d.strip().lower() for d in rest_days_str.split(",") if d.strip()]
    
    # Base exercises based on equipment
    equipment = profile.get("equipment", "None").lower()
    goal = profile.get("fitness_goal", "General Fitness").lower()
    
    # Overload factor: if high completion, bump reps up slightly
    overload_factor = 1.0
    if previous_completion_rate >= 0.85:
        overload_factor = 1.15
        
    def scale_reps(base_reps: int) -> int:
        return max(5, int(base_reps * overload_factor))

    # Compile exercise bank
    if "gym" in equipment:
        exercise_bank = {
            "strength": [
                {"name": "Bench Press", "target_reps": scale_reps(10), "target_sets": 3, "target_duration": 0},
                {"name": "Squat (Barbell)", "target_reps": scale_reps(10), "target_sets": 3, "target_duration": 0},
                {"name": "Deadlift", "target_reps": scale_reps(5), "target_sets": 3, "target_duration": 0},
                {"name": "Lat Pulldown", "target_reps": scale_reps(12), "target_sets": 3, "target_duration": 0}
            ],
            "cardio": [
                {"name": "Treadmill Run", "target_reps": 1, "target_sets": 1, "target_duration": int(600 * overload_factor)},
                {"name": "Plank Hold", "target_reps": 1, "target_sets": 3, "target_duration": int(45 * overload_factor)}
            ]
        }
    elif "home" in equipment:
        exercise_bank = {
            "strength": [
                {"name": "Dumbbell Goblet Squats", "target_reps": scale_reps(15), "target_sets": 3, "target_duration": 0},
                {"name": "Pushups", "target_reps": scale_reps(12), "target_sets": 3, "target_duration": 0},
                {"name": "Dumbbell Rows", "target_reps": scale_reps(12), "target_sets": 3, "target_duration": 0},
                {"name": "Lunges", "target_reps": scale_reps(10), "target_sets": 3, "target_duration": 0}
            ],
            "cardio": [
                {"name": "Jumping Jacks", "target_reps": scale_reps(30), "target_sets": 3, "target_duration": 0},
                {"name": "Plank Hold", "target_reps": 1, "target_sets": 3, "target_duration": int(30 * overload_factor)}
            ]
        }
    else: # None
        # Bodyweight
        # Try to parse current ability, e.g. "15 Half Pushups"
        pushup_name = "Pushups"
        pushup_reps = 10
        ability = profile.get("current_ability", "")
        m = re.search(r'(\d+)\s+([\w\s]+)', ability)
        if m:
            pushup_reps = int(m.group(1))
            pushup_name = m.group(2).strip()

        exercise_bank = {
            "strength": [
                {"name": pushup_name, "target_reps": scale_reps(pushup_reps), "target_sets": 3, "target_duration": 0},
                {"name": "Bodyweight Squats", "target_reps": scale_reps(15), "target_sets": 3, "target_duration": 0},
                {"name": "Glute Bridges", "target_reps": scale_reps(15), "target_sets": 3, "target_duration": 0},
                {"name": "Burpees", "target_reps": scale_reps(8), "target_sets": 3, "target_duration": 0}
            ],
            "cardio": [
                {"name": "Mountain Climbers", "target_reps": scale_reps(20), "target_sets": 3, "target_duration": 0},
                {"name": "Plank Hold", "target_reps": 1, "target_sets": 3, "target_duration": int(30 * overload_factor)}
            ]
        }

    plan = []
    # alternate strength / cardio on weekdays
    for idx, day in enumerate(weekdays):
        if day.lower() in rest_days:
            plan.append({
                "weekday": day,
                "is_rest": True,
                "exercises": []
            })
        else:
            # Pick exercises based on day index
            if idx % 2 == 0:
                # strength focus
                exercises = [exercise_bank["strength"][0], exercise_bank["strength"][1], exercise_bank["cardio"][1]]
            else:
                # cardio/core focus
                exercises = [exercise_bank["strength"][2], exercise_bank["cardio"][0], exercise_bank["cardio"][1]]
            
            # deep copy
            copied_exercises = []
            for e in exercises:
                copied_exercises.append({
                    "name": e["name"],
                    "target_reps": e["target_reps"],
                    "target_sets": e["target_sets"],
                    "target_duration": e["target_duration"]
                })
            
            plan.append({
                "weekday": day,
                "is_rest": False,
                "exercises": copied_exercises
            })

    return plan
