-- 0002 · the TabShark plan kept on the account. Already run on the live database.
ALTER TABLE accounts ADD COLUMN plan TEXT DEFAULT 'free';
ALTER TABLE accounts ADD COLUMN plan_checked_at INTEGER DEFAULT 0;
ALTER TABLE accounts ADD COLUMN plan_error TEXT;
