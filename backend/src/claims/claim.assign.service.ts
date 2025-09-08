// src/claims/claim.job.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Not } from 'typeorm';

import { ResponseService } from 'src/response/response.service';
import { UtilHelper } from 'src/helpers/util.helper';

import { Claim } from './claim.entity.dto';
import { User } from 'src/user/user/entity/user.entity';
import { VehicleLocation } from 'src/vehicleLocation/vehicle.location.entity';

@Injectable()
export class ClaimJobService {
  private readonly logger = new Logger(ClaimJobService.name);
  private _busy = false; // prevent overlapping ticks

  constructor(
    private readonly response: ResponseService,
    private readonly helper: UtilHelper,
  ) {}

  /** Every 2 seconds */
  @Cron('*/1 * * * * *')
  async assignVehiclesToLawenforcementForTracking(): Promise<void> {
    console.log("sending coordinate...");
    if (this._busy) return;
    this._busy = true;
    try {
      // 1) All claims that are in "track" and not closed (status != 8)
      //    (reassign even if they already have assignedTo)
      const claims = await Claim.find({
        where: { status: Not(8), caseStatus: 'track' },
        relations: ['vehicle'],
        order: { id: 'ASC' },
      });
      if (!claims.length) return;

      // 2) All RNP users (no status filter), but we will skip those without coords
      const rnpUsers = await User.find({
        where: { access_level: 'rnp' },
      });

      // Keep only users with valid numeric coordinates
      const candidates = rnpUsers.filter((u) =>
        isFiniteNumber(u.latitude) && isFiniteNumber(u.longitude)
      );

      if (!candidates.length) {
        this.logger.warn('No RNP users with valid coordinates.');
        return;
      }

      // 3) For each claim, compute nearest user by live vehicle coords from carLocation
      for (const cl of claims) {
        if (!cl.vehicle) {
          this.logger.warn(`Claim ${cl.id} missing vehicle relation; skipping.`);
          continue;
        }

        // find vehicle location row
        const vloc = await VehicleLocation.findOne({
          where: { vehicle: { id: cl.vehicle.id } },
        });
        if (!vloc || !vloc.carLocation) {
          this.logger.warn(
            `Claim ${cl.id} / vehicle ${cl.vehicle.id}: missing carLocation; skipping.`
          );
          continue;
        }

        // parse live coords from carLocation JSON
        const { lat, lng } = parseLiveLatLng(vloc.carLocation);
        if (!isFiniteNumber(lat) || !isFiniteNumber(lng)) {
          this.logger.warn(
            `Claim ${cl.id} / vehicle ${cl.vehicle.id}: invalid live coordinates; skipping.`
          );
          continue;
        }

        // pick nearest RNP user
        let best: User | null = null;
        let bestDist = Number.POSITIVE_INFINITY;

        for (const u of candidates) {
          const d = haversineMeters(
            lat!, lng!,
            u.latitude as number, u.longitude as number
          );
          if (d < bestDist) {
            bestDist = d;
            best = u;
          }
        }

        if (!best) {
          this.logger.warn(`Claim ${cl.id}: no nearest user found; skipping.`);
          continue;
        }

        // 4) Reassign (even if it already had someone)
        try {
          cl.assignedTo = best;
          await cl.save();
          this.logger.log(
            `Claim ${cl.id} (veh ${cl.vehicle.id}) -> user ${best.id} @ ~${Math.round(bestDist)}m`
          );
        } catch (e) {
          this.logger.error(`Failed to assign claim ${cl.id} to user ${best.id}: ${e}`);
        }
      }
    } catch (err) {
      this.logger.error(`assign job failed: ${err}`);
    } finally {
      this._busy = false;
    }
  }
}

/** Utils */

function isFiniteNumber(v: any): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function parseLiveLatLng(carLocationJson: string): { lat: number | null; lng: number | null } {
  try {
    const o = JSON.parse(carLocationJson);
    const lat = typeof o?.latitude === 'number' ? o.latitude : Number(o?.latitude);
    const lng = typeof o?.longitude === 'number' ? o.longitude : Number(o?.longitude);
    return {
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
    };
  } catch {
    return { lat: null, lng: null };
  }
}

/** Haversine distance in meters */
function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371000; // meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
