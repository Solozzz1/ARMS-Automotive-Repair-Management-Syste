import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InvoiceEntity } from './invoice.entity';
import type { InvoiceLineType } from '../billing-warranty.types';

@Entity({ name: 'invoice_line_items' })
export class InvoiceLineItemEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'invoice_id', type: 'integer' })
  invoiceId!: number;

  @ManyToOne(() => InvoiceEntity, (inv) => inv.lineItems, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'invoice_id' })
  invoice!: InvoiceEntity;

  @Column({ name: 'line_type', type: 'varchar', length: 16 })
  lineType!: InvoiceLineType;

  @Column({ type: 'varchar', length: 240 })
  description!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1 })
  quantity!: string;

  @Column({
    name: 'unit_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  unitPrice!: string;

  @Column({
    name: 'line_total',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  lineTotal!: string;
}
