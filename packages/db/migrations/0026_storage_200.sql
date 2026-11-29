ALTER TABLE "characters" ALTER COLUMN "storage_slots" SET DEFAULT 200;--> statement-breakpoint
UPDATE "characters" SET "storage_slots" = 200 WHERE "storage_slots" < 200;
