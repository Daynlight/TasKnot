import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Team } from '../teams/team.entity';
import { User } from '../users/users.entity';
import { encryptionRandom } from '../database.encryption';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ transformer: encryptionRandom })
  title: string;

  @Column({ type: 'text', nullable: true, transformer: encryptionRandom })
  description?: string;

  @Column()
  teamId: string;

  @Column({ type: 'uuid', nullable: true })
  assigneeId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Team, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teamId' })
  team: Team;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigneeId' })
  assignee: User | null;
}
