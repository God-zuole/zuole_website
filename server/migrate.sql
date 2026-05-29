-- Migration: Add fill_color and status to hot_topics, fill_color to hot_topic_items
-- Run each line separately. If a column already exists, it will show an error — that's fine, skip it.

ALTER TABLE hot_topics ADD COLUMN fill_color VARCHAR(20) DEFAULT '#58a6ff';
ALTER TABLE hot_topics ADD COLUMN status VARCHAR(20) DEFAULT 'approved';
ALTER TABLE hot_topic_items ADD COLUMN fill_color VARCHAR(20) DEFAULT NULL;

-- Migration: Update theme default from 'custom' to 'beaker'
-- Run this if you have existing data with theme='custom'
UPDATE hot_topics SET theme = 'beaker' WHERE theme = 'custom';
ALTER TABLE hot_topics ALTER COLUMN theme SET DEFAULT 'beaker';
