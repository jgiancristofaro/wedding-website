import { useState, type FormEvent } from 'react';
import { Monogram, Sprig } from './art/Ornaments';

const PASSWORD = 'hudson2026';

export function Gate({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim().toLowerCase() === PASSWORD) onUnlock();
    else { setError(true); setValue(''); }
  }

  return (
    <div className="gate">
      <div className="snow" aria-hidden="true" />
      <form className="gate-card paper" onSubmit={submit}>
        <Monogram />
        <p className="eyebrow">Hudson, New York · December 4–5, 2026</p>
        <h1 className="display">Caroline <span className="amp">&amp;</span> Joe</h1>
        <Sprig />
        <label htmlFor="pw" className="gate-label">Enter the password from your invitation</label>
        <input
          id="pw" type="password" autoComplete="current-password" value={value} autoFocus
          onChange={(e) => { setValue(e.target.value); setError(false); }}
          aria-invalid={error} aria-describedby={error ? 'pw-err' : undefined}
        />
        {error && <p id="pw-err" className="gate-error" role="alert">That’s not quite it. Try again?</p>}
        <button className="btn btn-primary" type="submit">Open the invitation</button>
      </form>
    </div>
  );
}
