import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Request,
    Post,
    Put,
    UseGuards,
    StreamableFile,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ApiBearerAuth, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Not } from "typeorm";
import { FilterHelper } from "src/helpers/filter.helper";
import { HasRoles } from "../auth/has-roles.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ClaimService } from "./claim.service";
import { ClaimRegistrationDto } from "./claim.register.dto";
import { ClaimTransferDto } from "./transfer.claim";
import { ClaimCloseDto } from "./close.claim.dto";
import { ClaimFeedBackDto } from "./feedback.dto";

@Controller("claim")
@ApiTags("claim")
export class ClaimController {
    constructor(
        private claimService: ClaimService,
        private filter: FilterHelper,
    ) { }
    @HasRoles("Client")
    @UseGuards(JwtAuthGuard)
    @Post("create")
    @ApiBearerAuth()
    async createClaim(@Body() claimRegistrationDto: ClaimRegistrationDto) {
        return this.claimService.createClaim(claimRegistrationDto);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("")
    async getAllClaims() {
        return this.claimService.getAllClaims();
    }

    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Delete(":id")
    async deleteUser(@Param("id") id: number) {
        return this.claimService.deleteClaim(id);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("reported/by/user/:id")
    async getAllClaimByUser(@Param("id") id: number) {
        return this.claimService.getClaimSubmittedByUser(id);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/get/claims/assigned/user/:id")
    async getClaimsAssignedToSpecificUserById(@Param("id") id: number) {
        return this.claimService.getClaimsAssignedToSpecificUserById(id);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/close/notification/:id")
    async closeNotification(@Param("id") id: number) {
        return this.claimService.closeNotificationForAlert(id);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/get/rnp/notification/:id")
    async getRnpNotification(@Param("id") id: number) {
        return this.claimService.getClaimsNotification(id);
    }
    @ApiBearerAuth()

    @UseGuards(JwtAuthGuard)
    @Get('/exportClaims') // now this returns the Excel file
    async exportAllClaims(@Request() req): Promise<StreamableFile> {
        const buffer = await this.claimService.exportClaimsToExcel();

        const fileName = `claims_list_${new Date()
            .toISOString()
            .slice(0, 10)}.xlsx`;

        return new StreamableFile(buffer, {
            disposition: `attachment; filename="${fileName}"`,
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/get/created/today")
    async getClaimsCreatedByToday() {
        return this.claimService.countTodayClaims();
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Get("/get/depend/months")
    async getLast6MonthsClaimsReport() {
        return this.claimService.getLast6MonthsClaimsReport();
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Put("transfer")
    async transferClaimToRnp(@Body() claimTransferDto: ClaimTransferDto) {
        return this.claimService.transferClaimToRnp(claimTransferDto.id, claimTransferDto.userId);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Put("close")
    async closeClaim(@Body() claimCloseDto: ClaimCloseDto) {
        return this.claimService.closeClaim(claimCloseDto.id, claimCloseDto.userId);
    }
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @Put("feedback")
    async claimFeedBack(@Body() claimFeedBackDto: ClaimFeedBackDto) {
        return this.claimService.feedBack(claimFeedBackDto.userId, claimFeedBackDto.feedback, claimFeedBackDto.claimId);
    }
}
