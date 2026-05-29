-- Migration: Add fill_color and status to hot_topics, fill_color to hot_topic_items
ALTER TABLE hot_topics ADD COLUMN IF NOT EXISTS fill_color VARCHAR(20) DEFAULT '#58a6ff';
ALTER TABLE hot_topics ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'approved';
ALTER TABLE hot_topic_items ADD COLUMN IF NOT EXISTS fill_color VARCHAR(20) DEFAULT NULL;
