CREATE TABLE "house_furniture" (
	"id" uuid PRIMARY KEY NOT NULL,
	"house_character_id" uuid NOT NULL,
	"item_def_id" text NOT NULL,
	"quality" smallint DEFAULT 100 NOT NULL,
	"crafted_by" text,
	"x" smallint NOT NULL,
	"y" smallint NOT NULL,
	"rot" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "houses" (
	"character_id" uuid PRIMARY KEY NOT NULL,
	"world_id" uuid NOT NULL,
	"capital" text NOT NULL,
	"stage" smallint DEFAULT 0 NOT NULL,
	"room_level" smallint DEFAULT 0 NOT NULL,
	"floor" text DEFAULT 'planks' NOT NULL,
	"wall" text DEFAULT 'plaster' NOT NULL,
	"sale_price" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "house_furniture" ADD CONSTRAINT "house_furniture_house_character_id_houses_character_id_fk" FOREIGN KEY ("house_character_id") REFERENCES "public"."houses"("character_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "houses" ADD CONSTRAINT "houses_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "houses" ADD CONSTRAINT "houses_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "house_furniture_house_idx" ON "house_furniture" USING btree ("house_character_id");