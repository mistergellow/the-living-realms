CREATE TABLE "npc_artisans" (
	"id" text PRIMARY KEY NOT NULL,
	"rank" smallint NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "npc_orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"npc_id" text NOT NULL,
	"character_id" uuid NOT NULL,
	"profession_id" text NOT NULL,
	"activity_id" text NOT NULL,
	"gold" integer NOT NULL,
	"success" boolean NOT NULL,
	"outputs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'working' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "npc_orders" ADD CONSTRAINT "npc_orders_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "npc_orders_npc_status_idx" ON "npc_orders" USING btree ("npc_id","status");--> statement-breakpoint
CREATE INDEX "npc_orders_character_idx" ON "npc_orders" USING btree ("character_id","status");