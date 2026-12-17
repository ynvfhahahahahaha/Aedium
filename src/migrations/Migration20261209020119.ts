import { Migration } from '@mikro-orm/migrations';

export class Migration20261209020119 extends Migration {

  override name = 'Migration20261209020119';

  override up(): void | Promise<void> {
    this.addSql(`drop table if exists "users" cascade;`);

    this.addSql(`alter table "user" add "refresh_token" text null;`);
  }

  override down(): void | Promise<void> {
    this.addSql(`create table "users" ("email" varchar(255) not null, "id" serial primary key, "password" varchar(255) not null);`);
    this.addSql(`alter table "users" add constraint "users_email_unique" unique ("email");`);

    this.addSql(`alter table "user" drop column "refresh_token";`);
  }

}
