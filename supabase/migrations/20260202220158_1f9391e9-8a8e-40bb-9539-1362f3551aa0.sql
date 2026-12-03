-- Add completed_at column to tasks table
ALTER TABLE tasks ADD COLUMN completed_at TIMESTAMPTZ;

-- Add completed_at column to subtasks table
ALTER TABLE subtasks ADD COLUMN completed_at TIMESTAMPTZ;