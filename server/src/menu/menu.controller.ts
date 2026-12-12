import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { MenuService } from "./menu.service";

@Controller("menu")
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get(":restaurantSlug/:branchSlug")
  async getPublicMenu(
    @Param("restaurantSlug") restaurantSlug: string,
    @Param("branchSlug") branchSlug: string,
  ) {
    const menu = await this.menuService.getPublicMenu(restaurantSlug, branchSlug);
    if (!menu) throw new NotFoundException("Restaurant or branch not found");
    return menu;
  }
}
