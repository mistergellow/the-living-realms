CREATE TABLE "market_orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"world_id" uuid NOT NULL,
	"hex_q" integer NOT NULL,
	"hex_r" integer NOT NULL,
	"buyer_character_id" uuid NOT NULL,
	"item_def_id" text NOT NULL,
	"quantity" integer NOT NULL,
	"quantity_total" integer NOT NULL,
	"unit_price" bigint NOT NULL,
	"min_grade" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "market_orders_price_positive" CHECK ("market_orders"."unit_price" > 0),
	CONSTRAINT "market_orders_quantity" CHECK ("market_orders"."quantity" >= 0 and "market_orders"."quantity" <= "market_orders"."quantity_total")
);
--> statement-breakpoint
ALTER TABLE "market_orders" ADD CONSTRAINT "market_orders_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_orders" ADD CONSTRAINT "market_orders_buyer_character_id_characters_id_fk" FOREIGN KEY ("buyer_character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "market_orders_hex_idx" ON "market_orders" USING btree ("world_id","hex_q","hex_r");--> statement-breakpoint
CREATE INDEX "market_orders_buyer_idx" ON "market_orders" USING btree ("buyer_character_id");--> statement-breakpoint
-- Request #189: listing prices become per unit (a stack was priced as a whole).
UPDATE "market_listings" SET "price" = GREATEST(1, ROUND("price"::numeric / "quantity")) WHERE "quantity" > 1;
