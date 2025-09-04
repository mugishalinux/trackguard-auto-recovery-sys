import { User } from 'src/user/user/entity/user.entity';
import { Vehicle } from 'src/vehicle/vehicle.entity';
import { VehicleLocation } from 'src/vehicleLocation/vehicle.location.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, BaseEntity, OneToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity("claim")
export class Claim extends BaseEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    caseStatus: string;

    @Column({ nullable: true })
    rnp_feedback: string;

    @Column({ nullable: true })
    rib_feedback: string;

    @Column({ nullable: true })
    is_notification_received: boolean;

    @Column()
    status: number;

    @ManyToOne(() => User, user => user.claim, { nullable: true })
    created_by: User;

    @ManyToOne(() => User, user => user.claim_transfered_by, { nullable: true })
    transfered_by: User;

    @ManyToOne(() => User, user => user.tracked_by, { nullable: true })
    tracked_by: User;

    @ManyToOne(() => User, user => user.assignedTo, { nullable: true })
    assignedTo: User;

    @ManyToOne(() => User, user => user.recoveredBy, { nullable: true })
    recoveredBy: User;

    @ManyToOne(() => Vehicle, vehicle => vehicle.claim, { nullable: true })
    vehicle: Vehicle;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
