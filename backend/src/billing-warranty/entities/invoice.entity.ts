import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BranchEntity } from '../../customer-vehicle/entities/branch.entity';
import { CustomerEntity } from '../../customer-vehicle/entities/customer.entity';
import { VehicleEntity } from '../../customer-vehicle/entities/vehicle.entity';
import { JobCardEntity } from '../../job-cards/entities/job-card.entity';
import { InvoiceLineItemEntity } from './invoice-line-item.entity';
import type { InvoiceStatus } from '../billing-warranty.types';

@Entity({ name: 'invoices' })
export class InvoiceEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'invoice_number', type: 'varchar', length: 32, unique: true })
  invoiceNumber!: string;

  @Column({ name: 'job_card_id', type: 'integer', unique: true })
  jobCardId!: number;

  @ManyToOne(() => JobCardEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'job_card_id' })
  jobCard!: JobCardEntity;

  @Column({ name: 'customer_id', type: 'integer' })
  customerId!: number;

  @ManyToOne(() => CustomerEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'customer_id' })
  customer!: CustomerEntity;

  @Column({ name: 'vehicle_id', type: 'integer' })
  vehicleId!: number;

  @ManyToOne(() => VehicleEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle!: VehicleEntity;

  @Column({ name: 'branch_id', type: 'integer' })
  branchId!: number;

  @ManyToOne(() => BranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id' })
  branch!: BranchEntity;

  @Column({ type: 'varchar', length: 16, default: 'issued' })
  status!: InvoiceStatus;

  @Column({
    name: 'subtotal',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  subtotal!: string;

  @Column({
    name: 'tax_rate_percent',
    type: 'decimal',
    precision: 6,
    scale: 2,
    default: 0,
  })
  taxRatePercent!: string;

  @Column({
    name: 'tax_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  taxAmount!: string;

  @Column({
    name: 'total',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  total!: string;

  @Column({ name: 'issued_by', type: 'varchar', length: 64 })
  issuedBy!: string;

  @Column({ name: 'issued_at', type: 'datetime' })
  issuedAt!: Date;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime', name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => InvoiceLineItemEntity, (line) => line.invoice)
  lineItems!: InvoiceLineItemEntity[];
}
