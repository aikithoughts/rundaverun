import mongoose, { Schema, model, models } from 'mongoose'
import { RaceStatus } from '@/types/race'

export interface IRace {
  _id?: mongoose.Types.ObjectId
  name: string
  startedAt: Date
  status: RaceStatus
}

const RACE_STATUSES: RaceStatus[] = ['active', 'inactive']

const RaceSchema = new Schema<IRace>({
  name:      { type: String, required: true },
  startedAt: { type: Date, default: Date.now },
  status:    { type: String, enum: RACE_STATUSES, default: 'active' },
})

export const Race = models.Race ?? model<IRace>('Race', RaceSchema)
