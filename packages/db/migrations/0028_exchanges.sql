CREATE TABLE "exchanges" (
	"id" uuid PRIMARY KEY NOT NULL,
	"world_id" uuid NOT NULL,
	"a_character_id" uuid NOT NULL,
	"b_character_id" uuid NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"a_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"b_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"a_gold" integer DEFAULT 0 NOT NULL,
	"b_gold" integer DEFAULT 0 NOT NULL,
	"a_ready" boolean DEFAULT false NOT NULL,
	"b_ready" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exchanges" ADD CONSTRAINT "exchanges_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchanges" ADD CONSTRAINT "exchanges_a_character_id_characters_id_fk" FOREIGN KEY ("a_character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exchanges" ADD CONSTRAINT "exchanges_b_character_id_characters_id_fk" FOREIGN KEY ("b_character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exchanges_a_idx" ON "exchanges" USING btree ("a_character_id","status");--> statement-breakpoint
CREATE INDEX "exchanges_b_idx" ON "exchanges" USING btree ("b_character_id","status");