import { ResponsiveContainer, BarChart, Bar, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { sites } from '@/lib/api/mock/analysis'
import { num } from '@/lib/utils'
export default function PopulationChart() {
  return (
    <div className="h-60">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={sites} margin={{ left: -20, right: 10, top: 10 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="village"
            tick={{ fontSize: 10, fill: 'var(--sub)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tick={{ fontSize: 11, fill: 'var(--sub)' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'var(--soft)' }}
            contentStyle={{ background: 'var(--bg)', borderRadius: 12 }}
            formatter={(v) => num(Number(v)) + ' jiwa'}
          />
          <Bar
            isAnimationActive={false}
            dataKey="residents"
            name="Estimasi"
            fill="var(--teal)"
            radius={[7, 7, 0, 0]}
            maxBarSize={52}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
