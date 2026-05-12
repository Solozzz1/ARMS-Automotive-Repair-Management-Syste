import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Shared `q` parameter for name/plate/complaint search endpoints (GET). */
export class RequiredSearchQQueryDto {
  @Transform(({ value }) =>
    value === undefined || value === null ? '' : String(value).trim(),
  )
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  q!: string;
}

/** Optional filter string (e.g. parts catalog). */
export class OptionalSearchQQueryDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null) return undefined;
    const t = String(value).trim();
    return t === '' ? undefined : t;
  })
  @IsString()
  @MaxLength(200)
  q?: string;
}
