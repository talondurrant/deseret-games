CREATE TYPE "public"."puzzle_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "puzzles" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" text NOT NULL,
	"date" date NOT NULL,
	"status" "puzzle_status" DEFAULT 'draft' NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "results" (
	"user_id" text NOT NULL,
	"game_id" text NOT NULL,
	"date" date NOT NULL,
	"won" boolean NOT NULL,
	"elapsed_ms" integer NOT NULL,
	"move_count" integer NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "results_user_id_game_id_date_pk" PRIMARY KEY("user_id","game_id","date")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "puzzles_game_date" ON "puzzles" USING btree ("game_id","date");