import { useNavigate } from 'react-router-dom'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs'
import { Heading, Level, scenario } from './Data'
import { useData } from '@/lib/api/client'
export function AnalysisHeader({ target = false }: { target?: boolean }) {
  const go = useNavigate(),
    data = useData()
  const g = data.active.find((v) => v.ga_code === 'MER')!
  return (
    <>
      <Heading
        title={target ? 'Zona Sasaran & BTS' : 'Analisis Keterpaparan'}
        sub="Gunung Merapi · Simulasi radius 5 km"
      >
        <Level value={g.ga_status} />
      </Heading>
      <div className="between">
        <Tabs value={target ? 'sasaran' : 'analisis'} onValueChange={(v) => go('/' + v + '/MER')}>
          <TabsList>
            <TabsTrigger value="analisis">Keterpaparan</TabsTrigger>
            <TabsTrigger value="sasaran">Zona & BTS</TabsTrigger>
          </TabsList>
          <TabsContent className="sr-only" value={target ? 'sasaran' : 'analisis'}>
            {target ? 'Zona dan menara' : 'Paparan penduduk'}
          </TabsContent>
        </Tabs>
        <b className="text-magma text-xs">{scenario}</b>
      </div>
    </>
  )
}
