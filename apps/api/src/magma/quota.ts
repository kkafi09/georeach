// ember kuota magma: 60/menit dan 5000/hari (reset 00:00 utc)
export class Quota {
  private minuteStart = 0
  private minuteUsed = 0
  private day = ''
  private dayUsed = 0
  constructor(
    private now: () => number,
    private perMinute = 60,
    private perDay = 5000,
  ) {}
  private roll() {
    const t = this.now()
    if (t - this.minuteStart >= 60_000) {
      this.minuteStart = t
      this.minuteUsed = 0
    }
    const d = new Date(t).toISOString().slice(0, 10)
    if (d !== this.day) {
      this.day = d
      this.dayUsed = 0
    }
  }
  take() {
    this.roll()
    if (this.minuteUsed >= this.perMinute || this.dayUsed >= this.perDay) return false
    this.minuteUsed++
    this.dayUsed++
    return true
  }
  left() {
    this.roll()
    return { minuteLeft: this.perMinute - this.minuteUsed, dayLeft: this.perDay - this.dayUsed }
  }
}
