import { useEffect, useState } from 'react';

interface Day { date: string; hi: number; lo: number; pop: number; code: number }

const URL_ =
  'https://api.open-meteo.com/v1/forecast?latitude=42.2529&longitude=-73.791' +
  '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code' +
  '&temperature_unit=fahrenheit&timezone=America%2FNew_York&start_date=2026-12-04&end_date=2026-12-05';

function describe(code: number): [string, string] {
  if (code === 0) return ['Clear', '☀︎'];
  if (code <= 3) return ['Partly cloudy', '⛅︎'];
  if (code <= 48) return ['Foggy', '〰'];
  if (code <= 67 || (code >= 80 && code <= 82)) return ['Rain', '☂︎'];
  if (code <= 77 || code === 85 || code === 86) return ['Snow', '❄︎'];
  return ['Stormy', '⚡︎'];
}

export function Weather() {
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const get = () => fetch(URL_).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
    get()
      .catch(() => new Promise((res) => setTimeout(res, 2000)).then(get))
      .then((j) => {
        if (!alive) return;
        const d = j.daily;
        setDays(d.time.map((t: string, i: number) => ({
          date: t, hi: Math.round(d.temperature_2m_max[i]), lo: Math.round(d.temperature_2m_min[i]),
          pop: d.precipitation_probability_max[i] ?? 0, code: d.weather_code[i] ?? 3,
        })));
      })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, []);

  if (failed || !days) {
    return (
      <div className="weather paper-inset">
        <p className="eyebrow">Hudson in December</p>
        <p>Early December in Hudson can be chilly and damp. Every event is indoors, but bring a warm coat (and maybe an umbrella) for getting between places.</p>
      </div>
    );
  }
  return (
    <div className="weather paper-inset">
      <p className="eyebrow">Hudson forecast</p>
      <div className="wx-days">
        {days.map((d, i) => {
          const [label, icon] = describe(d.code);
          return (
            <div key={d.date} className="wx">
              <span className="wx-day">{i === 0 ? 'Friday' : 'Saturday'}</span>
              <span className="wx-icon" aria-hidden="true">{icon}</span>
              <span className="wx-temp">{d.hi}° <small>/ {d.lo}°</small></span>
              <span className="wx-desc">{label}{d.pop >= 30 && !/Rain|Snow|Storm/.test(label) ? ` · ${d.pop}% chance of rain` : d.pop >= 30 ? ` · ${d.pop}%` : ''}</span>
            </div>
          );
        })}
      </div>
      <p className="muted small">Everything is indoors, but bring a warm coat{days.some((d) => d.pop >= 40) ? ' and an umbrella' : ''} for the shuttle rides.</p>
    </div>
  );
}
