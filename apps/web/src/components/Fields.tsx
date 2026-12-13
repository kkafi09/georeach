import {
  Select,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectGroup,
} from './ui/select'
import { Button } from './ui/button'
import { Calendar } from './ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { CalendarDays } from 'lucide-react'
import { id } from 'date-fns/locale'
import { wib } from '@/lib/utils'
export function Choice({
  title,
  value,
  set,
  options,
}: {
  title: string
  value: string
  set: (v: string) => void
  options: string[]
}) {
  return (
    <Select value={value} onValueChange={set}>
      <SelectTrigger aria-label={title} className="max-w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
export function DateTimePicker({
  label,
  value,
  set,
  dateOnly = false,
}: {
  label: string
  value: string
  set: (d: string) => void
  dateOnly?: boolean
}) {
  const date = new Date(
    value ? value.slice(0, 16) : new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 16),
  )
  const change = (d: Date) =>
    set(
      [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-') +
        'T' +
        pad(d.getHours()) +
        ':' +
        pad(d.getMinutes()) +
        ':00+07:00',
    )
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <CalendarDays />
          {value ? (dateOnly ? wib(value).split(',')[0] : wib(value)) : label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2">
        <Calendar
          locale={id}
          mode="single"
          selected={value ? date : undefined}
          defaultMonth={date}
          onSelect={(d) => {
            if (d) {
              d.setHours(dateOnly ? 0 : date.getHours(), dateOnly ? 0 : date.getMinutes())
              change(d)
            }
          }}
        />
        {!dateOnly && (
          <div className="row justify-center">
            <Choice
              title="Jam"
              options={Array.from({ length: 24 }, (_, i) => pad(i))}
              value={pad(date.getHours())}
              set={(h) => {
                date.setHours(+h)
                change(date)
              }}
            />
            :
            <Choice
              title="Menit"
              options={Array.from({ length: 60 }, (_, i) => pad(i))}
              value={pad(date.getMinutes())}
              set={(m) => {
                date.setMinutes(+m)
                change(date)
              }}
            />{' '}
            WIB
          </div>
        )}
        <div className="between mt-2">
          <Button variant="ghost" onClick={() => set('')}>
            Hapus
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const now = new Date(Date.now() + 7 * 3600000).toISOString()
              set(now.slice(0, dateOnly ? 10 : 16) + (dateOnly ? 'T00:00' : '') + ':00+07:00')
            }}
          >
            Hari ini
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
export function DatePicker(props: Parameters<typeof DateTimePicker>[0]) {
  return <DateTimePicker {...props} dateOnly />
}
