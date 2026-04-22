import { MigrationInterface, QueryRunner } from 'typeorm';

export class JobCardsWorkshopOps1746000000000 implements MigrationInterface {
  name = 'JobCardsWorkshopOps1746000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "job_cards" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "card_number" varchar(32),
        "customer_id" integer NOT NULL,
        "vehicle_id" integer NOT NULL,
        "branch_id" integer NOT NULL,
        "status" varchar(24) NOT NULL,
        "priority" varchar(16) NOT NULL DEFAULT ('normal'),
        "complaint" text NOT NULL,
        "technician_id" varchar(64),
        "bay_number" varchar(24),
        "notes" text,
        "created_by" varchar(64) NOT NULL,
        "assigned_by" varchar(64),
        "closed_by" varchar(64),
        "assigned_at" datetime,
        "started_at" datetime,
        "completed_at" datetime,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "UQ_job_cards_card_number" UNIQUE ("card_number"),
        CONSTRAINT "FK_job_cards_customer" FOREIGN KEY ("customer_id") REFERENCES "customers" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_job_cards_vehicle" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles" ("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_job_cards_branch" FOREIGN KEY ("branch_id") REFERENCES "branches" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_job_cards_status" ON "job_cards" ("status")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_job_cards_branch_status" ON "job_cards" ("branch_id", "status")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_job_cards_vehicle" ON "job_cards" ("vehicle_id")
    `);
    await queryRunner.query(`
      CREATE TABLE "job_card_status_events" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "job_card_id" integer NOT NULL,
        "from_status" varchar(24) NOT NULL,
        "to_status" varchar(24) NOT NULL,
        "actor_id" varchar(64) NOT NULL,
        "actor_role" varchar(64) NOT NULL,
        "comment" text,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_job_card_status_events_job_card" FOREIGN KEY ("job_card_id") REFERENCES "job_cards" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_job_card_status_events_card" ON "job_card_status_events" ("job_card_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "job_card_status_events"`);
    await queryRunner.query(`DROP TABLE "job_cards"`);
  }
}

