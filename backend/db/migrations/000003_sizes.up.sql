ALTER TABLE demo_payments ADD COLUMN size text NOT NULL DEFAULT '' CHECK(length(size)<=24);
