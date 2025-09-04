import {
    BadRequestException,
    ForbiddenException,
    HttpStatus,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from "@nestjs/common";
import { Not } from "typeorm";
import * as bcrypt from "bcrypt";
import e from "express";
import { UtilHelper } from 'src/helpers/util.helper';
import * as XLSX from 'xlsx';
import { ResponseService } from "src/response/response.service";
import { ClaimRegistrationDto } from "./claim.register.dto";
import { User } from "src/user/user/entity/user.entity";
import { Vehicle } from "src/vehicle/vehicle.entity";
import { Claim } from "./claim.entity.dto";
import { VehicleLocation } from "src/vehicleLocation/vehicle.location.entity";
export type Usa = any;

type Row = {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    email?: string;
    access_level?: string;
    password?: string;
    role?: string;
};



@Injectable()
export class ClaimService {
    constructor(private response: ResponseService, private helper: UtilHelper,) { }


    async createClaim(claimData: ClaimRegistrationDto) {
        const user = await User.findOne({
            where: { id: claimData.userId },
        });
        if (!user) throw new BadRequestException(`User with ID: ${claimData.userId} not found`);

        //check if a vehicle exist
        const vehicle = await Vehicle.findOne({
            where: { status: Not(8), id: claimData.vehicleId },
            relations: ["user"]
        });
        if (!vehicle) throw new BadRequestException(`Vehicle with ID ${claimData.vehicleId} not found`);

        if (vehicle.user.id != user.id) {
            throw new BadRequestException('Action failed: you cannot claim a vehicle that is not registered under your name.');
        }
        try {
            const claim = new Claim();
            claim.created_by = user;
            claim.vehicle = vehicle;
            claim.caseStatus = "open";
            claim.status = 1;
            claim.id = this.helper.generateRandomNumber();

            const data = await claim.save();
            return this.response.postResponse(data.id);
        } catch (error) {
            console.log(error);
            throw new BadRequestException("something wrong : ", error);
        }
    }


    async getAllClaims() {
        return Claim.find({
            where: { status: Not(8) },
            relations: ["vehicle", "transfered_by", "created_by", "tracked_by", "recoveredBy", "assignedTo"]
        });
    }
    async getClaimsAssignedToSpecificUserById(id: number) {
        try {
            return Claim.find({
                where: { status: Not(8), assignedTo: { id } },
                relations: ["vehicle", "transfered_by", "created_by", "tracked_by", "recoveredBy", "assignedTo"]
            });
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }

    }
    async getClaimsNotification(id: number) {
        try {
            return Claim.findOne({
                where: { status: Not(8), assignedTo: { id }, is_notification_received: false },
                relations: ["vehicle", "transfered_by", "created_by", "tracked_by", "recoveredBy", "assignedTo"]
            });
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }
    async transferClaimToRnp(id: number, userId: number) {

        const claim = await Claim.findOne({ where: { status: Not(8), id: id } });
        if (!claim) throw new BadRequestException(`Claim with ID ${id} not found`);

        const user = await User.findOne({
            where: { id: userId },
        });
        if (!user) throw new BadRequestException(`User with ID: ${userId} not found`);

        try {
            claim.caseStatus = "track";
            claim.transfered_by = user;
            claim.is_notification_received = false;
            await Claim.update(claim.id, claim);
            return this.response.updateResponse(claim.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }
    async closeNotificationForAlert(id: number) {
        const claim = await Claim.findOne({ where: { status: Not(8), id: id } });
        if (!claim) throw new BadRequestException(`Claim with ID ${id} not found`);
        try {
            claim.is_notification_received = true;

            await Claim.update(claim.id, claim);
            return this.response.updateResponse(claim.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }

    async closeClaim(id: number, userId: number) {
        const claim = await Claim.findOne({ where: { status: Not(8), id: id } });
        if (!claim) throw new BadRequestException(`Claim with ID ${id} not found`);

        const user = await User.findOne({
            where: { id: userId },
        });
        if (!user) throw new BadRequestException(`User with ID: ${userId} not found`);

        try {
            claim.caseStatus = "close";
            await Claim.update(claim.id, claim);
            return this.response.updateResponse(claim.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }
    async feedBack(userId: number, feedBack: string, claimId: number) {
        const claim = await Claim.findOne({ where: { status: Not(8), id: claimId } });
        if (!claim) throw new BadRequestException(`Claim with ID ${claimId} not found`);

        const user = await User.findOne({
            where: { id: userId },
        });
        if (!user) throw new BadRequestException(`User with ID: ${userId} not found`);

        if (user.access_level == "rnp") {
            claim.rnp_feedback = feedBack;
        } else if (user.access_level == "rib") {
            claim.rib_feedback = feedBack;
        }
        try {
            await Claim.update(claim.id, claim);
            return this.response.updateResponse(claim.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }

    async deleteClaim(id: number) {
        //check if a user exist
        const claim = await Claim.findOne({ where: { status: Not(8), id: id } });
        if (!claim) throw new BadRequestException(`Claim with ID ${id} not found`);
        try {
            claim.status = 8;
            await Claim.update(claim.id, claim);
            return this.response.deleteResponse(claim.id);
        } catch (error) {
            throw new BadRequestException("something wrong : ", error);
        }
    }
    async getClaimSubmittedByUser(id: number) {
        //check if a user exist
        const user = await User.findOne({
            where: { id },
        });
        if (!user) throw new BadRequestException(`User with ID: ${id} not found`);
        return Claim.find({
            where: { status: Not(8), created_by: { id } },
            relations: ["vehicle", "transfered_by", "created_by", "tracked_by"]
        });
    }


}
