export type Mission = {
  id: string
  codename: string
  sector: string
  contractor: string
  threat: string
  primary: string
  secondary: string
  intel: string[]
  reward: string
}

export const MISSIONS: Mission[] = [
  {
    id: 'M-07',
    codename: 'GRID 135 SWEEP',
    sector: 'Rubicon 3 · Grid 135',
    contractor: 'Rubicon Liberation Front',
    threat: 'B+',
    primary: 'Eliminate PCA heavy cavalry occupying the upper strata.',
    secondary: 'Secure Coral sample from the collapsed reactor stack.',
    intel: [
      'Enemy force includes two LC units and one HC overseer.',
      'Anti-air turrets active on west gantry — approach from underbelly.',
      'Coral plume density rising; ACS instability expected past 80%.',
      'Extraction window closes in T-minus 18 minutes after first contact.',
    ],
    reward: '380,000 COAM · RLF clearance token',
  },
  {
    id: 'M-11',
    codename: 'WATCHPOINT DELTA',
    sector: 'Northern Belius · Watchpoint',
    contractor: 'Balam Industries',
    threat: 'A',
    primary: 'Infiltrate Watchpoint Delta and disable the Coral monitor array.',
    secondary: 'Recover encrypted PCA logistics drive.',
    intel: [
      'Perimeter patrols rotate every 90 seconds.',
      'Interior shafts are EN-draining — conserve assault boost.',
      'Unknown AC signature logged near the core — design unknown.',
      'Handler recommends night-cycle insertion.',
    ],
    reward: '520,000 COAM · Balam parts voucher',
  },
  {
    id: 'M-19',
    codename: 'ICE WORM ECHO',
    sector: 'Central Ice Field',
    contractor: 'Arquebus Corporation',
    threat: 'S',
    primary: 'Support artillery strike on C-Weapon class bio-weapon.',
    secondary: 'Survive until orbital lasers acquire lock.',
    intel: [
      'Target regenerates unless stunned during dorsal exposure.',
      'Bring high-impact back weapons — Songbirds recommended.',
      'Terrain collapse risk after each breach cycle.',
      'ALLMIND flags extreme Coral contamination in the trench.',
    ],
    reward: '900,000 COAM · Arquebus field commission',
  },
]
