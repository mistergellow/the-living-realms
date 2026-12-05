CREATE TABLE "npc_portraits" (
	"npc_id" text PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"data" "bytea" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "npcs" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"definition" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "npcs_kind_ck" CHECK ("npcs"."kind" in ('shopkeeper', 'artisan', 'gatherer', 'merchant', 'caravan'))
);
--> statement-breakpoint
ALTER TABLE "npc_portraits" ADD CONSTRAINT "npc_portraits_npc_id_npcs_id_fk" FOREIGN KEY ("npc_id") REFERENCES "public"."npcs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Request #177: the wandering merchant's friendship now points at its NPC id.
UPDATE "npc_friendship" SET "npc_id" = 'merchant:zarek' WHERE "npc_id" = 'merchant:Zarek the Wanderer';
