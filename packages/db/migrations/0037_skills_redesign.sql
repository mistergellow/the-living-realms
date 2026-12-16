-- Request #184 (skills redesign): 17 skills were retired and replaced
-- (SKILL_REPLACEMENT in packages/game-core/src/content/skill-catalogue.ts).
-- Learned skills merge into their replacement: one row per character, at the
-- highest level, keeping the kept row's loadout slot (or a freed one). Books
-- of retired skills become books of their replacement. Safe to run twice.
CREATE TEMP TABLE IF NOT EXISTS "skill_map_184" ("old_id" text PRIMARY KEY, "new_id" text NOT NULL);
--> statement-breakpoint
TRUNCATE "skill_map_184";
--> statement-breakpoint
INSERT INTO "skill_map_184" ("old_id", "new_id") VALUES
	('first_aid', 'mend_wounds'),
	('heal', 'mend_wounds'),
	('iron_skin', 'thornhide'),
	('oathkeeper', 'guardian'),
	('holy_light', 'radiant_strike'),
	('judgement', 'radiant_strike'),
	('hemorrhage', 'rupture'),
	('shatterpoint', 'shatter'),
	('lightning_bolt', 'chain_lightning'),
	('shadow_bolt', 'shadow_strike'),
	('ignite', 'combust'),
	('wildfire', 'combust'),
	('venom_strike', 'plague_cloud'),
	('throw_rock', 'quick_jab'),
	('berserk', 'blood_price'),
	('rushing_charge', 'stagger_blow'),
	('ground_slam', 'whirlwind');
--> statement-breakpoint
CREATE TEMP TABLE IF NOT EXISTS "skill_merge_184" (
	"character_id" uuid NOT NULL,
	"skill_id" text NOT NULL,
	"new_id" text NOT NULL,
	"keep" boolean NOT NULL,
	"top_level" smallint NOT NULL,
	"any_slot" smallint
);
--> statement-breakpoint
TRUNCATE "skill_merge_184";
--> statement-breakpoint
INSERT INTO "skill_merge_184"
SELECT "character_id", "skill_id", "new_id",
	row_number() OVER w = 1,
	max("level") OVER (PARTITION BY "character_id", "new_id"),
	min("loadout_slot") OVER (PARTITION BY "character_id", "new_id")
FROM (
	SELECT cs.*, coalesce(m."new_id", cs."skill_id") AS "new_id"
	FROM "character_skills" cs
	LEFT JOIN "skill_map_184" m ON m."old_id" = cs."skill_id"
	WHERE m."old_id" IS NOT NULL OR cs."skill_id" IN (SELECT "new_id" FROM "skill_map_184")
) g
WINDOW w AS (
	PARTITION BY "character_id", "new_id"
	ORDER BY "level" DESC, ("loadout_slot" IS NULL), ("skill_id" = "new_id") DESC, "learned_at"
);
--> statement-breakpoint
DELETE FROM "character_skills" cs USING "skill_merge_184" x
WHERE x."character_id" = cs."character_id" AND x."skill_id" = cs."skill_id" AND NOT x."keep";
--> statement-breakpoint
UPDATE "character_skills" cs
SET "skill_id" = x."new_id",
	"level" = x."top_level",
	"loadout_slot" = coalesce(cs."loadout_slot", x."any_slot")
FROM "skill_merge_184" x
WHERE x."character_id" = cs."character_id" AND x."skill_id" = cs."skill_id" AND x."keep";
--> statement-breakpoint
UPDATE "items" SET "item_def_id" = 'book_' || m."new_id"
FROM "skill_map_184" m WHERE "items"."item_def_id" = 'book_' || m."old_id";
--> statement-breakpoint
UPDATE "guild_items" SET "item_def_id" = 'book_' || m."new_id"
FROM "skill_map_184" m WHERE "guild_items"."item_def_id" = 'book_' || m."old_id";
--> statement-breakpoint
UPDATE "market_listings" SET "item_def_id" = 'book_' || m."new_id"
FROM "skill_map_184" m WHERE "market_listings"."item_def_id" = 'book_' || m."old_id";
--> statement-breakpoint
UPDATE "craft_requests" SET "item_def_id" = 'book_' || m."new_id"
FROM "skill_map_184" m WHERE "craft_requests"."item_def_id" = 'book_' || m."old_id";
--> statement-breakpoint
DROP TABLE "skill_merge_184";
--> statement-breakpoint
DROP TABLE "skill_map_184";
