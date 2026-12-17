import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { StaffService } from "./staff.service";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from "./jwt-auth/jwt-auth.guard";
import { RolesGuard } from "./roles/roles.guard";
import { Roles } from "./roles/roles.decorator";

@Controller("auth/staff")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.staffService.findAll(req.user.branchId);
  }

  @Post()
  create(
    @Body() dto: CreateStaffDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.staffService.create(req.user.branchId, dto);
  }

  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateStaffDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.staffService.update(req.user.branchId, id, dto);
  }

  @Patch(":id/deactivate")
  deactivate(
    @Param("id") id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.staffService.setActive(
      req.user.branchId,
      id,
      false,
      req.user.sub,
    );
  }

  @Patch(":id/activate")
  activate(
    @Param("id") id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.staffService.setActive(
      req.user.branchId,
      id,
      true,
      req.user.sub,
    );
  }
}
