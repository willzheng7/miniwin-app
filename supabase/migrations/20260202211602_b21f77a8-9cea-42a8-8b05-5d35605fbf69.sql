-- Add subtask_id column to task_timer_sessions table
ALTER TABLE task_timer_sessions 
ADD COLUMN subtask_id uuid REFERENCES subtasks(id) ON DELETE CASCADE;

-- Create partial index for subtask timer queries
CREATE INDEX idx_task_timer_sessions_subtask_id 
ON task_timer_sessions(subtask_id) WHERE subtask_id IS NOT NULL;