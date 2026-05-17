import { MigrationInterface, QueryRunner } from 'typeorm';

export class BilledLaborHours1747400000000 implements MigrationInterface {
  name = 'BilledLaborHours1747400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "job_cards"
      ADD COLUMN "billed_labor_hours" decimal(10,2)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "job_cards" DROP COLUMN "billed_labor_hours"
    `);
  }
}
