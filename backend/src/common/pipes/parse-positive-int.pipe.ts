import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Rejects non-positive integers (avoids treating `0` as a valid entity id). */
@Injectable()
export class ParsePositiveIntPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const n = Number.parseInt(value, 10);
    if (!Number.isFinite(n) || n < 1) {
      throw new BadRequestException('Parameter must be a positive integer.');
    }
    return n;
  }
}
