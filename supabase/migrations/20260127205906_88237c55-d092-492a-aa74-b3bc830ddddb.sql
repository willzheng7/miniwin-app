-- Add total_time_seconds column to tasks table
ALTER TABLE public.tasks 
ADD COLUMN total_time_seconds INTEGER DEFAULT 0;

-- Create task_timer_sessions table for tracking timer state
CREATE TABLE public.task_timer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paused_at TIMESTAMPTZ,
  total_seconds INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on task_timer_sessions
ALTER TABLE public.task_timer_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for task_timer_sessions
CREATE POLICY "Users can view their own timer sessions"
ON public.task_timer_sessions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own timer sessions"
ON public.task_timer_sessions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own timer sessions"
ON public.task_timer_sessions
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own timer sessions"
ON public.task_timer_sessions
FOR DELETE
USING (auth.uid() = user_id);