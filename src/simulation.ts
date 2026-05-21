export type SimulationParams = {
  dt: number;
  m: number;
  A: number;
  c_w: number;
  rho: number;
  y0: number;
  v0: number;
  duration: number;
};

export type SimulationPoint = {
  t: number;
  F: number;
  a: number;
  v: number;
  y: number;
};

export type SimulationResult = {
  points: SimulationPoint[];
  end: SimulationPoint;
  maxSpeedPoint: SimulationPoint;
};

const g = 9.81;

export const defaultParams: SimulationParams = {
  dt: 0.01,
  m: 100,
  A: 1,
  c_w: 0.5,
  rho: 1.23,
  y0: 3000,
  v0: 0,
  duration: 5,
};

export function validateInputs(p: SimulationParams): string[] {
  const errors: string[] = [];
  if (p.dt <= 0) errors.push('dt muss größer als 0 sein.');
  if (p.m <= 0) errors.push('Masse m muss größer als 0 sein.');
  if (p.A <= 0) errors.push('Fläche A muss größer als 0 sein.');
  if (p.c_w < 0) errors.push('c_w darf nicht negativ sein.');
  if (p.rho <= 0) errors.push('rho muss größer als 0 sein.');
  if (p.duration <= 0) errors.push('Simulationsdauer muss größer als 0 sein.');
  return errors;
}

export function runSimulation(p: SimulationParams): SimulationResult {
  const steps = Math.floor(p.duration / p.dt);
  const points: SimulationPoint[] = [];

  let t = 0;
  let v = p.v0;
  let y = p.y0;

  for (let i = 0; i <= steps; i++) {
    // F_res = -m*g + 0.5*rho*c_w*A*v^2
    const F = -p.m * g + 0.5 * p.rho * p.c_w * p.A * v * v;
    // a = F/m
    const a = F / p.m;
    // Kleine-Schritte-Iteration
    v = v + a * p.dt;
    y = y + v * p.dt;
    t = i * p.dt;

    points.push({ t, F, a, v, y });
  }

  const end = points.at(-1)!;
  const maxSpeedPoint = points.reduce((max, cur) => (Math.abs(cur.v) > Math.abs(max.v) ? cur : max), points[0]);

  return { points, end, maxSpeedPoint };
}

export function freeFallReference(y0: number, t: number) {
  return {
    v: -g * t,
    y: y0 - 0.5 * g * t * t,
  };
}

export function toCsv(points: SimulationPoint[]) {
  const header = 't (s),F (N),a (m/s²),v (m/s),y (m)';
  const rows = points.map((p) => [p.t, p.F, p.a, p.v, p.y].map((n) => n.toFixed(6)).join(','));
  return [header, ...rows].join('\n');
}
