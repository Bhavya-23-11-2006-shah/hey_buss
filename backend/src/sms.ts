export interface SmsAdapter {
  send(payload: unknown): Promise<void>
}

export class MockSmsAdapter implements SmsAdapter {
  async send(_payload: unknown): Promise<void> {
    console.info('Hey Buss sample SOS event was not delivered to staff or emergency services.')
  }
}
