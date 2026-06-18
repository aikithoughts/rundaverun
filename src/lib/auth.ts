import { NextRequest } from 'next/server'

export function verifyPin(req: NextRequest) {
  return req.headers.get('x-runner-pin') === process.env.RUNNER_PIN
}
