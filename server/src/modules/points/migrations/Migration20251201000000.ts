import { Migration } from "@mikro-orm/migrations"

/**
 * redemption_rate was created as integer, so 0.01 was stored as 0 and points
 * could never be redeemed. Convert to real and restore the default value.
 */
export class Migration20251201000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table if exists "points_config" alter column "redemption_rate" type real using "redemption_rate"::real;`)
    this.addSql(`alter table if exists "points_config" alter column "redemption_rate" set default 0.01;`)
    this.addSql(`update "points_config" set "redemption_rate" = 0.01 where "redemption_rate" <= 0;`)
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "points_config" alter column "redemption_rate" type integer using round("redemption_rate")::integer;`)
  }
}
