import { Migration } from "@mikro-orm/migrations"

/**
 * Adds guest review columns (model fields added without a migration) and
 * allows customer_id to be null for guest reviews.
 */
export class Migration20251201000001 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table if exists "review" add column if not exists "guest_name" text null;`)
    this.addSql(`alter table if exists "review" add column if not exists "guest_email" text null;`)
    this.addSql(`alter table if exists "review" add column if not exists "guest_phone" text null;`)
    this.addSql(`alter table if exists "review" add column if not exists "is_guest_review" boolean not null default false;`)
    this.addSql(`alter table if exists "review" alter column "customer_id" drop not null;`)
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "review" drop column if exists "guest_name";`)
    this.addSql(`alter table if exists "review" drop column if exists "guest_email";`)
    this.addSql(`alter table if exists "review" drop column if exists "guest_phone";`)
    this.addSql(`alter table if exists "review" drop column if exists "is_guest_review";`)
  }
}
