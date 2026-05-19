import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Assign final invoice numbers to rows left with the legacy shared placeholder `pending`,
 * which blocked all further invoice creation due to UNIQUE(invoice_number).
 */
export class FixPendingInvoiceNumbers1747600000000 implements MigrationInterface {
  name = 'FixPendingInvoiceNumbers1747600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "invoices"
      SET "invoice_number" = 'ARMS-INV-' || printf('%06d', "id")
      WHERE "invoice_number" = 'pending'
    `);
  }

  public async down(): Promise<void> {
    /* data repair — not reversible */
  }
}
