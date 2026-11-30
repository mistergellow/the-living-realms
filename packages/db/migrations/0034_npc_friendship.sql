CREATE TABLE "npc_friendship" (
	"character_id" uuid NOT NULL,
	"npc_id" text NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "npc_friendship_character_id_npc_id_pk" PRIMARY KEY("character_id","npc_id")
);
--> statement-breakpoint
ALTER TABLE "npc_friendship" ADD CONSTRAINT "npc_friendship_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;