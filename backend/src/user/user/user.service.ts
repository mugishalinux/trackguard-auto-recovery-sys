import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { UserDto } from "./dto/userDto";
import { User } from "./entity/user.entity";
import { Not } from "typeorm";
import * as bcrypt from "bcrypt";
import { ResponseService } from "../../response/response.service";

import e from "express";
import { RegisterDto } from "./dto/register.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { ForgetPasswordDto } from "./dto/forget.password";
import { UtilHelper } from 'src/helpers/util.helper';
import * as XLSX from 'xlsx';
export type Usa = any;
import * as ExcelJS from 'exceljs';
import { RelocateUserDto } from "./dto/relocate.dto";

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
export class UserService {
  constructor(private response: ResponseService, private helper: UtilHelper,) { }

  async dumpUsers(buffer: Buffer) {
    try {
      // 1) read first sheet
      const wb = XLSX.read(buffer, { type: 'buffer' });
      const wsName = wb.SheetNames[0];
      if (!wsName) throw new BadRequestException('Workbook has no sheets.');
      const ws = wb.Sheets[wsName];

      // 2) to JSON (headers must match: firstName, lastName, phoneNumber, email, access_level, password, role)
      const rows = XLSX.utils.sheet_to_json<Row>(ws, { defval: '' });

      if (!rows.length) throw new BadRequestException('No data rows found.');

      const results: Array<{
        row: number;
        phoneNumber?: string;
        email?: string;
        status: 'inserted' | 'skipped' | 'error';
        reason?: string;
        id?: number;
      }> = [];

      // 3) process rows
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const rowNo = i + 2; // +1 for header, +1 for 1-based row display

        // Required fields
        if (!r.firstName || !r.lastName || !r.phoneNumber || !r.email || !r.access_level || !r.password || !r.role) {
          results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'skipped', reason: 'Missing required fields' });
          continue;
        }

        // // Phone format (Rwanda 07********* as you used in DTO)
        // if (!/(07[8239])[0-9]{7}/.test(r.phoneNumber)) {
        //   results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'skipped', reason: 'Invalid phone format (expected 07*********)' });
        //   continue;
        // }



