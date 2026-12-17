import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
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
  @MaxLength(100)
  menuItemId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  branchId!: string;

  @IsIn(["DINE_IN", "TAKEAWAY"])
  type!: "DINE_IN" | "TAKEAWAY";

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  tableToken?: string;

  @ValidateIf((o) => o.type === "TAKEAWAY" || o.customerName !== undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  customerName?: string;

  @ValidateIf((o) => o.type === "TAKEAWAY" || o.customerPhone !== undefined)
  @IsString()
  @Matches(/^(?:\+91[- ]?)?[6-9]\d{9}$/, {
    message: "customerPhone must be a valid Indian mobile number",
  })
  customerPhone?: string;

  @IsIn(["ONLINE", "COUNTER"])
  paymentMethod!: "ONLINE" | "COUNTER";

  @IsString()
  @MinLength(12)
  @MaxLength(128)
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
