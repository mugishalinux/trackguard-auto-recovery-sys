import {
  BaseEntity,
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import { Role } from "../enums/role";
import { Vehicle } from "src/vehicle/vehicle.entity";
import { Claim } from "src/claims/claim.entity.dto";

@Entity("users")
export class User extends BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ nullable: true })
  lastName: string;
  @Column()
  firstName: string;
  @Column()
  primaryPhone: string;
  @Column({ nullable: false })
  email: string;
  @Column({ nullable: true })
  @Exclude()
  password: string;
  @Column()
  access_level: string;
  @Column()
  status: number;
  @Column({ nullable: false })
  isCarMoved: boolean;
  @Column({ nullable: true })
  created_by: number;
  @Column()
  updated_by: number;
  @CreateDateColumn()
  created_at: Date;
  @UpdateDateColumn()
  updated_at: Date;
  @OneToMany(() => Vehicle, (vehicle) => vehicle.user)
  vehicle: Vehicle;
  @OneToMany(() => Claim, (claim) => claim.created_by)
  claim: Claim;

  @Column('decimal', {
    precision: 10, scale: 7, nullable: true,
    transformer: {
      to: (v?: number | null) => v,
      from: (v: string | null) => v ? parseFloat(v) : null,
    }
  })
  latitude: number | null;

  @Column('decimal', {
    precision: 10, scale: 7, nullable: true,
    transformer: {
      to: (v?: number | null) => v,
      from: (v: string | null) => v ? parseFloat(v) : null,
    }
  })
  longitude: number | null;

  @OneToMany(() => Claim, (claim) => claim.transfered_by)
  claim_transfered_by: Claim;

  @OneToMany(() => Claim, (claim) => claim.tracked_by)
  tracked_by: Claim;

  @OneToMany(() => Claim, (claim) => claim.assignedTo)
  assignedTo: Claim;

  @OneToMany(() => Claim, (claim) => claim.recoveredBy)
  recoveredBy: Claim;
}
