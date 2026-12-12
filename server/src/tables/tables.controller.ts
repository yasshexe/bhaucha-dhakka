import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { TablesService } from "./tables.service";

@Controller("tables")
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  @Get("qr/:token")
  async resolveQr(@Param("token") token: string) {
    const table = await this.tablesService.resolveQrToken(token);
    if (!table) throw new NotFoundException("Table QR is invalid or inactive");
    return table;
  }
}
