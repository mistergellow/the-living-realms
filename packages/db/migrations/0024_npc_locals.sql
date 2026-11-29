CREATE TABLE "merchant_purchases" (
	"character_id" uuid NOT NULL,
	"window" integer NOT NULL,
	"offer_index" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "merchant_purchases_character_id_window_offer_index_pk" PRIMARY KEY("character_id","window","offer_index")
);
--> statement-breakpoint
CREATE TABLE "npc_supply" (
	"character_id" uuid NOT NULL,
	"supplier_id" text NOT NULL,
	"item_def_id" text NOT NULL,
	"bought" double precision DEFAULT 0 NOT NULL,
	"since" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "npc_supply_character_id_supplier_id_item_def_id_pk" PRIMARY KEY("character_id","supplier_id","item_def_id")
);
--> statement-breakpoint
ALTER TABLE "merchant_purchases" ADD CONSTRAINT "merchant_purchases_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "npc_supply" ADD CONSTRAINT "npc_supply_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;