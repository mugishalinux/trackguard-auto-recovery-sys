import {
    BadRequestException,
    ForbiddenException,
    HttpStatus,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from "@nestjs/common";
import { Between, Not } from "typeorm";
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
import * as ExcelJS from 'exceljs';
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

    async exportClaimsToExcel(): Promise<Buffer> {
        // 1) Load claims with all required relations
        const claims = await Claim.find({
            where: { status: Not(8) },
            relations: [
                'vehicle',
                'created_by',
                'assignedTo',
                'tracked_by',
                'recoveredBy',
                'transfered_by',
            ],
        });

        // 2) Workbook & worksheet
        const wb = new ExcelJS.Workbook();
        wb.creator = 'Your App';
        wb.created = new Date();

        const ws = wb.addWorksheet('Claims');

        // Columns (keys only; we'll draw our own header row)
        ws.columns = [
            { key: 'id', width: 10 },
            { key: 'caseStatus', width: 14 },
            { key: 'vehicleModel', width: 22 },
            { key: 'plateNumber', width: 16 },
            { key: 'createdBy', width: 24 },
            { key: 'assignedTo', width: 24 },
            { key: 'trackedBy', width: 24 },
            { key: 'recoveredBy', width: 24 },
            { key: 'transferedBy', width: 24 },
            { key: 'is_notification_received', width: 14 },
            { key: 'status', width: 10 },
            { key: 'created_at', width: 22 },
            { key: 'updated_at', width: 22 },
        ];
        const colCount = ws.columns.length;

        // 3) Title block
        const title = 'Report of all claims';
        const generatedOn = `Generated on: ${new Date().toLocaleString()}`;

        ws.addRow([title]);
        ws.mergeCells(1, 1, 1, colCount);
        const titleRow = ws.getRow(1);
        titleRow.font = { bold: false, size: 15 };
        titleRow.alignment = { vertical: 'middle', horizontal: 'left' };

        ws.addRow([generatedOn]);
        ws.mergeCells(2, 1, 2, colCount);
        const infoRow = ws.getRow(2);
        infoRow.font = { bold: false, size: 11 };
        infoRow.alignment = { vertical: 'middle', horizontal: 'left' };

        ws.addRow([]); // spacer

        // 4) Manual table header
        const headers = [
            'ID',
            'Case Status',
            'Vehicle Model',
            'Plate',
            'Created By',
            'Assigned To',
            'Tracked By',
            'Recovered By',
            'Transferred By',
            'Notified?',
            'Status',
            'Created At',
            'Updated At',
        ];
        const headerRow = ws.addRow(headers);
        headerRow.font = { bold: true };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

        // Freeze pane under header
        ws.views = [{ state: 'frozen', ySplit: headerRow.number }];

        // Auto-filter
        ws.autoFilter = {
            from: { row: headerRow.number, column: 1 },
            to: { row: headerRow.number, column: colCount },
        };

        // Helper: full name
        const fullName = (u?: User | null): string =>
            u ? (`${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || (u.email ?? '')) : '';

        // 5) Data rows
        const rows = claims
            .map((c) => [
                c.id ?? null,
                c.caseStatus ?? null,
                c.vehicle?.model ?? null,
                c.vehicle?.plateNumber ?? null,
                fullName(c.created_by) || null,
                fullName(c.assignedTo) || null,
                fullName(c.tracked_by) || null,
                fullName(c.recoveredBy) || null,
                fullName(c.transfered_by) || null,
                typeof c.is_notification_received === 'boolean'
                    ? (c.is_notification_received ? 'Yes' : 'No')
                    : null,
                c.status ?? null,
                c.created_at ? new Date(c.created_at) : null, // keep as Date for Excel formatting
                c.updated_at ? new Date(c.updated_at) : null,
            ])
            // drop fully empty lines (defensive)
            .filter((row) => row.some((v) => v !== null && String(v).trim() !== ''));

        ws.addRows(rows);

        // Optional: date formatting for the last two columns
        // (ExcelJS applies format if value is Date)
        for (let r = headerRow.number + 1; r <= ws.lastRow.number; r++) {
            ws.getRow(r).getCell(12).numFmt = 'yyyy-mm-dd hh:mm';
            ws.getRow(r).getCell(13).numFmt = 'yyyy-mm-dd hh:mm';
        }

        // Borders around table cells
        for (let r = headerRow.number; r <= ws.lastRow.number; r++) {
            ws.getRow(r).eachCell((cell) => {
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' },
                };
            });
        }

        return wb.xlsx.writeBuffer() as Promise<Buffer>;
    }


    async getAllClaims() {
        return Claim.find({
            where: { status: Not(8) },
            relations: ["vehicle", "transfered_by", "created_by", "tracked_by", "recoveredBy", "assignedTo"]
        });
    }
    async countTodayClaims(): Promise<number> {
        // Build today's UTC window: [00:00:00.000, 23:59:59.999]
        const now = new Date();
        const startUtc = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate(), 0, 0, 0, 0,
        ));
        const endUtc = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate(), 23, 59, 59, 999,
        ));

        return Claim.count({
            where: {
                status: Not(8),
                created_at: Between(startUtc, endUtc),
            },
        });
    }

    // e.g. [{ name: 'January', Total: 1200 }, ... up to current month]
    async getLast6MonthsClaimsReport(): Promise<Array<{ name: string; Total: number }>> {
        // Build the 6-month window (UTC) from the start of month (5 months ago) to end of this month
        const now = new Date();
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 0, 0, 0, 0));
        const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

        // Query MySQL and group by year-month (YYYY-MM)
        // NOTE: DATE_FORMAT is MySQL. If you’re on Postgres, switch to date_trunc.
        const raw = await Claim.createQueryBuilder('c')
            .select("DATE_FORMAT(c.created_at, '%Y-%m')", 'ym')
            .addSelect('COUNT(*)', 'cnt')
            .where('c.status <> :st', { st: 8 })
            .andWhere('c.created_at BETWEEN :start AND :end', {
                start: start.toISOString().slice(0, 19).replace('T', ' '),
                end: end.toISOString().slice(0, 19).replace('T', ' '),
            })
            .groupBy('ym')
            .getRawMany<{ ym: string; cnt: string }>();

        // Map results for quick lookup
        const countsByYm = new Map<string, number>();
        for (const r of raw) countsByYm.set(r.ym, Number(r.cnt) || 0);

        // Build the month list from oldest → newest with zero-fills
        const out: Array<{ name: string; Total: number }> = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
            const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            out.push({
                name: MONTH_NAMES[d.getUTCMonth()],
                Total: countsByYm.get(ym) ?? 0,
            });
        }

        return out;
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
const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];