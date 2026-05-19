import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BranchEntity } from '../../customer-vehicle/entities/branch.entity';
import { PartEntity } from './part.entity';

@Entity({ name: 'branch_part_stock' })
export class BranchPartStockEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'branch_id', type: 'integer' })
  branchId!: number;

  @ManyToOne(() => BranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id' })
  branch!: BranchEntity;

  @Column({ name: 'part_id', type: 'integer' })
  partId!: number;

  @ManyToOne(() => PartEntity, (part) => part.stocks, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'part_id' })
  part!: PartEntity;

  @Column({ name: 'quantity_on_hand', type: 'integer', default: 0 })
  quantityOnHand!: number;

  @Column({ name: 'reorder_level', type: 'integer', default: 5 })
  reorderLevel!: number;

  @UpdateDateColumn({ type: 'datetime', name: 'updated_at' })
  updatedAt!: Date;
}
