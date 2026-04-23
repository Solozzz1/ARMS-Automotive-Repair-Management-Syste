import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BranchEntity } from './entities/branch.entity';

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(BranchEntity)
    private readonly branchRepository: Repository<BranchEntity>,
  ) {}

  findAll(): Promise<BranchEntity[]> {
    return this.branchRepository.find({ order: { code: 'ASC' } });
  }

  async ensureBranchExists(branchId: number): Promise<BranchEntity> {
    const branch = await this.branchRepository.findOne({
      where: { id: branchId },
    });
    if (!branch) {
      throw new NotFoundException(`Branch ${branchId} not found`);
    }
    return branch;
  }

  async findById(branchId: number): Promise<BranchEntity | null> {
    return this.branchRepository.findOne({ where: { id: branchId } });
  }
}
