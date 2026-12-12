import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateOrderItemDto {
  @IsString()
  @MinLength(1)
  menuItemId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(1)
  branchId!: string;

  @IsIn(["DINE_IN", "TAKEAWAY"])
  type!: "DINE_IN" | "TAKEAWAY";

  @IsOptional()
  @IsString()
  tableToken?: string;

  @ValidateIf((o) => o.type === "TAKEAWAY")
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  customerName?: string;

  @ValidateIf((o) => o.type === "TAKEAWAY")
  @IsString()
  @MinLength(10)
  @MaxLength(20)
  customerPhone?: string;

  @IsIn(["ONLINE", "COUNTER"])
  paymentMethod!: "ONLINE" | "COUNTER";

  @IsString()
  @MinLength(12)
  @MaxLength(100)
  idempotencyKey!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];
}