        // Duplicate checks (status != 8)
        const dupPhone = await User.findOne({ where: { primaryPhone: r.phoneNumber, status: Not(8) } });
        if (dupPhone) {
          results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'skipped', reason: 'Phone already taken' });
          continue;
        }
        const dupEmail = await User.findOne({ where: { email: r.email, status: Not(8) } });
        if (dupEmail) {
          results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'skipped', reason: 'Email already taken' });
          continue;
        }

        // Build the user (mirror your createUsers logic)
        const user = new User();
        user.id = this.helper.generateRandomNumber(); // you do this in createUsers
        user.firstName = r.firstName;
        user.lastName = r.lastName;
        user.primaryPhone = r.phoneNumber;
        user.email = r.email;
        user.access_level = r.access_level;
        user.status = (r.access_level === 'Client') ? 1 : 2; // same as your logic
        user.created_by = 1;
        user.updated_by = 1;
        user.isCarMoved = false;
        // Hash password (12 salt rounds like your createUsers)
        user.password = await bcrypt.hash(r.password, 12);

        try {
          const saved = await user.save();
          results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'inserted', id: saved.id });
        } catch (e: any) {
          results.push({ row: rowNo, phoneNumber: r.phoneNumber, email: r.email, status: 'error', reason: e?.message || 'DB save error' });
        }
      }

      // 4) summary
      const inserted = results.filter(x => x.status === 'inserted').length;
      const skipped = results.filter(x => x.status === 'skipped').length;
      const errored = results.filter(x => x.status === 'error').length;

      return {
        summary: { total: rows.length, inserted, skipped, errored },
        results,
      };
    } catch (err) {
      throw new InternalServerErrorException(`Import failed: ${(err as Error).message}`);
    }
  }


  async createUsers(userData: RegisterDto) {
    const user = new User();
    const primaryPhone = await User.findOne({
      where: { primaryPhone: userData.phoneNumber, status: Not(8) },
    });
    if (primaryPhone)
      throw new BadRequestException(
        `This phone number ${userData.phoneNumber} already taken`,
      );
    user.id = this.helper.generateRandomNumber();
    user.firstName = userData.firstName;
    user.lastName = userData.lastName;
    user.email = userData.email;
    user.primaryPhone = userData.phoneNumber;
    user.access_level = userData.access_level;
    user.isCarMoved = false;
    if (userData.access_level == "Client") {
      user.status = 1;
    } else {
      user.status = 2;
    }
    user.created_by = 1;
    user.updated_by = 1;
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    user.password = hashedPassword;
    try {
      const data = await user.save();
      return this.response.postResponse(data.id);
    } catch (error) {
      throw new InternalServerErrorException("something wrong : ", error);
    }
  }


  async getAllUsers() {
    return User.find({
      where: { status: Not(8) }
    });
  }


  // Existing method kept (if you still need raw JSON somewhere)
  async getActiveUsers() {
    return User.find({ where: { status: Not(8) } });
  }

  async exportUsersToExcel(): Promise<Buffer> {
    const users = (await this.getActiveUsers()).filter(u => u && u.id);

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Your App';
    wb.created = new Date();

    const ws = wb.addWorksheet('Users');

    // Define only keys + widths (no "header")
    ws.columns = [
      { key: 'id', width: 10 },
      { key: 'lastName', width: 20 },
      { key: 'firstName', width: 20 },
      { key: 'email', width: 28 },
      { key: 'primaryPhone', width: 18 },
      { key: 'access_level', width: 14 },
    ];
    const colCount = ws.columns.length;

    // -------------------------
    // Custom header block
    // -------------------------
    const title = 'Report of all users';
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

    // -------------------------
    // Manual table header row
    // -------------------------
    const headers = ['ID', 'Last Name', 'First Name', 'Email', 'Phone', 'Access'];
    const headerRow = ws.addRow(headers);
    headerRow.font = { bold: true };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    // Freeze pane below this header
    ws.views = [{ state: 'frozen', ySplit: headerRow.number }];

    // Auto-filter for the header
    ws.autoFilter = {
      from: { row: headerRow.number, column: 1 },
      to: { row: headerRow.number, column: colCount },
    };

    // -------------------------
    // Data rows
    // -------------------------
    const rows = users.map((u) => ([
      u.id ?? null,
      (u.lastName ?? '').trim() || null,
      (u.firstName ?? '').trim() || null,
      (u.email ?? '').trim() || null,
      (u.primaryPhone ?? '').trim() || null,
      (u.access_level ?? '').trim() || null,
    ])).filter(row => row.some(v => v !== null && String(v).trim() !== ''));

    ws.addRows(rows);

    // Add borders
    for (let r = headerRow.number; r <= ws.lastRow.number; r++) {
      const row = ws.getRow(r);
      row.eachCell((cell) => {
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




  async getSingleUser(id: number): Promise<User> {
    //check if a user exist
    const user = await User.findOne({
      where: { status: Not(8), id: id },
    });
    if (!user) throw new BadRequestException(`User with ID ${id} not found`);
    return user;
  }
  async activateAccount(id: number) {
    //check if a user exist
    const user = await User.findOne({
      where: { status: Not(8), id: id },
    });
    if (!user) throw new BadRequestException(`User with ID ${id} not found`);
    try {
      user.status = 1;
      const data = await User.update(id, user);
      return this.response.updateResponse(id);
    } catch (error) {
      throw new BadRequestException("something wrong : ", error);
    }
  }
  async disActivateAccount(id: number) {
    //check if a user exist
    const user = await User.findOne({
      where: { status: Not(8), id: id },
    });
    if (!user) throw new BadRequestException(`User with ID ${id} not found`);
    try {
      user.status = 2;
      const data = await User.update(id, user);
      return this.response.updateResponse(id);
    } catch (error) {
      throw new BadRequestException("something wrong : ", error);
    }
  }
  async closeAlert(id: number) {
    const user = await User.findOne({
      where: { id },
    });
    if (!user) throw new BadRequestException(`User with ID: ${id} not found`);
    user.isCarMoved = false;
    try {
      const data = await User.update(id, user);
      return this.response.updateResponse(id);
    } catch (error) {
      throw new BadRequestException("something wrong : ", error);
    }
  }
  async relocateUser(relocateUserDto: RelocateUserDto) {
    const user = await User.findOne({
      where: { id: relocateUserDto.userId },
    });
    if (!user) throw new BadRequestException(`User with ID: ${relocateUserDto.userId} not found`);
    user.latitude = relocateUserDto.latitude;
    user.longitude = relocateUserDto.longitude;
    try {
      const data = await User.update(user.id, user);
      return this.response.updateResponse(user.id);
    } catch (error) {
      throw new BadRequestException("something wrong : ", error);
    }
  }

  async upadateUserInfo(id: number, userData: UpdateUserDto) {
    const user = await User.findOne({
      where: { id },
    });
    if (!user) throw new BadRequestException(`User with ID: ${id} not found`);

    const isPhoneExist = await User.findOne({
      where: { id: Not(id), primaryPhone: userData.phoneNumber },
    });
    if (isPhoneExist)
      throw new BadRequestException(
        `Phone number ${userData.phoneNumber} already exist `,
      );

    user.firstName = userData.firstName;
    user.lastName = userData.lastName;
    user.primaryPhone = userData.phoneNumber;
    user.email = userData.email;
    try {
      const data = await User.update(id, user);
      return this.response.updateResponse(id);
    } catch (error) {
      throw new InternalServerErrorException("something wrong : ", error);
    }
  }


  async forgetPassword(userData: ForgetPasswordDto) {
    console.log(userData)
    const user = await User.findOne({
      where: { primaryPhone: userData.phoneNumber },
    });
    if (!user)
      throw new BadRequestException(
        `User with Phone number: ${userData.phoneNumber} not found`,
      );
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    user.password = hashedPassword;
    try {
      const data = await User.update(user.id, user);
      return this.response.updateResponse(user.id);
    } catch (error) {
      throw new InternalServerErrorException("something wrong : ", error);
    }
  }

  async updatingPassword(id: number, password: string) {
    const user = await User.findOne({
      where: { id },
    });
    if (!user)
      throw new BadRequestException(`User with Phone number ${id} not found`);

    // console.log(user);

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, 12);
    user.password = hashedPassword;
    try {
      const data = await User.update(user.id, user);
      return this.response.postResponse(user.id);
    } catch (error) {
      throw new InternalServerErrorException("something wrong : ", error);
    }
  }

  async deleteUser(id: number) {
    //check if a user exist
    const user = await User.findOne({ where: { status: Not(8), id: id } });
    if (!user) throw new BadRequestException(`User with ID ${id} not found`);
    try {
      user.status = 8;
      await User.update(user.id, user);
      return this.response.deleteResponse(user.id);
    } catch (error) {
      throw new InternalServerErrorException("something wrong : ", error);
    }
  }

  async findUserByPhoneBeforeCreateUser(phone: string): Promise<User> {
    return await User.findOne({
      where: { primaryPhone: phone, status: Not(8) },
    });
  }
  async findUserByPhone(phone: string): Promise<User> {
    const user = await User.findOne({
      where: { primaryPhone: phone, status: Not(8) },
    });
    if (!user)
      throw new BadRequestException(`This account doesn't ${phone} exist`);
    return user;
  }
}
