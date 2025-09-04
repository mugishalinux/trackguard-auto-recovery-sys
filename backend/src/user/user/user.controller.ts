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
  Query,
  UnauthorizedException,
  UseGuards,
  HttpException,
  HttpStatus,
  ConsoleLogger,
  ForbiddenException,
  UploadedFiles,
  Req,
  StreamableFile,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { LoginDto } from "./dto/login.dto";
import { UserDto } from "./dto/userDto";
import { User } from "./entity/user.entity";
import { UserService } from "./user.service";
import { ApiBearerAuth, ApiQuery, ApiTags } from "@nestjs/swagger";
import { LocalAuthGuard } from "../../auth/local-auth.guard";
import { AuthService } from "../../auth/auth.service";
import { Not } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { ResetPassword } from "./dto/reset-password.dto";
import { HasRoles } from "../../auth/has-roles.decorator";
import { RolesGuard } from "../../auth/roles.guard";
import { Role } from "./enums/role";
import { FilterHelper } from "../../helpers/filter.helper";
import { SubscriberDto } from "./dto/subscriber.dto";
import { RegisterDto } from "./dto/register.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { ForgetPasswordDto } from "./dto/forget.password";
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { RelocateUserDto } from "./dto/relocate.dto";


@Controller("user")
@ApiTags("user")
export class UserController {
  constructor(
    private userService: UserService,
    private authService: AuthService,
    private filter: FilterHelper,
    private jwtService: JwtService,
  ) { }


  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadUsers(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    console.log('content-type:', req.headers['content-type']);
    console.log('file:', file && {
      fieldname: file.fieldname,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    });

    if (!file) throw new BadRequestException('Attach an Excel/CSV file as "file".');
    return this.userService.dumpUsers(file.buffer);
  }


  @Post("createUser")
  @ApiBearerAuth()
  async createUser(@Body() userDto: RegisterDto) {
    return this.userService.createUsers(userDto);
  }
  @Put("relocation")
  @ApiBearerAuth()
  async relocationMe(@Body() relocateUserDto: RelocateUserDto) {
    return this.userService.relocateUser(relocateUserDto);
  }
  @HasRoles("admin")
  @UseGuards(JwtAuthGuard)
  @Put("updateUserInfo/:id")
  @ApiBearerAuth()
  async updateUserInfo(
    @Param("id") id: number,
    @Body() userDto: UpdateUserDto,
  ) {
    return this.userService.upadateUserInfo(id, userDto);
  }
  @ApiBearerAuth()
  @HasRoles("admin")
  @UseGuards(JwtAuthGuard)
  @Get("/getAllUser")
  async getAllUsers(@Request() req) {
    return this.userService.getAllUsers();
  }

  @ApiBearerAuth()
  @HasRoles('admin')
  @UseGuards(JwtAuthGuard)
  @Get('/exportUsers') // now this returns the Excel file
  async exportAllUsers(@Request() req): Promise<StreamableFile> {
    const buffer = await this.userService.exportUsersToExcel();

    const fileName = `christian_list_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

    return new StreamableFile(buffer, {
      disposition: `attachment; filename="${fileName}"`,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  @ApiBearerAuth()
  @HasRoles("admin")
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  getSingleUserById(@Param("id") id: number): Promise<User> {
    return this.userService.getSingleUser(id);
  }

  @ApiBearerAuth()
  @HasRoles("admin")
  @UseGuards(JwtAuthGuard)
  @Get("")
  getAllUser() {
    return this.userService.getAllUsers();
  }

  @ApiBearerAuth()
  @HasRoles("admin")
  @UseGuards(JwtAuthGuard)
  @Delete(":id")
  deleteUser(@Param("id") id: number) {
    return this.userService.deleteUser(id);
  }
  @Post("forget/password")
  @ApiBearerAuth()
  async forgetPassword(@Body() userData: ForgetPasswordDto) {
    return this.userService.forgetPassword(userData);
  }

  @Put("active/:id")
  @ApiBearerAuth()
  async activateAccount(@Param("id") id: number) {
    return this.userService.activateAccount(id);
  }
  @Put("close/alert/:id")
  @ApiBearerAuth()
  async closeAlert(@Param("id") id: number) {
    return this.userService.closeAlert(id);
  }
  @Put("disactive/:id")
  @ApiBearerAuth()
  async disActivateAccount(@Param("id") id: number) {
    return this.userService.disActivateAccount(id);
  }

  @ApiBearerAuth()
  @Post("auth/login/user")
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(
      loginDto.phone,
      loginDto.password,
    );
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const data = await User.findOne({ where: { id: user.id } });
    const payload = { id: user.id, names: user.names };
    const jwtToken = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_SECRET,
    });
    const userInfo = await User.findOne({
      where: { id: user.id },
    });

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          id: user.id,
          status: userInfo.status,
          names: user.firstName + " " + user.lastName,
          access_level: user.access_level,
          jwtToken,
        });
      }, 0); // Delay the response by 3 seconds
    });
  }
}
