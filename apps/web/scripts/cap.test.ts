import { test, expect } from 'bun:test'
import { capXml, validMessage, banner } from '../src/lib/cap'
import { coverage, defaultIds } from '../src/lib/api/mock/towers'
import { total } from '../src/lib/api/mock/analysis'
const draft = {
  sent: '2026-12-13T13:45:00+07:00',
  language: 'id-ID' as const,
  text: '<info> & latihan',
  ids: defaultIds,
  status: 'Level III (Siaga)',
  attribution: 'Data contoh',
}
test('XSD CAP 1.2 OASIS dan escaping XML', () => {
  const xml = capXml(draft)
  expect(xml).toContain('&lt;info&gt; &amp; latihan')
  expect(xml).toContain('<status>Test</status>')
  expect(xml).toContain('<scope>Private</scope>')
  expect(xml).toContain(banner)
  const result = Bun.spawnSync(['bash', import.meta.dir + '/validate-cap.sh'], {
    stdin: Buffer.from(xml),
  })
  if (!result.success) throw new Error(result.stderr.toString())
}, 30000)
test('validasi pesan dan pilihan BTS', () => {
  for (const s of [' ', 'x'.repeat(361), '\u0000', '\u202e']) expect(validMessage(s)).toBeFalse()
  expect(() => capXml({ ...draft, ids: [] })).toThrow()
  for (let i = 0; i < 16; i++) {
    const { reached, blind } = coverage(defaultIds.filter((_, j) => i & (1 << j)))
    expect(reached + blind).toBe(total)
    expect(blind).toBeGreaterThanOrEqual(0)
  }
})
