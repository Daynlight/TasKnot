import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { TeamMember } from '../teams/team-member.entity';
import { TeamRole } from '../teams/team-role.enum';
import { TeamsService } from '../teams/teams.service';
import { AssignTaskDto, CreateTaskDto } from './dto/task.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private tasksRepo: Repository<Task>,
    @InjectRepository(TeamMember) private membersRepo: Repository<TeamMember>,
    private teamsService: TeamsService,
  ) {}

  async create(
    teamId: string,
    userId: string,
    dto: CreateTaskDto,
  ): Promise<Task> {
    await this.teamsService.requireMembership(teamId, userId, [
      TeamRole.OWNER,
      TeamRole.ADMIN,
    ]);
    return this.tasksRepo.save(
      this.tasksRepo.create({ ...dto, teamId, assigneeId: null }),
    );
  }

  async findAll(teamId: string, userId: string): Promise<Task[]> {
    await this.teamsService.requireMembership(teamId, userId);
    return this.tasksRepo.find({
      where: { teamId },
      order: { createdAt: 'ASC' },
    });
  }

  async assign(
    teamId: string,
    taskId: string,
    userId: string,
    dto: AssignTaskDto,
  ): Promise<Task> {
    await this.teamsService.requireMembership(teamId, userId, [
      TeamRole.OWNER,
      TeamRole.ADMIN,
    ]);

    const task = await this.tasksRepo.findOne({ where: { id: taskId, teamId } });
    if (!task) throw new NotFoundException('Task not found');

    if (dto.assigneeId !== null) {
      const member = await this.membersRepo.findOne({
        where: { teamId, userId: dto.assigneeId },
      });
      if (!member) {
        throw new BadRequestException('Assignee must be a member of the team');
      }
    }

    task.assigneeId = dto.assigneeId;
    return this.tasksRepo.save(task);
  }
}
