import { ForbiddenException, Injectable } from "@nestjs/common";
import { In, Not } from "typeorm";

@Injectable()
export class UtilHelper {
  generateRandomNumber(): number {
    const min = 21890;
    const max = 29000;
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}
