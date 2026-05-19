import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BranchPartStockEntity } from './branch-part-stock.entity';
import { PartTransferRequestEntity } from './part-transfer-request.entity';

@Entity({ name: 'parts' })
export class PartEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'part_number', type: 'varchar', length: 64, unique: true })
  partNumber!: string;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'unit_cost',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  unitCost!: string;

  @CreateDateColumn({ type: 'datetime', name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => BranchPartStockEntity, (stock) => stock.part)
  stocks!: BranchPartStockEntity[];

  @OneToMany(() => PartTransferRequestEntity, (request) => request.part)
  transferRequests!: PartTransferRequestEntity[];
}
