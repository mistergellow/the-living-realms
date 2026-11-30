CREATE TABLE "city_storages" (
	"character_id" uuid NOT NULL,
	"capital" text NOT NULL,
	"slots" smallint NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "city_storages_character_id_capital_pk" PRIMARY KEY("character_id","capital")
);
--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "storage_city" text;--> statement-breakpoint
ALTER TABLE "city_storages" ADD CONSTRAINT "city_storages_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Request #149: what was in the single shared storage moves to the capital of the hero's nation.
UPDATE "items" SET "storage_city" = CASE (SELECT "nation" FROM "characters" WHERE "characters"."id" = "items"."character_id")
  WHEN 'east' THEN 'East Capital' WHEN 'north' THEN 'North Capital' ELSE 'West Capital' END
WHERE "in_storage" = true;
