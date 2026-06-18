import { Race } from '@/models/Race'

export function getActiveRace() {
  return Race.findOne({ status: 'active' }).sort({ startedAt: -1 })
}
