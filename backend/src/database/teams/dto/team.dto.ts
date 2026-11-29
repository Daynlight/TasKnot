import { IsIn, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { TeamRole } from '../team-role.enum';

export class CreateTeamDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}

export class AddMemberDto {
  @IsString()
  @MaxLength(254)
  @Matches(/^[^\s@]+@[^\s@]+$/, { message: 'email must be an email' })
  email: string;

  @IsIn([TeamRole.ADMIN, TeamRole.MEMBER])
  role: TeamRole;
}

export class ChangeRoleDto {
  @IsIn([TeamRole.ADMIN, TeamRole.MEMBER])
  role: TeamRole;
}
