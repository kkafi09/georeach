import { center, radius } from './api/mock/analysis'
export const banner = 'SIMULASI — BUKAN PERINGATAN RESMI'
export const limit = 360
export const validMessage = (s: string) =>
  Boolean(s.trim()) &&
  s.length <= limit &&
  !/[^\x20-\x7e\n\u00a0-\ud7ff\ue000-\ufffd]|[\u202a-\u202e\u2066-\u2069]/u.test(s)
const escapeXml = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const sender = 'test@georeach.invalid'
const capTime = (sent: string) => new Date(sent).toISOString().slice(0, 19) + '+00:00'
export const capId = (sent: string) => 'GEOREACH-TEST-' + Date.parse(sent)
export const capReference = (sent: string) => [sender, capId(sent), capTime(sent)].join(',')
export function capXml({
  sent,
  language,
  text,
  ids,
  status,
  attribution,
  msgType = 'Alert',
  references,
}: {
  sent: string
  language: 'id-ID' | 'en-US'
  text: string
  ids: string[]
  status: string
  attribution: string
  msgType?: 'Alert' | 'Cancel'
  references?: string
}) {
  if (!validMessage(text) || !ids.length) throw new Error('Periksa pesan dan sasaran')
  return `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${capId(sent)}</identifier>
  <sender>${sender}</sender>
  <sent>${capTime(sent)}</sent>
  <status>Test</status>
  <msgType>${msgType}</msgType>
  <scope>Private</scope>
  <addresses>simulasi-lokal</addresses>
  <note>${banner} · ${escapeXml(attribution)}</note>${
    references
      ? `
  <references>${escapeXml(references)}</references>`
      : ''
  }
  <info>
    <language>${language}</language>
    <category>Geo</category>
    <event>Merapi · ${escapeXml(status)}</event>
    <urgency>Unknown</urgency>
    <severity>Unknown</severity>
    <certainty>Unknown</certainty>
    <headline>${banner}</headline>
    <description>${banner}
${escapeXml(text)}</description>
    <parameter><valueName>BTS simulasi</valueName><value>${escapeXml(ids.join(','))}</value></parameter>
    <area>
      <areaDesc>Merapi · Skenario, bukan zona resmi</areaDesc>
      <circle>${center.join(',')} ${radius}</circle>
    </area>
  </info>
</alert>`
}
