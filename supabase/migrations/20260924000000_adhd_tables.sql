-- ====================================================================
-- ADHD Multi-Condition Cognitive Architecture Migration
-- Tables: adhd_game_sessions, adhd_game_trials, adhd_factor_scores,
--         adhd_screenings, adhd_ai_decisions, adhd_specialist_recommendations
-- All tables protected by Row Level Security (RLS)
-- ====================================================================

-- 1. ADHD Game Sessions
CREATE TABLE IF NOT EXISTS public.adhd_game_sessions (
    id text PRIMARY KEY,
    patient_id uuid NOT NULL REFERENCES public.profiles(email) ON DELETE CASCADE,
    game_id text NOT NULL,
    condition text DEFAULT 'adhd' NOT NULL,
    status text NOT NULL CHECK (status IN ('created', 'started', 'in_progress', 'completed', 'abandoned')),
    difficulty_level integer DEFAULT 1 NOT NULL CHECK (difficulty_level BETWEEN 1 AND 5),
    score integer DEFAULT 0 NOT NULL CHECK (score BETWEEN 0 AND 100),
    accuracy integer DEFAULT 0 NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
    total_trials integer DEFAULT 0 NOT NULL,
    correct_answers integer DEFAULT 0 NOT NULL,
    incorrect_answers integer DEFAULT 0 NOT NULL,
    skipped_answers integer DEFAULT 0 NOT NULL,
    reaction_time_avg integer DEFAULT 0 NOT NULL,
    reaction_time_min integer DEFAULT 0 NOT NULL,
    reaction_time_max integer DEFAULT 0 NOT NULL,
    reaction_time_std_dev integer DEFAULT 0 NOT NULL,
    time_taken_seconds integer DEFAULT 0 NOT NULL,
    performance_score integer DEFAULT 0 NOT NULL CHECK (performance_score BETWEEN 0 AND 100),
    factor_scores jsonb DEFAULT '{}'::jsonb NOT NULL,
    factor_specific_metrics jsonb DEFAULT '{}'::jsonb NOT NULL,
    started_at timestamptz DEFAULT now() NOT NULL,
    completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_adhd_sessions_patient ON public.adhd_game_sessions (patient_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_adhd_sessions_game ON public.adhd_game_sessions (game_id, difficulty_level);
CREATE INDEX IF NOT EXISTS idx_adhd_sessions_status ON public.adhd_game_sessions (status);

-- 2. ADHD Game Trials (Individual trial telemetry for granular ML analysis)
CREATE TABLE IF NOT EXISTS public.adhd_game_trials (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id text NOT NULL REFERENCES public.adhd_game_sessions(id) ON DELETE CASCADE,
    trial_number integer NOT NULL,
    stimulus text NOT NULL,
    expected_response text NOT NULL,
    actual_response text NOT NULL,
    is_correct boolean NOT NULL,
    reaction_time_ms integer NOT NULL CHECK (reaction_time_ms >= 0),
    was_target boolean NOT NULL,
    was_distractor boolean NOT NULL,
    difficulty_level integer NOT NULL,
    is_switch_trial boolean DEFAULT false NOT NULL,
    timestamp timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_adhd_trials_session ON public.adhd_game_trials (session_id, trial_number);

-- 3. ADHD Factor Scores (Aggregated 9-Factor Profile)
CREATE TABLE IF NOT EXISTS public.adhd_factor_scores (
    patient_id uuid PRIMARY KEY REFERENCES public.profiles(email) ON DELETE CASCADE,
    sustained_attention integer DEFAULT 70 NOT NULL CHECK (sustained_attention BETWEEN 0 AND 100),
    selective_attention integer DEFAULT 70 NOT NULL CHECK (selective_attention BETWEEN 0 AND 100),
    inhibitory_control integer DEFAULT 70 NOT NULL CHECK (inhibitory_control BETWEEN 0 AND 100),
    working_memory integer DEFAULT 70 NOT NULL CHECK (working_memory BETWEEN 0 AND 100),
    cognitive_flexibility integer DEFAULT 70 NOT NULL CHECK (cognitive_flexibility BETWEEN 0 AND 100),
    executive_function integer DEFAULT 70 NOT NULL CHECK (executive_function BETWEEN 0 AND 100),
    processing_speed integer DEFAULT 70 NOT NULL CHECK (processing_speed BETWEEN 0 AND 100),
    response_accuracy integer DEFAULT 70 NOT NULL CHECK (response_accuracy BETWEEN 0 AND 100),
    time_management integer DEFAULT 70 NOT NULL CHECK (time_management BETWEEN 0 AND 100),
    updated_at timestamptz DEFAULT now() NOT NULL
);

-- 4. ADHD AI Decisions (Explainable AI decision log)
CREATE TABLE IF NOT EXISTS public.adhd_ai_decisions (
    id text PRIMARY KEY,
    patient_id uuid NOT NULL REFERENCES public.profiles(email) ON DELETE CASCADE,
    decision_type text NOT NULL CHECK (decision_type IN ('adaptive_difficulty', 'game_recommendation')),
    input_metrics jsonb NOT NULL,
    decision jsonb NOT NULL,
    reason text NOT NULL,
    confidence numeric(4, 3) NOT NULL,
    model_name text NOT NULL,
    model_version text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_adhd_ai_patient ON public.adhd_ai_decisions (patient_id, created_at DESC);

-- 5. ADHD Specialist Clinical Guidance
CREATE TABLE IF NOT EXISTS public.adhd_specialist_recommendations (
    id text PRIMARY KEY,
    patient_id uuid NOT NULL REFERENCES public.profiles(email) ON DELETE CASCADE,
    specialist_id uuid NOT NULL REFERENCES public.profiles(email) ON DELETE CASCADE,
    recommendation_note text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_adhd_rec_patient ON public.adhd_specialist_recommendations (patient_id, created_at DESC);

-- 6. ADHD Screenings
CREATE TABLE IF NOT EXISTS public.adhd_screenings (
    id text PRIMARY KEY,
    patient_id uuid NOT NULL REFERENCES public.profiles(email) ON DELETE CASCADE,
    responses jsonb NOT NULL,
    score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
    headline text NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_adhd_screenings_patient ON public.adhd_screenings (patient_id, created_at DESC);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

ALTER TABLE public.adhd_game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adhd_game_trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adhd_factor_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adhd_ai_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adhd_specialist_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adhd_screenings ENABLE ROW LEVEL SECURITY;

-- Helper checking if authenticated caller has care access to patient
-- (reuses neurovia_private.can_care and direct doctor_patient_links)
CREATE OR REPLACE FUNCTION public.adhd_can_access_patient(target_patient uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT (
        -- 1. Patient accessing their own record
        target_patient = (SELECT auth.uid())
        -- 2. Linked active caregiver
        OR EXISTS (
            SELECT 1 FROM public.caregiver_patient_links
            WHERE caregiver_id = (SELECT auth.uid()) AND patient_id = target_patient AND status = 'active'
        )
        -- 3. Linked active specialist / doctor
        OR EXISTS (
            SELECT 1 FROM public.doctor_patient_links
            WHERE doctor_email = (SELECT auth.uid()) AND patient_email = target_patient AND status = 'active'
        )
    );
$$;

-- Policies for adhd_game_sessions
CREATE POLICY adhd_sessions_select ON public.adhd_game_sessions
    FOR SELECT TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

CREATE POLICY adhd_sessions_insert ON public.adhd_game_sessions
    FOR INSERT TO authenticated
    WITH CHECK (patient_id = (SELECT auth.uid()) OR public.adhd_can_access_patient(patient_id));

CREATE POLICY adhd_sessions_update ON public.adhd_game_sessions
    FOR UPDATE TO authenticated
    USING (public.adhd_can_access_patient(patient_id))
    WITH CHECK (public.adhd_can_access_patient(patient_id));

-- Policies for adhd_game_trials
CREATE POLICY adhd_trials_select ON public.adhd_game_trials
    FOR SELECT TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.adhd_game_sessions s
        WHERE s.id = session_id AND public.adhd_can_access_patient(s.patient_id)
    ));

CREATE POLICY adhd_trials_insert ON public.adhd_game_trials
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.adhd_game_sessions s
        WHERE s.id = session_id AND public.adhd_can_access_patient(s.patient_id)
    ));

-- Policies for adhd_factor_scores
CREATE POLICY adhd_factors_select ON public.adhd_factor_scores
    FOR SELECT TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

CREATE POLICY adhd_factors_all ON public.adhd_factor_scores
    FOR ALL TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

-- Policies for adhd_ai_decisions
CREATE POLICY adhd_ai_select ON public.adhd_ai_decisions
    FOR SELECT TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

-- Policies for adhd_specialist_recommendations
CREATE POLICY adhd_rec_select ON public.adhd_specialist_recommendations
    FOR SELECT TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

CREATE POLICY adhd_rec_insert ON public.adhd_specialist_recommendations
    FOR INSERT TO authenticated
    WITH CHECK (specialist_id = (SELECT auth.uid()) AND public.adhd_can_access_patient(patient_id));

-- Policies for adhd_screenings
CREATE POLICY adhd_scr_select ON public.adhd_screenings
    FOR SELECT TO authenticated
    USING (public.adhd_can_access_patient(patient_id));

CREATE POLICY adhd_scr_insert ON public.adhd_screenings
    FOR INSERT TO authenticated
    WITH CHECK (patient_id = (SELECT auth.uid()) OR public.adhd_can_access_patient(patient_id));
