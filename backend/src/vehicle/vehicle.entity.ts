import { Claim } from 'src/claims/claim.entity.dto';
import { User } from 'src/user/user/entity/user.entity';
import { VehicleLocation } from 'src/vehicleLocation/vehicle.location.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, BaseEntity, OneToOne, JoinColumn } from 'typeorm';

@Entity("vehicle")
export class Vehicle extends BaseEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    model: string;

    @Column()
    plateNumber: string;

    @Column()
    year: number;

    @Column()
    imagePath: string;

    @Column()
    status: number;

    @ManyToOne(() => User, user => user.vehicle)
    user: User;

    @ManyToOne(() => Claim, claim => claim.vehicle)
    claim: Claim;

    @OneToOne(() => VehicleLocation, loc => loc.vehicle, { cascade: true, eager: true })
    @JoinColumn({ name: 'location_id' })
    location: VehicleLocation;
}
