CREATE TABLE "contract_progress" (
	"character_id" uuid NOT NULL,
	"day" text NOT NULL,
	"slot" smallint NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	CONSTRAINT "contract_progress_character_id_day_slot_pk" PRIMARY KEY("character_id","day","slot")
);
--> statement-breakpoint
CREATE TABLE "poi_visits" (
	"character_id" uuid NOT NULL,
	"poi_id" text NOT NULL,
	"day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "poi_visits_character_id_poi_id_day_pk" PRIMARY KEY("character_id","poi_id","day")
);
--> statement-breakpoint
ALTER TABLE "contract_progress" ADD CONSTRAINT "contract_progress_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poi_visits" ADD CONSTRAINT "poi_visits_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;