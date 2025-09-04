import { User } from 'src/user/user/entity/user.entity';
import { Vehicle } from 'src/vehicle/vehicle.entity';
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, BaseEntity, OneToOne, JoinColumn } from 'typeorm';

@Entity("vehicle_location")
export class VehicleLocation extends BaseEntity {
    @PrimaryGeneratedColumn()
    id: number;

    // 7 decimal places ≈ 1.1 cm resolution
    @Column('decimal', {
        precision: 10, scale: 7, nullable: true,
        transformer: {
            to: (v?: number | null) => v,                 // save as-is
            from: (v: string | null) => v ? parseFloat(v) : null, // read DECIMAL as number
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

    @Column({ nullable: true })
    carPosition: string

    @Column({ nullable: true })
    carLocation: string

    // Back-reference in the 1:1 (inverse side)
    @OneToOne(() => Vehicle, v => v.location, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'vehicle_id' }) // unique FK ensures one location per vehicle
    vehicle: Vehicle;

}
