import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class AssignTaskDto {
  /** null = unassign */
  @ValidateIf((o) => o.assigneeId !== null)
  @IsUUID()
  assigneeId: string | null;
}
