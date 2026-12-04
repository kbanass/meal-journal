import {
  Entity,
  Column,
  PrimaryColumn,
  ManyToOne,
  Index,
  JoinColumn,
} from "typeorm";
import { User } from "../users/user.entity.js";
import { mood, trigger, Meal as MealSchema } from "shared";

@Entity("meals")
@Index(["user", "updatedAt"])
export class Meal {
  @PrimaryColumn({ type: "uuid" })
  id: string;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "photo_hash" })
  photoHash: string;

  @Column({ type: "timestamptz", name: "date_iso" })
  dateIso: Date;

  @Column({ type: "enum", enum: trigger })
  trigger: MealSchema["trigger"];

  @Column({ type: "enum", enum: mood })
  mood: MealSchema["mood"];

  @Column({ type: "text", nullable: true })
  note: string | null;

  @Column({ type: "timestamptz", nullable: true, name: "deleted_at" })
  deletedAt: Date | null;

  @Column({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;
}
