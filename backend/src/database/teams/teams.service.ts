import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './team.entity';
import { TeamMember } from './team-member.entity';
import { TeamRole } from './team-role.enum';
import { AddMemberDto, ChangeRoleDto, CreateTeamDto } from './dto/team.dto';
import { UsersService } from '../users/users.service';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team) private teamsRepo: Repository<Team>,
    @InjectRepository(TeamMember) private membersRepo: Repository<TeamMember>,
    private usersService: UsersService,
  ) {}

  /** 404 if team missing, 403 if user is not a member (or lacks required role). */
  async requireMembership(
    teamId: string,
    userId: string,
    allowed?: TeamRole[],
  ): Promise<TeamMember> {
    const team = await this.teamsRepo.findOne({ where: { id: teamId } });
    if (!team) throw new NotFoundException('Team not found');

    const membership = await this.membersRepo.findOne({
      where: { teamId, userId },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this team');
    }
    if (allowed && !allowed.includes(membership.role)) {
      throw new ForbiddenException('Insufficient role');
    }
    return membership;
  }

  async create(userId: string, dto: CreateTeamDto): Promise<Team> {
    const team = await this.teamsRepo.save(
      this.teamsRepo.create({ name: dto.name }),
    );
    await this.membersRepo.save(
      this.membersRepo.create({ teamId: team.id, userId, role: TeamRole.OWNER }),
    );
    return team;
  }

  async findAllForUser(userId: string) {
    const memberships = await this.membersRepo.find({
      where: { userId },
      relations: { team: true },
    });
    return memberships.map((m) => ({
      id: m.team.id,
      name: m.team.name,
      role: m.role,
    }));
  }

  async findOne(teamId: string, userId: string) {
    const membership = await this.requireMembership(teamId, userId);
    const team = await this.teamsRepo.findOneByOrFail({ id: teamId });
    const members = await this.membersRepo.find({
      where: { teamId },
      relations: { user: true },
    });
    return {
      id: team.id,
      name: team.name,
      yourRole: membership.role,
      members: members.map((m) => ({
        userId: m.userId,
        email: m.user.email,
        role: m.role,
      })),
    };
  }

  async addMember(teamId: string, actorId: string, dto: AddMemberDto) {
    await this.requireMembership(teamId, actorId, [
      TeamRole.OWNER,
      TeamRole.ADMIN,
    ]);

    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.membersRepo.findOne({
      where: { teamId, userId: user.id },
    });
    if (existing) throw new ConflictException('User is already a member');

    const saved = await this.membersRepo.save(
      this.membersRepo.create({ teamId, userId: user.id, role: dto.role }),
    );
    return { userId: saved.userId, email: user.email, role: saved.role };
  }

  async changeRole(
    teamId: string,
    actorId: string,
    targetUserId: string,
    dto: ChangeRoleDto,
  ) {
    await this.requireMembership(teamId, actorId, [TeamRole.OWNER]);

    const target = await this.membersRepo.findOne({
      where: { teamId, userId: targetUserId },
    });
    if (!target) throw new NotFoundException('Member not found');
    if (target.role === TeamRole.OWNER) {
      throw new BadRequestException('Owner role cannot be changed');
    }

    target.role = dto.role;
    await this.membersRepo.save(target);
    return { userId: target.userId, role: target.role };
  }

  async removeMember(
    teamId: string,
    actorId: string,
    targetUserId: string,
  ): Promise<void> {
    const actor = await this.requireMembership(teamId, actorId, [
      TeamRole.OWNER,
      TeamRole.ADMIN,
    ]);

    const target = await this.membersRepo.findOne({
      where: { teamId, userId: targetUserId },
    });
    if (!target) throw new NotFoundException('Member not found');
    if (target.role === TeamRole.OWNER) {
      throw new BadRequestException('Owner cannot be removed');
    }
    if (actor.role === TeamRole.ADMIN && target.role !== TeamRole.MEMBER) {
      throw new ForbiddenException('Admins can only remove members');
    }

    await this.membersRepo.remove(target);
  }
}
