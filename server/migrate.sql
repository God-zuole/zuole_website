-- Migration: Add fill_color and status to hot_topics, fill_color to hot_topic_items
-- Run each line separately. If a column already exists, it will show an error — that's fine, skip it.

ALTER TABLE hot_topics ADD COLUMN fill_color VARCHAR(20) DEFAULT '#58a6ff';
ALTER TABLE hot_topics ADD COLUMN status VARCHAR(20) DEFAULT 'approved';
ALTER TABLE hot_topic_items ADD COLUMN fill_color VARCHAR(20) DEFAULT NULL;
