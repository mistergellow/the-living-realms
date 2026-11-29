CREATE TABLE "craft_requests" (
	"id" uuid PRIMARY KEY NOT NULL,
	"world_id" uuid NOT NULL,
	"requester_character_id" uuid NOT NULL,
	"item_def_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"reward" integer NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"filled_by_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "craft_requests_reward_positive" CHECK ("craft_requests"."reward" > 0),
	CONSTRAINT "craft_requests_quantity_positive" CHECK ("craft_requests"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "mail" (
	"id" uuid PRIMARY KEY NOT NULL,
	"from_character_id" uuid,
	"from_name" text NOT NULL,
	"to_character_id" uuid NOT NULL,
	"gold" integer DEFAULT 0 NOT NULL,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"arrives_at" timestamp with time zone NOT NULL,
	"collected_at" timestamp with time zone,
	CONSTRAINT "mail_gold_non_negative" CHECK ("mail"."gold" >= 0)
);
--> statement-breakpoint
ALTER TABLE "guild_items" ADD COLUMN "crafted_by" text;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "crafted_by" text;--> statement-breakpoint
ALTER TABLE "market_listings" ADD COLUMN "crafted_by" text;--> statement-breakpoint
ALTER TABLE "craft_requests" ADD CONSTRAINT "craft_requests_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "craft_requests" ADD CONSTRAINT "craft_requests_requester_character_id_characters_id_fk" FOREIGN KEY ("requester_character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mail" ADD CONSTRAINT "mail_from_character_id_characters_id_fk" FOREIGN KEY ("from_character_id") REFERENCES "public"."characters"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mail" ADD CONSTRAINT "mail_to_character_id_characters_id_fk" FOREIGN KEY ("to_character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "craft_requests_open_idx" ON "craft_requests" USING btree ("world_id","status");--> statement-breakpoint
CREATE INDEX "craft_requests_requester_idx" ON "craft_requests" USING btree ("requester_character_id","status");--> statement-breakpoint
CREATE INDEX "mail_to_idx" ON "mail" USING btree ("to_character_id","collected_at");