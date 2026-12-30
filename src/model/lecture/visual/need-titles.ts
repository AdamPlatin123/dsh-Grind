import { branches } from '../labs/topic-groups.js'
import { modelOf } from '../physics/registry.js'
import { courseViews } from './need-course.js'
import type { VisualKind } from './need.js'

const {computing:c,engineering:e,mathematics:m,physics:p}=branches

// 只用在完整点名一节现成实验时。这里的类别是那节实验的主画面，不能靠同学科的
// 一两个词来套用。讲述具体动作（如先看电路、再看波形）仍由当句里的对象和动词决定。
const lessons: Record<VisualKind,readonly string[]> = {
  structure: [c.structures,c.graph,c.algorithms,c.memory,c.compiler,
    'subsets nesting tape cache deadlock inode container complement floating binding closure variance',
    'rowjoin bplus normalform joincost hashring guardcells parity tokenizer convolution qgrid gitgraph modules reachability alignment',
    'kmap cosets residues characters inclusion eulerwalk party maxflow branchbound huffman idealclasses connectives premises mapping naturality universal'],
  timing: ['pipeline reorder scheduling interleave realtime snapshot causalclock roundtrip tcpwindow congestion',
    'latchclock wirelag clockslack shiftchain ripplecount gatehazard pwm irq flightcap polyrhythm'],
  wiring: ['ripple logiccmos neutralwire opamp cmosgate rcswitch nodewalk gpio rcflow currentprobe'],
  equivalent: ['netfold sourceport'],
  bias: ['bjtload diodeload'],
  wave: [e.signals,m.fourier,p.optics,
    'windowed threephase acphasor cescope rectcap seismic strain hologram doubling groupwave radiation',
    'wave sound interference standing doppler packet rlcprobe temperament beats'],
  field: ['vectorfoc rotatingfield slopes circulation meissner maxwellgap dielectric gaussball induction magnetic field biotloop amperepath crossdrift lenzbrake'],
  space: [e.cad,'perspective raster robotarm lithography chipvia spinors membrane cubeplane geodesic transport surfaces knot',
    'expanding compactstar lastscatter lagrange twins freefall blackhole lightclock simultaneity seasons moonPhase eclipse'],
  force: [p.mechanics,p.dynamics,'simplebeam commutator inductionrun syncrotor stepdrive sixstep slipmotor gyro beam',
    'actionpath noether doublebob normalmodes buoyancy pressure bernoulli capillary'],
  geometry: ['nms wordpairs axesfit lightpath fitts dihedral conformal contour hilbert phaseplane fractal gradient multiplier orderarea',
    'inscribed complex conic voronoi eigen oriented coordinates residual singular linearopt finiteelement elliptic metricplane',
    'persistence bezout infinitesimal phasespace lens aberration'],
  function: [m.calculus,'growthrate speedup descent fitting powerangle inertiaresponse uniform measure spectrumshift heatkernel logistic damping',
    'transform sine newtonroot runge timestep stationary pidcontrol primecount zetawaves running hrtrack rotationdata bindingcurve',
    'phase gas carnot planck heatpaths titration firstorder population frontier market ceiling elasticity purchasing repay'],
  micro: [p.atomic,'grover doping pnfield mostube plasma channelvoltage fieldmode vertex reaction higgs chamber neutrino',
    'bragg phonon bandflow junction domains condensation edgestates softmatter daughter ising inversionlight lightpairs lighthom',
    'boxwell tunneling spinpath photoelectric vsepr mendel osmosis division'],
  distribution: ['temperature kmeans decision kvreuse bandit encoding coin coverage bayes sampling simpson leverage testtail expectation',
    'steady martingale groupmeans priorupdate longrun uncertainty partitionz occupation lightheat lightsolid lightcount lightnoise kineticbox entropy selection'],
  map: ['contours longitude voyage'],
  timeline: ['surrender dustBowl pastContinuous renewal'],
  process: ['blockmode keymath digest trustboundary',
    'attention diagonal reduction randspace challenge recommender adapt fetchcycle mesi higher dispatch capture writelog',
    'capnet raft bft redelivery shuffle dnscache iproute handshake httpcache backprop unroll diffusion retrieval testcut canary gridbalance',
    'quintic elimination causal modulo sequence bestreply remainders inference domino quantifiers godel cantor ordinal',
    'poiseuille heat contactheat balancing equilibrium attachment unlockable'],
}

export type NamedLesson = {kind: VisualKind; models: string; named: true}

// 共享名字不猜，旧模型、教案和注册表都不改。无论中英文，只有完整、无歧义的课名能独立定位。
export function lessonIndex(clean:(s:string)=>string) {
  const titles = new Map<string,NamedLesson|undefined>()
  for(const kind of Object.keys(lessons) as VisualKind[]){
    const names=new Set([...lessons[kind].join(' ').split(' '), ...courseViews.filter(r=>r.kind===kind).map(r=>r.models)])
    for(const name of names){
      const spec=modelOf(name)
      if(!spec)continue
      for(const title of [spec.title,spec.en]){
        const key=clean(title).toLowerCase()
        if(titles.has(key)&&titles.get(key)?.models!==name)titles.set(key,undefined)
        else titles.set(key,{kind,models:name,named:true})
      }
    }
  }
  return titles
}
