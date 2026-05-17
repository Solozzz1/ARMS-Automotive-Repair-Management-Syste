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
import { JobCardStatusEventEntity } from './job-card-status-event.entity';
import type { JobCardPriority, JobCardStatus } from '../job-card.types';

@Entity({ name: 'job_cards' })
export class JobCardEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    name: 'card_number',
    type: 'varchar',
    length: 32,
    unique: true,
    nullable: true,
  })
  cardNumber!: string | null;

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

  @Column({ type: 'varchar', length: 24 })
  status!: JobCardStatus;

  @Column({ type: 'varchar', length: 16, default: 'normal' })
  priority!: JobCardPriority;

  @Column({ type: 'text' })
  complaint!: string;

  @Column({
    name: 'technician_id',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  technicianId!: string | null;

  @Column({ name: 'bay_number', type: 'varchar', length: 24, nullable: true })
  bayNumber!: string | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'created_by', type: 'varchar', length: 64 })
  createdBy!: string;

  @Column({ name: 'assigned_by', type: 'varchar', length: 64, nullable: true })
  assignedBy!: string | null;

  @Column({ name: 'closed_by', type: 'varchar', length: 64, nullable: true })
  closedBy!: string | null;

  @Column({ name: 'assigned_at', type: 'datetime', nullable: true })
  assignedAt!: Date | null;

  @Column({ name: 'started_at', type: 'datetime', nullable: true })
  startedAt!: Date | null;

  @Column({ name: 'completed_at', type: 'datetime', nullable: true })
  completedAt!: Date | null;

  /** Billable labor hours captured when moving to completed (optional; falls back to BILLING_LABOR_HOURS_DEFAULT). */
  @Column({
    name: 'billed_labor_hours',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  billedLaborHours!: string | null;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime', name: 'updated_at' })
  updatedAt!: Date;

  @OneToMany(() => JobCardStatusEventEntity, (event) => event.jobCard)
  statusEvents!: JobCardStatusEventEntity[];
}
